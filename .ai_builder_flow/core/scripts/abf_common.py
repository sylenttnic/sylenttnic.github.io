"""Shared helpers for the ai_builder_flow hooks and scripts.

Python 3.10+, standard library only. In a project, this file lives at
<project>/.ai_builder_flow/core/scripts/abf_common.py. Project settings live in
<project>/.ai_builder_flow/settings.json and override core/settings.default.json.
Round state is written only by the hooks and scripts, never by the agent's edit tools. On the default
branch it lives in <project>/.ai_builder_flow/state.json; on any other branch each branch keeps its own
<project>/.ai_builder_flow/rounds/<branch>.json, and its deferred findings beside records.deferred, so
parallel pull requests never conflict on them (decisions/2026-12-20-hands-off-landing.md).
"""

from __future__ import annotations

import datetime as _dt
import io
import json
import os
import re
import subprocess
import tarfile
import tempfile
from pathlib import Path

CORE_DIR = Path(__file__).absolute().parent.parent
DEFAULT_SETTINGS = CORE_DIR / "settings.default.json"
ABF_DIRNAME = ".ai_builder_flow"
STATE_VERSION = 1
HISTORY_LIMIT = 50
CORE_RELPATH = f"{ABF_DIRNAME}/core"
STATE_RELPATH = f"{ABF_DIRNAME}/state.json"
ROUNDS_RELDIR = f"{ABF_DIRNAME}/rounds"
RECORD_KEYS = ("tasks", "approved", "done_when", "deferred", "handoffs", "findings", "decisions")
SETTINGS_OBJECTS = ("rounds", "escalation", "records", "protected_paths", "budgets", "gate", "sync")


class AbfError(Exception):
    """A configuration or state problem the human must fix."""


def with_lines(text: str | None, lines: list[str]) -> str:
    """text with each of lines it lacks (compared without surrounding spaces) added at its end, in order.

    sync.ignore_lines uses it: a project's formatter or linter ignore file (for example .prettierignore)
    must list the files sync writes, or the project's own whole-tree checks fail on them."""
    text = text or ""
    have = {line.strip() for line in text.splitlines()}
    missing = [line for line in dict.fromkeys(lines) if line.strip() not in have]
    if not missing:
        return text
    if text and not text.endswith("\n"):
        text += "\n"
    return text + "".join(f"{line}\n" for line in missing)


# ---------------------------------------------------------------- locations

def git_toplevel(start: Path) -> Path | None:
    try:
        out = subprocess.run(
            ["git", "-C", str(start), "rev-parse", "--show-toplevel"],
            capture_output=True, text=True, check=True, stdin=subprocess.DEVNULL,
        ).stdout.strip()
        return Path(out) if out else None
    except (OSError, subprocess.CalledProcessError):
        return None


def project_root(hint: str | None = None) -> Path:
    """The project this copy of core belongs to.

    Order: ABF_PROJECT_ROOT, then the vendored location (<root>/.ai_builder_flow/core),
    then the git work tree of the hint, CLAUDE_PROJECT_DIR or the current directory.
    """
    env = os.environ.get("ABF_PROJECT_ROOT")
    if env:
        return Path(env).absolute()
    if CORE_DIR.parent.name == ABF_DIRNAME:
        return CORE_DIR.parent.parent
    for start in (hint, os.environ.get("CLAUDE_PROJECT_DIR"), os.getcwd()):
        if start:
            return git_toplevel(Path(start)) or Path(start).absolute()
    return Path.cwd()


def abf_dir(root: Path) -> Path:
    return root / ABF_DIRNAME


def git_head(root: Path) -> str | None:
    try:
        return subprocess.run(
            ["git", "-C", str(root), "rev-parse", "HEAD"],
            capture_output=True, text=True, check=True, stdin=subprocess.DEVNULL,
        ).stdout.strip() or None
    except (OSError, subprocess.CalledProcessError):
        return None


def utc_now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def utc_stamp() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")


# ---------------------------------------------------------------- settings

def _merge(base: dict, over: dict) -> dict:
    out = dict(base)
    for key, value in over.items():
        if isinstance(value, dict) and isinstance(out.get(key), dict):
            out[key] = _merge(out[key], value)
        else:
            out[key] = value
    return out


