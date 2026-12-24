#!/usr/bin/env python3
"""The shared CI gate. .github/workflows/gate.yml runs one command per check; tests run the same commands.

  gate.py install --dest DIR [TOOL ...]   download pinned tools (tools.json, requirements-*.txt)
  gate.py CHECK --project-dir DIR [--base SHA] [--default-branch NAME] [--tools DIR] [--test-command CMD]
  gate.py all [same options] [--from-base]
                                          every check in the workflow's order, the tests last; installs
                                          missing tools first. --from-base runs the gate as it is on the
                                          base commit, so a change cannot weaken the checks it is judged
                                          by (trunk mode: a landing script calls this before it pushes)

Checks:
  tests            the project's test command, then the "Done when" commands of approved task records
  protected-paths  fails when the change touches locked files, changes or deletes frozen ones, or
                   edits test configuration or the synced block in AGENTS.md
  change-size      fails when the change is larger than the settings allow
  round-limit      fails when the round state shows the cap reached, or the change clears an escalation
  opengrep         this repo's rules; only findings the change introduces block
  validation       fails when input validation present on the base is gone from the head
  gitleaks         secrets in the change's commits (the working tree when there is no base)
  osv-scanner      known vulnerabilities; only ones the change introduces block
  zizmor           workflow files the change touches
  iac              Checkov on infrastructure files and Hadolint on Dockerfiles the change touches

Policy: a check blocks on problems the change introduces or touches. Problems already on the base
are reported as warnings, so a project with old problems can still take small, clean changes.
Scanner settings files and inline suppressions are ignored where the tool allows it, and the
settings files themselves are locked paths. Git reads .gitattributes from the base commit
(GIT_ATTR_SOURCE), so a change cannot mark its own files binary to hide them from diffs.

Exit codes: 0 pass or nothing to check; 1 the check failed; 2 setup error (settings, tool, git).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from collections import Counter
from pathlib import Path

GATE_DIR = Path(__file__).absolute().parent
CORE_DIR = GATE_DIR.parent
sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(CORE_DIR / "scripts"))
import abf_common as abf  # noqa: E402

CHECKS = ("tests", "protected-paths", "change-size", "round-limit", "opengrep", "validation", "gitleaks",
          "osv-scanner", "zizmor", "iac")
ORDER = ("protected-paths", "change-size", "round-limit", "gitleaks", "opengrep", "validation", "osv-scanner",
         "zizmor", "iac", "tests")  # as .github/workflows/gate.yml runs them: the project's own code last
BINARIES = ("opengrep", "gitleaks", "osv-scanner", "hadolint")
PYTHON_TOOLS = {"zizmor": "requirements-zizmor.txt", "checkov": "requirements-checkov.txt"}
CODE_EXTENSIONS = {".py", ".js", ".jsx", ".mjs", ".cjs", ".ts", ".tsx"}
NULL_SHA = re.compile(r"^0+$")
EXIT_FAIL, EXIT_SETUP = 1, 2
MIN_GIT = (2, 43)  # GIT_ATTR_SOURCE and --remerge-diff; the oldest version these tests ran on


class SetupError(Exception):
    pass


# ---------------------------------------------------------------- output

def esc(value: str, prop: bool = False) -> str:
    value = value.replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
    return value.replace(":", "%3A").replace(",", "%2C") if prop else value


class Report:
    """Plain lines always; GitHub annotations and a step summary when running in Actions."""

    def __init__(self, check: str, prefix: str = "") -> None:
        self.check, self.errors, self.warnings, self.notes = check, 0, 0, []
        self.prefix = prefix  # the project's folder in the repository, for annotation paths
        self.actions = os.environ.get("GITHUB_ACTIONS") == "true"

    def _emit(self, level: str, msg: str, file: str | None, line: int | None) -> None:
        where = f"{file}:{line or 1}: " if file else ""
        print(f"{level}: {where}{msg}")
        if self.actions:
            if file and self.prefix and not file.startswith(self.prefix):
                file = self.prefix + file
            props = ",".join(p for p in (f"file={esc(file, True)}" if file else "",
                                         f"line={line}" if file and line else "") if p)
            print(f"::{level} {props}::{esc(f'{self.check}: {msg}')}" if props else f"::{level}::{esc(msg)}")

    def error(self, msg: str, file: str | None = None, line: int | None = None) -> None:
        self.errors += 1
        self._emit("error", msg, file, line)

    def warning(self, msg: str, file: str | None = None, line: int | None = None) -> None:
        self.warnings += 1
        self._emit("warning", msg, file, line)

    def note(self, msg: str) -> None:
        self.notes.append(msg)
        print(msg)

    def finish(self) -> int:
        verdict = "FAILED" if self.errors else "passed"
        line = f"{self.check}: {verdict} ({self.errors} errors, {self.warnings} warnings)"
        print(line)
        summary = os.environ.get("GITHUB_STEP_SUMMARY")
        if summary:
            with open(summary, "a", encoding="utf-8") as fh:
                fh.write(f"- **{self.check}**: {verdict} ({self.errors} errors, {self.warnings} warnings)"
                         + "".join(f"\n  - {n}" for n in self.notes[:5]) + "\n")
        return EXIT_FAIL if self.errors else 0


# ---------------------------------------------------------------- git

def git(project: Path, *args: str, check: bool = True) -> str:
    proc = subprocess.run(["git", "-C", str(project), *args], capture_output=True, text=True,
                          stdin=subprocess.DEVNULL)
    if check and proc.returncode != 0:
        raise SetupError(f"git {' '.join(args)} failed: {proc.stderr.strip()[-500:]}")
    return proc.stdout


def git_ok(project: Path, *args: str) -> bool:
    return subprocess.run(["git", "-C", str(project), *args], capture_output=True,
                          stdin=subprocess.DEVNULL).returncode == 0


def resolve_base(project: Path, base: str | None, default_branch: str | None) -> str | None:
    """The merge base of the change: the given base commit, else the default branch, else None."""
    candidates = []
    if base and not NULL_SHA.match(base):
        candidates.append(base)
    if default_branch:
        candidates += [f"origin/{default_branch}", default_branch]
    for cand in candidates:
        if git_ok(project, "cat-file", "-e", f"{cand}^{{commit}}"):
            mb = git(project, "merge-base", cand, "HEAD", check=False).strip()
            if mb:
                return mb
    return None


def changes(project: Path, base: str) -> list[tuple[str, str, str | None]]:
    """(status letter, path, old path for renames) relative to the project directory."""
    out = git(project, "diff", "--relative", "--name-status", "-z", "-M", "--no-ext-diff", base, "HEAD")
    parts, result, i = out.split("\0"), [], 0
    while i < len(parts) and parts[i]:
        status = parts[i][0]
        if status in "RC":
            result.append((status, parts[i + 2], parts[i + 1]))
            i += 3
        else:
            result.append((status, parts[i + 1], None))
            i += 2
    return result


def show(project: Path, rev: str, rel: str) -> bytes | None:
    prefix = git(project, "rev-parse", "--show-prefix").strip()
    proc = subprocess.run(["git", "-C", str(project), "show", f"{rev}:{prefix}{rel}"], capture_output=True,
                          stdin=subprocess.DEVNULL)
    return proc.stdout if proc.returncode == 0 else None


class Tree:
    """A temporary checkout of one commit: only tracked files, nothing the job left behind."""

    def __init__(self, project: Path, rev: str) -> None:
        self.project, self.rev = project, rev
        self.tmp = Path(tempfile.mkdtemp(prefix="abf-tree-"))
        self.top = self.tmp / "tree"

    def __enter__(self) -> Path:
        git(self.project, "worktree", "add", "--detach", "--quiet", str(self.top), self.rev)
        prefix = git(self.project, "rev-parse", "--show-prefix").strip()
        return self.top / prefix

    def __exit__(self, *exc) -> None:
        git(self.project, "worktree", "remove", "--force", str(self.top), check=False)
        shutil.rmtree(self.tmp, ignore_errors=True)


# ---------------------------------------------------------------- settings and helpers

def check_git_version() -> None:
    out = subprocess.run(["git", "version"], capture_output=True, text=True).stdout
    m = re.search(r"(\d+)\.(\d+)", out)
    if not m or (int(m.group(1)), int(m.group(2))) < MIN_GIT:
        raise SetupError(f"the gate needs git {'.'.join(map(str, MIN_GIT))} or later; found: {out.strip()}")


def load_settings(project: Path, base: str | None) -> dict:
    """Defaults from this core, merged with the project's settings as they were on the base commit.

    Reading the base version means a change cannot loosen the limits it is judged by.
    """
    settings = json.loads((CORE_DIR / "settings.default.json").read_text(encoding="utf-8"))
    if base:
        raw = show(project, base, ".ai_builder_flow/settings.json")  # None: the base has none, use defaults
    else:
        path = project / ".ai_builder_flow" / "settings.json"
        raw = path.read_bytes() if path.is_file() else None
    if raw is not None:
        try:
            data = json.loads(raw.decode("utf-8"))
        except (ValueError, UnicodeDecodeError) as exc:
            raise SetupError(f".ai_builder_flow/settings.json is not valid JSON: {exc}") from exc
        if not isinstance(data, dict):
            raise SetupError(".ai_builder_flow/settings.json must hold one JSON object")
        settings = abf._merge(settings, data)
    try:
        settings = abf.check_settings(settings)
    except abf.AbfError as exc:
        raise SetupError(str(exc)) from exc
    gate = settings["gate"]
    for key in ("max_changed_lines", "max_changed_files", "command_timeout_seconds"):
        if not isinstance(gate.get(key), int) or gate[key] < 1:
            raise SetupError(f"settings: gate.{key} must be a positive integer")
    return settings


def tree_files(project: Path, rev: str) -> list[str]:
    """Every file on a commit, relative to the project directory."""
    out = git(project, "ls-tree", "-r", "-z", "--name-only", "--full-tree", rev)
    prefix = git(project, "rev-parse", "--show-prefix").strip()
    return [p[len(prefix):] for p in out.split("\0") if p and p.startswith(prefix)]


def records_on(ctx: argparse.Namespace, rev: str | None) -> list[tuple[str, str]]:
    """(path, text) of the task records on a commit, or in the working tree when rev is None."""
    if rev is None:
        found = [p.relative_to(ctx.project).as_posix() for p in ctx.project.glob(ctx.settings["records"]["tasks"])
                 if p.is_file()]
        return [(p, (ctx.project / p).read_text(encoding="utf-8", errors="replace")) for p in sorted(found)]
    return [(p, (show(ctx.project, rev, p) or b"").decode("utf-8", errors="replace"))
            for p in abf.record_files(ctx.settings, tree_files(ctx.project, rev))]


def matcher(patterns: list[str]):
    regexes = [abf.glob_to_regex(p) for p in patterns if not p.startswith("~/")]
    return lambda rel: any(r.match(rel) for r in regexes)


def tool(tools: Path, name: str) -> Path:
    path = tools / (f"venv-{name}/bin/{name}" if name in PYTHON_TOOLS else name)
    if not path.is_file():
        raise SetupError(f"{name} is not installed in {tools}; run: gate.py install --dest {tools} {name}")
    return path


def run(cmd: list[str], cwd: Path, timeout: int, env: dict | None = None) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout,
                              stdin=subprocess.DEVNULL, env=env)
    except subprocess.TimeoutExpired as exc:
        raise SetupError(f"{Path(cmd[0]).name} timed out after {timeout} s") from exc
    except OSError as exc:
        raise SetupError(f"cannot run {cmd[0]}: {exc}") from exc


def tail(text: str, n: int = 2000) -> str:
    return text[-n:].strip()


# ---------------------------------------------------------------- checks

def check_tests(ctx: argparse.Namespace, rep: Report) -> None:
    commands = []
    if not ctx.test_command.strip():
        ctx.test_command = ctx.settings["gate"].get("test_command") or ""
    if ctx.test_command.strip():
        commands.append(("test command", ctx.test_command))
    for rel, text in records_on(ctx, None):
        section = abf.done_when(ctx.settings, text)
        for cmd in abf.done_when_commands(section or ""):
            commands.append((f"{Path(rel).name} done-when", cmd))
    if not ctx.test_command.strip():
        rep.error("no test command: set the gate workflow's test-command input, or gate.test_command in the "
                  "settings (use `true` only if the project really has no tests)")
    timeout = ctx.settings["gate"]["command_timeout_seconds"]
    for label, cmd in commands:
        try:
            proc = subprocess.run(cmd, shell=True, cwd=ctx.project, capture_output=True, text=True,
                                  timeout=timeout, stdin=subprocess.DEVNULL)
        except subprocess.TimeoutExpired:
            rep.error(f"{label} timed out after {timeout} s: {cmd}")
            continue
        if proc.returncode != 0:
            rep.error(f"{label} failed (exit {proc.returncode}): {cmd}\n{tail(proc.stdout + proc.stderr)}")
        else:
            rep.note(f"{label} passed: {cmd}")


TEST_SECTIONS = {
    "pyproject.toml": re.compile(r"^tool\.(pytest|coverage)\b"),
    "setup.cfg": re.compile(r"^(tool:pytest|pytest|coverage:.*)$"),
}
SECTION = re.compile(r"^\s*\[{1,2}\s*([A-Za-z0-9_.:\-\" ]+?)\s*\]{1,2}\s*([#;].*)?$")
PACKAGE_JSON_TEST_KEYS = ("jest", "vitest", "mocha", "ava", "c8", "nyc")


def test_config(name: str, data: bytes | None) -> str:
    """The test configuration inside a shared file (pyproject.toml, setup.cfg, package.json), as text."""
    if data is None:
        return ""
    text = data.decode("utf-8", errors="replace")
    if name == "package.json":
        try:
            obj = json.loads(text)
        except ValueError:
            return text
        if not isinstance(obj, dict):
            return text
        scripts = obj.get("scripts") if isinstance(obj.get("scripts"), dict) else {}
        picked = {k: obj[k] for k in PACKAGE_JSON_TEST_KEYS if k in obj}
        picked["scripts"] = {k: v for k, v in scripts.items() if "test" in k.lower()}
        return json.dumps(picked, sort_keys=True)
    keep, kept = False, []
    for line in text.splitlines():
        m = SECTION.match(line)
        if m:
            keep = bool(TEST_SECTIONS[name].match(m.group(1).replace('"', "")))
        if keep and line.strip() and not line.strip().startswith(("#", ";")):
            kept.append(line.rstrip())
    return "\n".join(kept)


AGENTS_BLOCK = re.compile(r"<!-- ai_builder_flow:begin\b.*?<!-- ai_builder_flow:end -->", re.S)


def agents_block(data: bytes | None) -> str | None:
    """The shared block that sync writes into AGENTS.md, or None."""
    m = AGENTS_BLOCK.search(data.decode("utf-8", errors="replace")) if data is not None else None
    return m.group(0) if m else None


def check_protected_paths(ctx: argparse.Namespace, rep: Report) -> None:
    if ctx.base is None:
        rep.warning("no base commit to compare with; protected paths not checked")
        return
    pp = ctx.settings["protected_paths"]
    locked, plain_frozen = matcher(pp["locked"]), matcher(pp["frozen"])
    when_named = matcher(pp.get("frozen_when_named", []))
    names: set[str] = set()
    if pp.get("frozen_when_named"):  # named by the approved records on the base, which the change cannot edit
        for _, text in records_on(ctx, ctx.base):
            names |= abf.named_paths(abf.done_when(ctx.settings, text) or "")

    def frozen(path: str) -> bool:
        return plain_frozen(path) or (when_named(path) and abf.is_named(path, names))

    expected = matcher(ctx.settings["gate"].get("locked_but_expected_to_change", []))
    for status, path, old in changes(ctx.project, ctx.base):
        if old is not None and status == "R":
            if locked(old) or frozen(old):
                rep.error(f"renames protected file {old} to {path}", path)
                continue
        if locked(path):
            if expected(path) and status in "AM":
                continue
            rep.error(f"changes locked file ({status}): the human makes changes here", path)
        elif frozen(path) and status not in "AC":
            rep.error(f"changes or deletes frozen file ({status}): add a new file instead", path)
        elif Path(path).name in (*TEST_SECTIONS, "package.json"):
            name = Path(path).name
            before = test_config(name, show(ctx.project, ctx.base, old or path))
            after = test_config(name, None if status == "D" else show(ctx.project, "HEAD", path))
            if before != after:
                rep.error("changes the test configuration in this file: the human makes changes here", path)
    if agents_block(show(ctx.project, ctx.base, "AGENTS.md")) != agents_block(show(ctx.project, "HEAD", "AGENTS.md")):
        rep.error("changes the ai_builder_flow block in AGENTS.md: change it in ai_builder_flow and re-run sync. "
                  "Project text outside the markers is yours to edit", "AGENTS.md")


def check_change_size(ctx: argparse.Namespace, rep: Report) -> None:
    if ctx.base is None:
        rep.warning("no base commit to compare with; change size not checked")
        return
    gate = ctx.settings["gate"]
    excluded = matcher(gate.get("size_exclude", []))
    out = git(ctx.project, "diff", "--relative", "--numstat", "-z", "-M", "--no-ext-diff", ctx.base, "HEAD")
    parts, i, files, lines, sizes = out.split("\0"), 0, 0, 0, []
    while i < len(parts) and parts[i]:
        added, deleted, path = parts[i].split("\t", 2)
        if path == "":  # rename: the old and new paths follow
            path, i = parts[i + 2], i + 3
        else:
            i += 1
        if excluded(path):
            continue
        n = (int(added) if added.isdigit() else 0) + (int(deleted) if deleted.isdigit() else 0)
        files, lines = files + 1, lines + n
        sizes.append((n, path))
    rep.note(f"{lines} changed lines in {files} files (limits {gate['max_changed_lines']} and "
             f"{gate['max_changed_files']})")
    biggest = ", ".join(f"{p} ({n})" for n, p in sorted(sizes, reverse=True)[:5])
    if lines > gate["max_changed_lines"]:
        rep.error(f"{lines} changed lines is over the limit of {gate['max_changed_lines']}; split the change. "
                  f"Largest: {biggest}")
    if files > gate["max_changed_files"]:
        rep.error(f"{files} changed files is over the limit of {gate['max_changed_files']}; split the change")


def round_scopes(raw: bytes | None, where: str) -> dict | None:
    if raw is None:
        return None
    try:
        data = json.loads(raw.decode("utf-8"))
    except (ValueError, UnicodeDecodeError) as exc:
        raise SetupError(f"the round state on {where} is not valid JSON: {exc}") from exc
    if not isinstance(data, dict) or not isinstance(data.get("scopes"), dict):
        raise SetupError(f"the round state on {where} has an unexpected shape")
    return {k: v for k, v in data["scopes"].items() if isinstance(v, dict)}


ROUND_FILE = re.compile(rf"{re.escape(abf.ROUNDS_RELDIR)}/[^/]+\.json")


def is_round_state(path: str) -> bool:
    """The default branch's state.json, or a branch's own round file."""
    return path == abf.STATE_RELPATH or bool(ROUND_FILE.fullmatch(path))


def check_round_limit(ctx: argparse.Namespace, rep: Report) -> None:
    """The round state the change touches must not show a cap reached, and the change must not clear an
    escalation (rounds.py check). A round file the change leaves alone belongs to an earlier change, whose
    escalation ended when the human landed or closed it (decisions/2026-12-20-hands-off-landing.md)."""
    if ctx.base:
        entries = changes(ctx.project, ctx.base)
        # A rename counts at both paths, as the hooks count it (git diff --no-renames lists both).
        changed = [p for s, new, old in entries for p in ((new, old) if s in "RC" else (new,))]
        touched = sorted({p for p in changed if is_round_state(p)})
    else:
        changed, touched = [], [p for p in tree_files(ctx.project, "HEAD") if is_round_state(p)]
    cap, tier = abf.round_limits(ctx.settings, changed)
    if tier:
        rep.note(f"round cap {cap} (tier {tier})")
    if not touched:
        anywhere = any(is_round_state(p) for p in tree_files(ctx.project, "HEAD"))
        rep.note("the change leaves the round state alone" if anywhere else "no round state in this project")
        return
    for path in touched:
        head = round_scopes(show(ctx.project, "HEAD", path), f"the head commit ({path})")
        base = round_scopes(show(ctx.project, ctx.base, path), f"the base commit ({path})") if ctx.base else None
        where = "" if path == abf.STATE_RELPATH else f" in {path}"
        for name, sc in sorted((head or {}).items()):
            if sc.get("status") == "escalated" or (isinstance(sc.get("count"), int) and sc["count"] > cap):
                rep.error(f"round scope {name}{where}: cap reached ({sc.get('status')}, {sc.get('count')} round(s), "
                          f"cap {cap}). The human answers the handoff note, then lands this change as it is or "
                          "closes it", path)
        for name, sc in sorted((base or {}).items()):
            if sc.get("status") == "escalated" and (head or {}).get(name, {}).get("status") != "escalated":
                rep.error(f"the change clears the escalation of round scope {name}{where}. Only the human ends "
                          "an escalation, by landing or closing the change that reached it", path)


def opengrep_scan(ctx: argparse.Namespace, rules: Path, target: Path, cwd: Path,
                  baseline: str | None = None) -> dict:
    cmd = [str(tool(ctx.tools, "opengrep")), "scan", "--config", str(rules), "--json", "--quiet",
           "--disable-nosem", "--x-ignore-semgrepignore-files", "--max-target-bytes", "0", "--timeout", "0"]
    # 0 turns off the 1 MB file limit and the per-rule timeout, which would skip a file silently;
    # command_timeout_seconds still bounds the whole scan.
    for pattern in ctx.settings["gate"].get("scan_exclude", []):
        cmd += ["--exclude", pattern]
    if baseline:
        cmd += ["--baseline-commit", baseline]
    proc = run(cmd + [str(target)], cwd, ctx.settings["gate"]["command_timeout_seconds"])
    try:
        out = json.loads(proc.stdout)
    except ValueError as exc:
        raise SetupError(f"opengrep exit {proc.returncode}, no JSON output: {tail(proc.stderr)}") from exc
    bad = [e for e in out.get("errors", []) if e.get("level") == "error" or "rule" in str(e.get("type", "")).lower()]
    if bad:
        raise SetupError("opengrep reported errors: " + "; ".join(str(e.get("message", e))[:300] for e in bad))
    return out


def relpath(path: str, root: Path) -> str:
    p = Path(path)
    p = p if p.is_absolute() else (root / p)
    try:
        return p.resolve().relative_to(root.resolve()).as_posix()
    except ValueError:
        return path


def check_opengrep(ctx: argparse.Namespace, rep: Report) -> None:
    if ctx.base is None:
        rep.warning("no base commit: every finding blocks")
    out = opengrep_scan(ctx, GATE_DIR / "rules", ctx.project, ctx.project, ctx.base)
    for r in out.get("results", []):
        rep.error(f"{r['check_id'].rsplit('.', 1)[-1]}: {' '.join(r['extra'].get('message', '').split())}",
                  relpath(r["path"], ctx.project), r["start"]["line"])


def check_validation(ctx: argparse.Namespace, rep: Report) -> None:
    if ctx.base is None:
        rep.warning("no base commit to compare with; validation not checked")
        return
    touched = [(s, p, o) for s, p, o in changes(ctx.project, ctx.base)
               if s in "MDRT" and Path(o or p).suffix in CODE_EXTENSIONS]
    if not touched:
        rep.note("no changed or deleted code files")
        return
    with tempfile.TemporaryDirectory(prefix="abf-validation-") as tmp:
        base_dir, head_dir = Path(tmp) / "base", Path(tmp) / "head"
        for status, path, old in touched:
            src = old or path  # compare a renamed file under its old name
            before = show(ctx.project, ctx.base, src)
            after = None if status == "D" else show(ctx.project, "HEAD", path)  # a symlink: its target text
            for root, data in ((base_dir, before), (head_dir, after)):
                if data is not None:
                    (root / src).parent.mkdir(parents=True, exist_ok=True)
                    (root / src).write_bytes(data)
        found = {}
        for name, root in (("base", base_dir), ("head", head_dir)):
            root.mkdir(exist_ok=True)
            out = opengrep_scan(ctx, GATE_DIR / "validation-rules", root, root)
            keys: Counter = Counter()
            where: dict = {}
            for r in out.get("results", []):
                rel = relpath(r["path"], root)
                lines = (root / rel).read_text(encoding="utf-8", errors="replace").splitlines()
                first = " ".join(lines[r["start"]["line"] - 1].split()) if r["start"]["line"] <= len(lines) else ""
                key = (rel, r["check_id"].rsplit(".", 1)[-1], first)
                keys[key] += 1
                where.setdefault(key, r["start"]["line"])
            found[name] = (keys, where)
    (base_keys, base_where), (head_keys, _) = found["base"], found["head"]
    for key, n in base_keys.items():
        if n > head_keys.get(key, 0):
            rel, rule, text = key
            rep.error(f"input validation removed ({rule}): `{text}` was on the base and is gone. Keep it, "
                      "or have the human approve the removal", rel, base_where[key])


def check_gitleaks(ctx: argparse.Namespace, rep: Report) -> None:
    with tempfile.TemporaryDirectory(prefix="abf-gitleaks-") as tmp:
        report = Path(tmp) / "report.json"
        cmd = [str(tool(ctx.tools, "gitleaks"))]
        if ctx.base:
            # --remerge-diff: what a merge commit adds beyond an automatic merge (plain log -p skips merges).
            cmd += ["git", "--log-opts", f"--remerge-diff {ctx.base}..HEAD -- ."]
        else:
            rep.warning("no base commit: scanning the working tree instead of the change's commits")
            cmd += ["dir"]
        cmd += ["--no-banner", "--redact", "--ignore-gitleaks-allow", "--exit-code", "1",
                "--report-format", "json", "--report-path", str(report), "."]
        proc = run(cmd, ctx.project, ctx.settings["gate"]["command_timeout_seconds"])
        try:
            leaks = json.loads(report.read_text(encoding="utf-8")) if report.is_file() else None
        except ValueError:
            leaks = None
        if leaks is None or (proc.returncode not in (0, 1)) or (proc.returncode == 1 and not leaks):
            raise SetupError(f"gitleaks exit {proc.returncode}: {tail(proc.stdout + proc.stderr)}")
        for leak in leaks:
            commit = (leak.get("Commit") or "")[:12]
            rep.error(f"possible secret ({leak.get('RuleID')}){' in commit ' + commit if commit else ''}: "
                      "remove it from the history and rotate it", leak.get("File"), leak.get("StartLine"))


def osv_vulns(ctx: argparse.Namespace, target: Path) -> tuple[set, list] | None:
    """Vulnerability keys and details for a directory, or None when it has no dependency files."""
    with tempfile.TemporaryDirectory(prefix="abf-osv-") as tmp:
        cfg = Path(tmp) / "empty.toml"
        cfg.write_text("")
        out = Path(tmp) / "out.json"
        env = dict(os.environ)
        env.setdefault("OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY", str(ctx.tools / "osv-db"))
        cmd = [str(tool(ctx.tools, "osv-scanner")), "scan", "source", "-r", "--format", "json",
               "--output-file", str(out), "--config", str(cfg), "--offline-vulnerabilities",
               "--download-offline-databases", "--no-resolve", "--no-ignore", "."]
        # --no-resolve: resolving transitive dependencies would send the package list to deps.dev.
        # --no-ignore: a tracked file listed in .gitignore is still a dependency file.
        proc = run(cmd, target, ctx.settings["gate"]["command_timeout_seconds"], env)
        if proc.returncode == 128:
            return None
        if proc.returncode not in (0, 1) or not out.is_file():
            raise SetupError(f"osv-scanner exit {proc.returncode}: {tail(proc.stdout + proc.stderr)}")
        data = json.loads(out.read_text(encoding="utf-8"))
    keys, details = set(), []
    for res in data.get("results") or []:
        source = relpath((res.get("source") or {}).get("path", ""), target)
        for pkg in res.get("packages") or []:
            info = pkg.get("package") or {}
            for vuln in pkg.get("vulnerabilities") or []:
                key = (info.get("ecosystem"), info.get("name"), vuln.get("id"))
                keys.add(key)
                details.append((key, info.get("version"), source, vuln.get("summary") or ""))
    return keys, details


def check_osv(ctx: argparse.Namespace, rep: Report) -> None:
    with Tree(ctx.project, "HEAD") as head_dir:
        head = osv_vulns(ctx, head_dir)
    if head is None:
        rep.note("no dependency files found")
        return
    base_keys: set = set()
    if ctx.base:
        with Tree(ctx.project, ctx.base) as base_dir:
            if base_dir.is_dir():
                base = osv_vulns(ctx, base_dir)
                base_keys = base[0] if base else set()
    else:
        rep.warning("no base commit: every known vulnerability blocks")
    for key, version, source, summary in head[1]:
        eco, name, vid = key
        msg = f"{name} {version} ({eco}) has {vid}: {summary}".strip()
        if key in base_keys:
            rep.warning(f"already on the base: {msg}", source)
        else:
            rep.error(f"the change brings in {msg}. Use a fixed version", source)


def changed_or_all(ctx: argparse.Namespace, pick) -> list[str]:
    """Files the change adds or modifies that `pick` selects; every such file when there is no base."""
    if ctx.base is not None:
        return [p for s, p, _ in changes(ctx.project, ctx.base) if s in "AMRC" and pick(p)]
    out = git(ctx.project, "ls-files", "-z", "--", ".")
    return [p for p in out.split("\0") if p and pick(p)]


def check_zizmor(ctx: argparse.Namespace, rep: Report) -> None:
    files = changed_or_all(ctx, lambda p: re.match(r"^\.github/(workflows/[^/]+\.ya?ml|actions/.+/action\.ya?ml)$", p))
    if not files:
        rep.note("no workflow files changed")
        return
    proc = run([str(tool(ctx.tools, "zizmor")), "--format=plain", "--no-progress", *files], ctx.project,
               ctx.settings["gate"]["command_timeout_seconds"])
    if proc.returncode == 0:
        rep.note(f"zizmor: no findings in {len(files)} workflow files")
    elif proc.returncode >= 10 or proc.returncode == 1:
        # zizmor exits 1 on findings in older releases and 10-14 by highest severity in newer ones.
        rep.error("zizmor findings in changed workflow files:\n" + tail(proc.stdout, 6000))
    else:
        raise SetupError(f"zizmor exit {proc.returncode}: {tail(proc.stdout + proc.stderr)}")


DOCKERFILE = re.compile(r"(^|/)(Dockerfile(\.[^/]*)?|[^/]+\.[Dd]ockerfile|Containerfile)$")


def is_iac(project: Path, rel: str) -> bool:
    if re.search(r"\.(tf|tf\.json|bicep)$", rel) or rel.endswith("Chart.yaml"):
        return True
    if re.search(r"\.(ya?ml|json|template)$", rel):
        try:
            text = (project / rel).read_text(encoding="utf-8", errors="replace")[:20000]
        except OSError:
            return False
        return "AWSTemplateFormatVersion" in text or (
            bool(re.search(r"^apiVersion:", text, re.M)) and bool(re.search(r"^kind:", text, re.M)))
    return False


def check_iac(ctx: argparse.Namespace, rep: Report) -> None:
    timeout = ctx.settings["gate"]["command_timeout_seconds"]
    dockerfiles = changed_or_all(ctx, lambda p: bool(DOCKERFILE.search(p)))
    iac = changed_or_all(ctx, lambda p: not p.startswith(".github/") and is_iac(ctx.project, p))
    if not dockerfiles and not iac:
        rep.note("no infrastructure files or Dockerfiles changed")
        return
    with tempfile.TemporaryDirectory(prefix="abf-iac-") as tmp:
        empty = Path(tmp) / "empty.yaml"
        empty.write_text("{}\n")
        if dockerfiles:
            threshold = ctx.settings["gate"].get("hadolint_failure_threshold", "warning")
            proc = run([str(tool(ctx.tools, "hadolint")), "--no-color", "--format", "json", "--config", str(empty),
                        "--disable-ignore-pragma", "--failure-threshold", threshold, *dockerfiles], ctx.project,
                       timeout)
            try:
                findings = json.loads(proc.stdout or "[]")
            except ValueError as exc:
                raise SetupError(f"hadolint exit {proc.returncode}: {tail(proc.stdout + proc.stderr)}") from exc
            levels = ["error", "warning", "info", "style"]
            limit = levels.index(threshold) if threshold in levels else 1
            for f in findings:
                emit = rep.error if f.get("level") in levels[:limit + 1] else rep.warning
                emit(f"hadolint {f.get('code')}: {f.get('message')}", f.get("file"), f.get("line"))
        if iac:
            cmd = [str(tool(ctx.tools, "checkov")), "--quiet", "--compact", "--output", "json", "--skip-download",
                   "--config-file", str(empty)]
            for f in iac:
                cmd += ["-f", f]
            env = dict(os.environ, BC_SKIP_MAPPING="TRUE", CHECKOV_RUN_SCA_PACKAGE_SCAN_V2="false",
                       PRISMA_API_URL="", BC_API_KEY="")
            proc = run(cmd, ctx.project, timeout, env)
            try:
                data = json.loads(proc.stdout or "[]")
            except ValueError as exc:
                raise SetupError(f"checkov exit {proc.returncode}: {tail(proc.stdout + proc.stderr)}") from exc
            for block in data if isinstance(data, list) else [data]:
                for f in (block.get("results") or {}).get("failed_checks") or []:
                    path = (f.get("file_path") or "").lstrip("/")
                    rep.error(f"checkov {f.get('check_id')}: {f.get('check_name')}", path,
                              (f.get("file_line_range") or [1])[0])


# ---------------------------------------------------------------- install

def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def install(dest: Path, names: list[str]) -> int:
    manifest = json.loads((GATE_DIR / "tools.json").read_text(encoding="utf-8"))["tools"]
    names = names or [*BINARIES, *PYTHON_TOOLS]
    dest.mkdir(parents=True, exist_ok=True)
    cache = dest / ".downloads"
    cache.mkdir(exist_ok=True)
    for name in names:
        if name in PYTHON_TOOLS:
            venv = dest / f"venv-{name}"
            if not (venv / "bin" / name).is_file():
                # -I and cwd=dest: `python -m` would otherwise import a venv.py or pip.py from the checkout.
                subprocess.run([sys.executable, "-I", "-m", "venv", str(venv)], check=True, cwd=dest)
                subprocess.run([str(venv / "bin" / "python"), "-I", "-m", "pip", "install", "--quiet",
                                "--disable-pip-version-check", "--require-hashes", "--no-deps",
                                "--only-binary=:all:", "-r", str(GATE_DIR / PYTHON_TOOLS[name])],
                               check=True, cwd=dest)
            print(f"{name}: ready in {venv}")
            continue
        if name not in manifest:
            raise SetupError(f"unknown tool {name}; known: {', '.join([*manifest, *PYTHON_TOOLS])}")
        spec = manifest[name]
        blob = cache / spec["sha256"]
        if not blob.is_file() or sha256(blob) != spec["sha256"]:
            part = cache / (spec["sha256"] + ".part")
            with urllib.request.urlopen(spec["url"], timeout=300) as resp, open(part, "wb") as fh:
                shutil.copyfileobj(resp, fh)
            got = sha256(part)
            if got != spec["sha256"]:
                part.unlink()
                raise SetupError(f"{name}: SHA-256 mismatch for {spec['url']}: expected {spec['sha256']}, got {got}")
            part.replace(blob)
        target = dest / name
        if spec.get("archive_member"):
            with tarfile.open(blob) as tar:
                member = tar.getmember(spec["archive_member"])
                if not member.isfile():
                    raise SetupError(f"{name}: {spec['archive_member']} is not a file in the archive")
                with tar.extractfile(member) as src, open(target, "wb") as out:
                    shutil.copyfileobj(src, out)
        else:
            shutil.copyfile(blob, target)
        target.chmod(0o755)
        print(f"{name} {spec['version']}: verified {spec['sha256'][:12]}..., installed at {target}")
    return 0


# ---------------------------------------------------------------- main

def from_base(project: Path, base: str, argv: list[str]) -> int | None:
    """Run `gate.py all` as it is on the base commit, outside the checkout and with `python3 -I`.

    None when the base commit has no gate: the caller then runs this change's own copy.
    """
    with tempfile.TemporaryDirectory(prefix="abf-base-gate-") as tmp:
        core = abf.core_at(project, base, Path(tmp))
        if core is None:
            print(f"warning: the base commit {base[:12]} has no {abf.CORE_RELPATH}/gate, so the gate runs from "
                  "this change's own copy. A human must review this change.")
            return None
        gate = core / "gate" / "gate.py"
        if "def run_all(" not in gate.read_text(encoding="utf-8", errors="replace"):
            raise SetupError(f"the gate on the base commit {base[:12]} predates `gate.py all`; a human lands this "
                             "change (it updates the gate itself)")
        print(f"gate: loaded from the base commit {base[:12]}", flush=True)
        return subprocess.run([sys.executable, "-I", str(gate), *argv], stdin=subprocess.DEVNULL).returncode


def run_all(ctx: argparse.Namespace, prefix: str) -> int:
    """Every check in ORDER, each with its own report, then one summary line per check."""
    try:
        install(ctx.tools, [])
    except (OSError, subprocess.CalledProcessError) as exc:
        raise SetupError(f"cannot install the pinned scanners into {ctx.tools}: {exc}") from exc
    if ctx.base:
        print(f"comparing with base {ctx.base[:12]}")
    results = {}
    for name in ORDER:
        print(f"--- {name}", flush=True)
        rep = Report(name, prefix)
        try:
            RUNNERS[name](ctx, rep)
            results[name] = rep.finish()
        except (SetupError, abf.AbfError) as exc:
            print(f"{name}: setup error: {exc}")
            results[name] = EXIT_SETUP
    words = {0: "passed", EXIT_FAIL: "FAILED", EXIT_SETUP: "setup error"}
    print("--- summary")
    for name, code in results.items():
        print(f"gate: {name}: {words[code]}")
    failed = [n for n, c in results.items() if c == EXIT_FAIL]
    broken = [n for n, c in results.items() if c == EXIT_SETUP]
    if failed or broken:
        print(f"gate: refused ({', '.join(failed + broken)})")
        return EXIT_FAIL if failed else EXIT_SETUP
    print("gate: every check passed")
    return 0


RUNNERS = {"tests": check_tests, "protected-paths": check_protected_paths, "change-size": check_change_size,
           "round-limit": check_round_limit, "opengrep": check_opengrep, "validation": check_validation,
           "gitleaks": check_gitleaks, "osv-scanner": check_osv, "zizmor": check_zizmor, "iac": check_iac}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    ins = sub.add_parser("install", help="download pinned tools")
    ins.add_argument("--dest", type=Path, required=True)
    ins.add_argument("names", nargs="*")
    for name in (*CHECKS, "all"):
        p = sub.add_parser(name)
        if name == "all":
            p.add_argument("--from-base", action="store_true",
                           help="run the gate as it is on the base commit, isolated from this change")
        p.add_argument("--project-dir", type=Path, default=Path("."))
        p.add_argument("--base", default="")
        p.add_argument("--default-branch", default="")
        p.add_argument("--tools", type=Path, default=Path(os.environ.get("ABF_TOOLS_DIR", "abf-tools")))
        p.add_argument("--test-command", default="")
    args = ap.parse_args(argv)
    try:
        if args.cmd == "install":
            return install(args.dest.absolute(), args.names)
        args.project = args.project_dir.absolute()
        args.tools = args.tools.absolute()
        check_git_version()
        if not git_ok(args.project, "rev-parse", "--is-inside-work-tree"):
            raise SetupError(f"{args.project} is not inside a git work tree")
        args.base = resolve_base(args.project, args.base, args.default_branch)
        if args.base:
            os.environ["GIT_ATTR_SOURCE"] = args.base  # for git here and in every scanner that runs git
        if args.cmd == "all" and args.from_base:
            if not args.base:
                raise SetupError("--from-base needs a base commit (--base or --default-branch)")
            code = from_base(args.project, args.base,
                             ["all", "--project-dir", str(args.project), "--base", args.base,
                              "--tools", str(args.tools), "--test-command", args.test_command])
            if code is not None:
                return code
        args.settings = load_settings(args.project, args.base)
        if args.cmd == "all":
            return run_all(args, git(args.project, "rev-parse", "--show-prefix").strip())
        rep = Report(args.cmd, git(args.project, "rev-parse", "--show-prefix").strip())
        if args.base:
            rep.note(f"comparing with base {args.base[:12]}")
        RUNNERS[args.cmd](args, rep)
        return rep.finish()
    except (SetupError, abf.AbfError) as exc:
        print(f"::error::{esc(f'{args.cmd}: {exc}')}" if os.environ.get("GITHUB_ACTIONS") == "true" else "",
              end="\n" if os.environ.get("GITHUB_ACTIONS") == "true" else "")
        print(f"{args.cmd}: setup error: {exc}", file=sys.stderr)
        return EXIT_SETUP


if __name__ == "__main__":
    sys.exit(main())