def glob_to_regex(pattern: str) -> re.Pattern:
    """Gitignore-style glob for a path relative to the project: ** crosses folders, * and ? do not."""
    out, i = [], 0
    while i < len(pattern):
        if pattern.startswith("**/", i):
            out.append("(?:.*/)?")
            i += 3
        elif pattern.startswith("/**", i) and i + 3 == len(pattern):
            out.append("(?:/.*)?")
            i += 3
        elif pattern.startswith("**", i):
            out.append(".*")
            i += 2
        elif pattern[i] == "*":
            out.append("[^/]*")
            i += 1
        elif pattern[i] == "?":
            out.append("[^/]")
            i += 1
        else:
            out.append(re.escape(pattern[i]))
            i += 1
    return re.compile("^" + "".join(out) + "$")


def load_settings(root: Path) -> dict:
    try:
        settings = json.loads(DEFAULT_SETTINGS.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise AbfError(f"cannot read default settings {DEFAULT_SETTINGS}: {exc}") from exc
    project = abf_dir(root) / "settings.json"
    if project.is_file():
        try:
            data = json.loads(project.read_text(encoding="utf-8"))
        except ValueError as exc:
            raise AbfError(f"{project} is not valid JSON: {exc}") from exc
        if not isinstance(data, dict):
            raise AbfError(f"{project} must hold one JSON object")
        settings = _merge(settings, data)
    return check_settings(settings)


def _count(value, low: int) -> bool:
    return isinstance(value, int) and not isinstance(value, bool) and value >= low


def _texts(value) -> bool:
    return isinstance(value, list) and all(isinstance(v, str) and v.strip() for v in value)


def _inside(path) -> bool:
    """A project-relative path that cannot leave the project or reach .git."""
    return (isinstance(path, str) and bool(path.strip()) and not path.startswith("/") and "\\" not in path
            and not any(part in ("", ".", "..", ".git") for part in path.split("/")))


def check_settings(settings: dict) -> dict:
    """Check the settings the hooks, scripts and gate read; clamp the round cap to the ceiling."""
    for key in SETTINGS_OBJECTS:
        if not isinstance(settings.get(key, {}), dict):
            raise AbfError(f"settings: {key} must be a JSON object, not {type(settings[key]).__name__}")
    if not isinstance(settings.get("fast_checks", []), list):
        raise AbfError("settings: fast_checks must be a list")
    rounds = settings.get("rounds", {})
    cap, ceiling = rounds.get("cap"), rounds.get("ceiling")
    if not _count(cap, 0) or not _count(ceiling, 1):
        raise AbfError("settings: rounds.cap must be an integer >= 0 and rounds.ceiling an integer >= 1")
    rounds["cap"] = min(cap, ceiling)  # the ceiling is a hard limit on the cap
    tiers = rounds.get("tiers", {})
    if not isinstance(tiers, dict) or not all(_count(v, 0) for v in tiers.values()):
        raise AbfError("settings: rounds.tiers must map each tier name to a cap, an integer >= 0")
    globs = rounds.get("tier_globs", {})
    if not isinstance(globs, dict) or any(k not in tiers or not _texts(v) for k, v in globs.items()):
        raise AbfError("settings: rounds.tier_globs must map names from rounds.tiers to lists of globs")
    if rounds.get("default_tier", "") not in ("", *tiers):
        raise AbfError("settings: rounds.default_tier must be empty or a name from rounds.tiers")
    if not _count(rounds.get("total_cap", 0), 0):
        raise AbfError("settings: rounds.total_cap must be an integer >= 0 (0 means no total cap)")
    escalation = settings.get("escalation", {})
    if not isinstance(escalation.get("route"), str) or not escalation["route"].strip() \
            or not _texts(escalation.get("owner_only", [])):
        raise AbfError("settings: escalation.route must be text and escalation.owner_only a list of text")
    records = settings.get("records", {})
    for key in RECORD_KEYS:
        if not isinstance(records.get(key), str) or not records[key].strip():
            raise AbfError(f"settings: records.{key} must be text")
        if key not in ("approved", "done_when") and not _inside(records[key].rstrip("/")):
            raise AbfError(f"settings: records.{key} must be a path inside the project (no '..', no leading /)")
    try:
        re.compile(records["approved"])
    except re.error as exc:
        raise AbfError(f"settings: records.approved is not a regular expression: {exc}") from exc
    if not _texts(settings.get("protected_paths", {}).get("frozen_when_named", [])):
        raise AbfError("settings: protected_paths.frozen_when_named must be a list of globs")
    ignores = settings.get("sync", {}).get("ignore_lines", {})
    if not isinstance(ignores, dict) or any(
            not _inside(k) or not _texts(v) or any("\n" in line or "\r" in line for line in v)
            for k, v in ignores.items()):
        raise AbfError("settings: sync.ignore_lines must map project-relative file paths (no '..' or .git) "
                       "to lists of single lines")
    gate = settings.get("gate", {})
    if gate.get("mode", "pr") not in ("pr", "trunk") or not isinstance(gate.get("test_command", ""), str):
        raise AbfError("settings: gate.mode must be \"pr\" or \"trunk\", and gate.test_command text")
    if not isinstance(gate.get("auto_merge", False), bool):
        raise AbfError("settings: gate.auto_merge must be true or false")
    for i, check in enumerate(settings.get("fast_checks", [])):
        if not isinstance(check, dict) or not isinstance(check.get("run"), str) or not check["run"].strip():
            raise AbfError(f"settings: fast_checks[{i}] needs a non-empty 'run' command")
    return settings


def route_text(settings: dict) -> str:
    """Where an escalation goes, as one paragraph for the agent and the handoff note."""
    escalation = settings["escalation"]
    text = f"Escalation route: {escalation['route'].strip()}"
    if escalation.get("owner_only"):
        text += " Only these go to the owner: " + "; ".join(escalation["owner_only"]) + "."
    return text


# ---------------------------------------------------------------- the change and its base

def default_branch_ref(root: Path) -> str | None:
    """origin's default branch, else origin/main or origin/master, else a local main or master."""
    out = subprocess.run(["git", "-C", str(root), "symbolic-ref", "-q", "--short", "refs/remotes/origin/HEAD"],
                         capture_output=True, text=True, stdin=subprocess.DEVNULL).stdout.strip()
    for ref in ([out] if out else []) + ["origin/main", "origin/master", "main", "master"]:
        if subprocess.run(["git", "-C", str(root), "rev-parse", "-q", "--verify", f"{ref}^{{commit}}"],
                          capture_output=True, stdin=subprocess.DEVNULL).returncode == 0:
            return ref
    return None


def own_branch(root: Path) -> str | None:
    """The branch this work tree is on, or None on the default branch (main and master always count),
    on a detached HEAD, or when no default branch is known."""
    proc = subprocess.run(["git", "-C", str(root), "symbolic-ref", "-q", "--short", "HEAD"],
                          capture_output=True, text=True, stdin=subprocess.DEVNULL)
    name = proc.stdout.strip() if proc.returncode == 0 else ""
    ref = default_branch_ref(root)
    if not name or ref is None:
        return None
    default = ref.split("/", 1)[1] if ref.startswith("origin/") else ref
    return None if name in (default, "main", "master") else name


def branch_slug(name: str) -> str:
    """A branch name as one safe file name: feature/login becomes feature-login. Names that differ only
    in the characters replaced (a/b and a-b) share a file."""
    return re.sub(r"[^A-Za-z0-9._-]+", "-", name).strip(".-")[:120].strip(".-") or "branch"


def state_path(root: Path) -> Path:
    """Where this work tree's round state lives: its branch's own file, or the shared one."""
    branch = own_branch(root)
    return root / (f"{ROUNDS_RELDIR}/{branch_slug(branch)}.json" if branch else STATE_RELPATH)


def deferred_path(root: Path, settings: dict) -> Path:
    """Where deferred findings go: records.deferred on the default branch; on another branch, a file of its
    own in a folder named after records.deferred (.ai_builder_flow/deferred/<branch>.md by default)."""
    path = record_path(root, settings, "deferred")
    branch = own_branch(root)
    return path.with_suffix("") / f"{branch_slug(branch)}{path.suffix or '.md'}" if branch else path


def resume_hint(root: Path) -> str:
    """How work goes on once the human has answered an escalation, for the hooks' messages."""
    if own_branch(root):
        return ("Once it is answered, the escalation ends with this branch: the next session continues on a "
                "new branch.")
    return f"Once it is answered, the human resets the counter with {CORE_RELPATH}/scripts/rounds.py."


def change_base(root: Path) -> str | None:
    """Where the current change left the default branch (its merge base), or None."""
    ref = default_branch_ref(root)
    if not ref:
        return None
    proc = subprocess.run(["git", "-C", str(root), "merge-base", ref, "HEAD"], capture_output=True, text=True,
                          stdin=subprocess.DEVNULL)
    return proc.stdout.strip() or None


def changed_files(root: Path, base: str | None) -> list[str]:
    """Files the change touches: committed and uncommitted since the base, and untracked ones."""
    def lines(*args: str) -> list[str]:
        proc = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True,
                              stdin=subprocess.DEVNULL)
        return [p for p in proc.stdout.split("\0") if p] if proc.returncode == 0 else []
    files = set(lines("diff", "--name-only", "-z", "--relative", "--no-renames", base or "HEAD", "--"))
    files.update(lines("ls-files", "-z", "--others", "--exclude-standard"))
    return sorted(files)


def round_limits(settings: dict, changed: list[str]) -> tuple[int, str | None]:
    """(cap, tier): the last tier in rounds.tiers whose globs match a changed file, else the default tier.

    List tiers from the lowest risk to the highest. Without tiers the cap is rounds.cap. The ceiling
    bounds every cap.
    """
    rounds = settings["rounds"]
    tier = rounds.get("default_tier") or None
    for name in rounds.get("tiers", {}):
        rxs = [glob_to_regex(p) for p in rounds.get("tier_globs", {}).get(name, [])]
        if any(rx.match(path) for rx in rxs for path in changed):
            tier = name
    cap = rounds["tiers"][tier] if tier else rounds["cap"]
    return min(cap, rounds["ceiling"]), tier


def limits_here(root: Path, settings: dict) -> tuple[int, str | None, str | None]:
    """(cap, tier, base) for the change in this working tree."""
    base = change_base(root)
    cap, tier = round_limits(settings, changed_files(root, base))
    return cap, tier, base


# ---------------------------------------------------------------- records

def record_files(settings: dict, paths: list[str]) -> list[str]:
    """The task records among these project-relative paths."""
    rx = glob_to_regex(settings["records"]["tasks"])
    return sorted(p for p in paths if rx.match(p))


def done_when(settings: dict, text: str) -> str | None:
    """The "done when" section of an approved task record, or None when the record is not approved."""
    records = settings["records"]
    if not re.search(records["approved"], text, re.M | re.I):
        return None
    heading = re.escape(records["done_when"].strip())
    m = re.search(rf"^## {heading}\s*$(.*?)(?=^## |\Z)", text, re.M | re.S)  # as before records existed
    return m.group(1) if m else ""


def done_when_commands(section: str) -> list[str]:
    return re.findall(r"^- `([^`]+)`", section, re.M)


def named_paths(section: str) -> set[str]:
    """Paths, folders and globs written in code spans of a "done when" section.

    An option's value counts (`--deselect=tests/x.py`), and a test id names its file (`tests/x.py::test_y`)."""
    names = set()
    for span in re.findall(r"`([^`\n]+)`", section):
        for token in span.split():
            token = token.strip("'\"(),;")
            if token.startswith("-") and "=" in token:
                token = token.split("=", 1)[1].strip("'\"")
            token = token.split("::", 1)[0]
            while token.startswith("./"):
                token = token[2:]
            token = token.rstrip("/")
            if token and not token.startswith("-") and token not in (".", ".."):
                names.add(token)
    return names


def is_named(path: str, names: set[str]) -> bool:
    """True when the path, a folder holding it, or a glob matching it is among the names."""
    for name in names:
        if path == name or path.startswith(name + "/"):
            return True
        if any(c in name for c in "*?") and glob_to_regex(name).match(path):
            return True
    return False


def named_in_tree(root: Path, settings: dict) -> set[str]:
    """Names from the "done when" sections of the approved task records in the working tree."""
    names: set[str] = set()
    pattern = settings["records"]["tasks"]
    for path in sorted(root.glob(pattern)):
        if path.is_file():
            section = done_when(settings, path.read_text(encoding="utf-8", errors="replace"))
            names |= named_paths(section or "")
    return names


def record_path(root: Path, settings: dict, key: str) -> Path:
    return root / settings["records"][key]


# ---------------------------------------------------------------- the vendored core on a commit

def core_at(project: Path, rev: str, dest: Path) -> Path | None:
    """Extract .ai_builder_flow/core as it is on `rev` into dest; None when that commit has none.

    `project` is the project's directory; git archive takes the path relative to it.
    """
    archive = subprocess.run(["git", "-C", str(project), "archive", rev, "--", CORE_RELPATH],
                             capture_output=True, stdin=subprocess.DEVNULL)
    if archive.returncode != 0:
        if subprocess.run(["git", "-C", str(project), "cat-file", "-e", f"{rev}^{{commit}}"],
                          capture_output=True, stdin=subprocess.DEVNULL).returncode == 0:
            return None  # the commit exists but has no core
        raise AbfError(f"cannot read {CORE_RELPATH} from {rev}: {archive.stderr.decode(errors='replace')}")
    with tarfile.open(fileobj=io.BytesIO(archive.stdout)) as tar:
        if hasattr(tarfile, "data_filter"):
            tar.extractall(dest, filter="data")
        else:  # Python before 3.10.12; git archive writes only the tracked files of one commit
            tar.extractall(dest)
    core = dest / CORE_RELPATH
    return core if (core / "gate" / "gate.py").is_file() else None


# ---------------------------------------------------------------- state

class State:
    """Round counters per scope, the last green commit, and a short history."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.path = state_path(root)
        if self.path.is_file():
            try:
                self.data = json.loads(self.path.read_text(encoding="utf-8"))
            except ValueError as exc:
                raise AbfError(f"{self.path} is not valid JSON ({exc}); a human must repair or reset it") from exc
            if not isinstance(self.data, dict) or not isinstance(self.data.get("scopes"), dict):
                raise AbfError(f"{self.path} has an unexpected shape; a human must repair or reset it")
        else:
            self.data = {"version": STATE_VERSION, "scopes": {}, "last_green_commit": None, "history": []}

    def scope(self, name: str) -> dict:
        sc = self.data["scopes"].setdefault(name, {"count": 0, "status": "active"})
        sc.setdefault("count", 0)
        sc.setdefault("status", "active")
        return sc

    def record(self, scope: str, event: str, detail: str = "") -> None:
        sc = self.scope(scope)
        sc["updated"] = utc_now()
        entry = {"time": sc["updated"], "scope": scope, "event": event, "count": sc["count"]}
        if detail:
            entry["detail"] = detail[:300]
        history = self.data.setdefault("history", [])
        history.append(entry)
        del history[:-HISTORY_LIMIT]

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(prefix=".state-", suffix=".json", dir=self.path.parent)
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as fh:
                json.dump(self.data, fh, indent=2, sort_keys=True)
                fh.write("\n")
            os.replace(tmp, self.path)
        except BaseException:
            Path(tmp).unlink(missing_ok=True)
            raise


# ---------------------------------------------------------------- rounds

def bump(root: Path, settings: dict, state: State, scope: str, detail: str,
         failure_text: str = "", limits: tuple[int, str | None, str | None] | None = None,
         ) -> tuple[str, int, Path | None]:
    """Count one more fix round for a scope.

    Returns (outcome, count, handoff_path). outcome is "continue" while the cap allows another
    round, or "escalate" once it does not. The cap is the change's tier cap (round_limits), and
    rounds.total_cap, when set, bounds the rounds counted across all scopes since the change left
    the default branch. Escalation is sticky: on a branch it ends with the branch's pull request, and on the
    default branch only a human reset clears it.
    """
    cap, tier, base = limits or limits_here(root, settings)
    total_cap = settings["rounds"].get("total_cap", 0)
    total = state.data.get("total")
    if not isinstance(total, dict) or total.get("base") != (base or "") or not _count(total.get("count"), 0):
        total = state.data["total"] = {"base": base or "", "count": 0}
    sc = state.scope(scope)
    if sc["status"] == "escalated":
        state.record(scope, "still-escalated", detail)
        return "escalate", sc["count"], None
    over_total = bool(total_cap) and total["count"] >= total_cap
    if sc["count"] < cap and not over_total:
        sc["count"] += 1
        total["count"] += 1
        state.record(scope, "fix-round", detail)
        return "continue", sc["count"], None
    sc["status"] = "escalated"
    why = (f"{total['count']} fix rounds across all scopes reached the total cap of {total_cap}" if over_total
           else f"{sc['count']} fix round(s) reached the cap of {cap}" + (f" for tier {tier}" if tier else ""))
    state.record(scope, "escalate", f"{why}; {detail}")
    handoff = write_handoff(root, settings, state, scope, detail, failure_text, cap=cap, why=why)
    return "escalate", sc["count"], handoff


def mark_green(root: Path, state: State, scope: str, detail: str = "") -> None:
    """Checks for this scope pass: clear its counter (unless escalated) and remember HEAD."""
    sc = state.scope(scope)
    if sc["status"] != "escalated":
        sc["count"] = 0
    head = git_head(root)
    if head:
        state.data["last_green_commit"] = head
    state.record(scope, "green", detail)


def is_round_record(root: Path, settings: dict, path: Path) -> bool:
    """True for the files the scripts write to keep round state and deferred findings: state.json, the
    branches' round files, records.deferred and the branches' deferred files."""
    deferred = record_path(root, settings, "deferred")
    path = path.resolve()
    return path in {(root / STATE_RELPATH).resolve(), deferred.resolve()} \
        or path.parent in {(root / ROUNDS_RELDIR).resolve(), deferred.with_suffix("").resolve()}


# A full git object id (SHA-1 or SHA-256), the only form of last_green_commit passed to git: a value read
# from a committed round file must never reach git as an option.
OBJECT_ID = re.compile(r"[0-9a-f]{40}(?:[0-9a-f]{24})?")


def apart_from(data: dict, scope: str) -> dict:
    """The round state without its history, its last green commit and one scope's entry."""
    rest = {k: v for k, v in data.items() if k not in ("history", "last_green_commit")}
    scopes = data.get("scopes")
    rest["scopes"] = {k: v for k, v in scopes.items() if k != scope} if isinstance(scopes, dict) else scopes
    return rest


def green_already_recorded(root: Path, settings: dict, state: State, scope: str) -> bool:
    """True when recording green for this scope would change nothing but the time. Without this, committing
    the record moves HEAD and the next Stop writes again, so a session that commits every change never
    reaches a clean tree. All of these must hold, or the caller records green as before:
      - the newest event in the round state is this scope's green;
      - last_green_commit is a full object id and an ancestor of HEAD (an amend or rebase replaces it);
      - HEAD differs from it only in round records (is_round_record);
      - apart from this scope and the history, the round state equals the one committed at
        last_green_commit (none committed there counts as empty), so no other scope's round or green was
        recorded since.
    So `git revert <last_green_commit>..HEAD` in stop-and-escalate takes back only this scope's own green
    records, never another scope's record or a passing change."""
    history = state.data.get("history")
    last = history[-1] if isinstance(history, list) and history and isinstance(history[-1], dict) else {}
    green, head = state.data.get("last_green_commit"), git_head(root)
    if (last.get("scope"), last.get("event")) != (scope, "green") or not isinstance(green, str) \
            or not OBJECT_ID.fullmatch(green) or not head:
        return False
    if green == head:
        return True

    def run(*args: str) -> subprocess.CompletedProcess:
        return subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True,
                              stdin=subprocess.DEVNULL)

    top = run("rev-parse", "--show-toplevel")
    if top.returncode != 0 or run("merge-base", "--is-ancestor", green, head).returncode != 0:
        return False
    top_dir = Path(top.stdout.strip()).resolve()
    diff = run("diff", "--name-only", "-z", "--no-renames", "--no-ext-diff", green, head, "--")
    if diff.returncode != 0 or not all(is_round_record(root, settings, top_dir / name)
                                       for name in diff.stdout.split("\0") if name):
        return False
    try:
        rel = state.path.resolve().relative_to(top_dir).as_posix()
    except ValueError:
        return False
    then: object = {"version": STATE_VERSION, "scopes": {}}
    if run("cat-file", "-e", f"{green}:{rel}").returncode == 0:
        shown = run("show", f"{green}:{rel}")
        try:
            then = json.loads(shown.stdout) if shown.returncode == 0 else None
        except ValueError:
            return False
    return isinstance(then, dict) and apart_from(then, scope) == apart_from(state.data, scope)


def reset(state: State, scope: str, reason: str) -> None:
    """Human only. Clears the scope, and the total across scopes, which the human has now seen."""
    sc = state.scope(scope)
    sc["count"] = 0
    sc["status"] = "active"
    if isinstance(state.data.get("total"), dict):
        state.data["total"]["count"] = 0
    state.record(scope, "reset", reason)


# ---------------------------------------------------------------- text

def clean_text(text: str, limit: int) -> str:
    """Tail of tool output, with control and invisible characters replaced."""
    import unicodedata
    if len(text) > limit:
        text = "[...]\n" + text[-limit:]
    out = []
    for ch in text:
        if ch in "\n\t":
            out.append(ch)
        elif unicodedata.category(ch) in ("Cc", "Cf", "Co", "Cn", "Cs"):
            out.append("?")
        else:
            out.append(ch)
    return "".join(out)


def write_handoff(root: Path, settings: dict, state: State, scope: str, detail: str,
                  failure_text: str, cap: int | None = None, why: str = "") -> Path:
    """Write the deterministic part of a handoff note when a round cap is reached."""
    cap = settings["rounds"]["cap"] if cap is None else cap
    why = why or f"{cap} fix round(s) reached the cap"
    green = state.data.get("last_green_commit") or "none recorded"
    rounds = [h for h in state.data.get("history", []) if h.get("scope") == scope][-(cap + 3):]
    lines = [
        f"# Handoff: {scope} round cap reached",
        "",
        f"Written by the ai_builder_flow scripts at {utc_now()}. The agent has stopped: {why}.",
        "",
        "## What was tried",
        "",
        f"- {cap} fix round(s) allowed in scope `{scope}`; the problem remains: {detail or 'see below'}.",
    ]
    lines += [f"- {h['time']} {h['event']} (round {h['count']}): {h.get('detail', '')}".rstrip(": ") for h in rounds]
    lines += ["", "## Last green commit", "", f"`{green}`", ""]
    if failure_text:
        lines += ["## Current failure (tail)", "", "~~~~text", clean_text(failure_text, 4000).rstrip(), "~~~~", ""]
    lines += [
        "## Question for the human",
        "",
        f"After {cap} fix round(s), `{scope}` still fails ({detail or 'see above'}). Which should happen next:",
        "(a) keep this approach, with a specific hint from you;",
        f"(b) revert to `{green}` and try an approach you describe;",
        "(c) change the checks or the spec (only you can do that)?",
        "",
        route_text(settings),
        "",
        "## To resume",
        "",
    ]
    if own_branch(root):
        lines += [
            "1. The human answers the question above, in the session or on the pull request. No command is needed.",
            "2. The escalation ends with this branch: the human lands its pull request as it is (with the bypass)",
            "   or closes it.",
            "3. Start a fresh session (Claude Code: /clear; Codex: a new thread) with this note as the prompt.",
            f"   It continues on a new branch from `{green}`, with fresh counters, and brings over any work",
            "   the answer keeps.",
            "",
        ]
    else:
        lines += [
            "1. Answer the question above.",
            f"2. Run `python3 {CORE_RELPATH}/scripts/rounds.py reset --scope {scope} --reason \"<your answer>\"`.",
            "3. Start a fresh session (Claude Code: /clear; Codex: a new thread) with this note as the prompt.",
            "",
        ]
    out_dir = record_path(root, settings, "handoffs")
    out_dir.mkdir(parents=True, exist_ok=True)
    path = out_dir / f"{utc_stamp()}-{scope}.md"
    path.write_text("\n".join(lines), encoding="utf-8")
    return path


def emit(obj: dict) -> None:
    print(json.dumps(obj))
