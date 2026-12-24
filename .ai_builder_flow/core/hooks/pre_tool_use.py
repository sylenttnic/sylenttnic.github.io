#!/usr/bin/env python3
"""PreToolUse hook for Claude Code and Codex: protect tests, checks, CI, hooks and settings.

Path classes come from settings ("protected_paths"):
  locked  never created, changed or deleted by the agent (CI, hooks, agent settings, core)
  frozen  may be created, never changed or deleted (tests, fixtures, task records,
          decisions, handoffs, findings). A file is frozen as soon as it exists.
  frozen_when_named
          frozen only while an approved task record's "done when" names the file, a
          folder holding it, or a glob matching it (settings "records" say where
          records are and how an approved one reads)

Tools inspected:
  Claude Code  Edit, Write, NotebookEdit, MultiEdit (tool_input.file_path / notebook_path)
  Codex        apply_patch (patch text in tool_input.command)
  both         Bash (tool_input.command), best effort: CI is the backstop for shell writes
  both         MCP tools that merge, or write files to a branch (push_files and the like)

Merging a pull request and pushing to the default branch are the human's, so the hook also blocks,
best effort: `gh pr merge`; gh api, curl and wget calls to a merge endpoint, an auto-merge endpoint,
a GraphQL merge mutation, or a write to the default branch's ref or contents; a `git push` that
reaches the default branch; MCP merge tools; and MCP file writes to the default branch. The default
branch is origin's, and main and master always count. Trunk mode's land.py pushes by itself.
With gate.auto_merge true in the settings, the owner lets the agent land its own pull request by
enabling (or disabling) auto-merge: `gh pr merge --auto` without --admin, three exact `gh api` forms
(PUT or DELETE on repos/<owner>/<repo>/pulls/<n>/auto_merge or its ccr/ proxy path, and one
enablePullRequestAutoMerge mutation; see gh_api_auto_merge), and MCP auto-merge tools pass. A shell
command counts only when it is typed as one plain gh call, so that what the hook reads is what gh sends;
curl and wget never count. GitHub then merges only when every required check passes. Direct merges stay
blocked (decisions/2026-12-20-hands-off-landing.md).

To block, the hook exits 2 with the reason on stderr; both tools honour that. Any
internal error also exits 2, so the hook fails closed even where the tool fails open.
"""

from __future__ import annotations

import fnmatch
import glob as _glob
import json
import os
import re
import shlex
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(Path(__file__).absolute().parent.parent / "scripts"))
import abf_common as abf  # noqa: E402

FILE_TOOLS = {"Edit", "Write", "NotebookEdit", "MultiEdit"}
SHELL_TOOLS = {"Bash"}
PATCH_TOOLS = {"apply_patch"}
EXIT_BLOCK = 2

SEPARATORS = {";", "&&", "||", "|", "&", "|&", "(", ")", ";;"}
REDIRECTS = {">", ">>", ">|", "&>", "&>>", "<>", ">&"}
# Wrappers run the command that follows them. The value says which of their options take a
# separate argument, so `nice -n 5 rm x` and `sudo -u bob rm x` unwrap to `rm x`.
WRAPPERS = {"sudo": {"-u", "-g", "-C", "-D", "-h", "-p", "-r", "-t", "-U"}, "doas": {"-u", "-C"},
            "env": {"-u", "-C", "-S", "--unset", "--chdir", "--split-string"}, "nice": {"-n", "--adjustment"},
            "command": set(), "nohup": set(), "time": {"-f", "-o"}, "builtin": set(), "exec": {"-a"},
            "timeout": {"-s", "-k", "--signal", "--kill-after"}, "stdbuf": {"-i", "-o", "-e"},
            "ionice": {"-c", "-n", "-p"}, "chronic": set(), "xargs": {"-a", "-d", "-E", "-I", "-L", "-n",
            "-P", "-s", "--arg-file", "--delimiter", "--max-args", "--max-procs", "--max-chars"}}
# Shell grammar words that come before a command: `if rm x`, `then rm x`, `do rm x`, `! rm x`, `{ rm x`.
RESERVED = {"if", "then", "else", "elif", "do", "while", "until", "!", "{", "}", "fi", "done", "esac",
            "time", "coproc"}
DELETE_ALL = {"rm", "rmdir", "unlink", "shred", "truncate", "chmod", "chown", "chgrp"}
DEST_LAST = {"cp", "install", "ln", "rsync"}
INPLACE = {"sed", "perl", "ruby"}
SHELLS = {"sh", "bash", "zsh", "dash", "ksh"}
INTERPRETERS = {"python", "python3", "node", "ruby", "perl", "deno", "bun"}
GIT_WRITES = {"rm", "mv", "checkout", "restore", "clean", "apply"}
GIT_OPTS_WITH_ARG = {"-C", "-c", "--git-dir", "--work-tree", "--namespace", "--super-prefix", "--config-env",
                     "--exec-path"}
TARGET_DIR_VERBS = {"cp", "mv", "install", "ln"}
WRITEY_CODE = re.compile(r"""['"][wa]b?\+?['"]|write|unlink|remove|rmtree|rename|replace\(|truncate|>""")


class Blocked(Exception):
    pass


# ---------------------------------------------------------------- patterns

glob_to_regex = abf.glob_to_regex


class Policy:
    def __init__(self, root: Path, settings: dict) -> None:
        self.root = Path(os.path.realpath(root))
        self.home = Path(os.path.realpath(Path.home()))
        self.settings = settings
        self._named: set[str] | None = None
        pp = settings.get("protected_paths", {})
        self.rules: list[tuple[str, str, re.Pattern, bool]] = []
        for cls in ("locked", "frozen", "frozen_when_named"):
            for pat in pp.get(cls, []):
                in_home = pat.startswith("~/")
                self.rules.append((cls, pat, glob_to_regex(pat[2:] if in_home else pat), in_home))

    def named(self, rel: str) -> bool:
        """frozen_when_named: frozen only when an approved task record's "done when" names the file."""
        if self._named is None:
            self._named = abf.named_in_tree(self.root, self.settings)
        return abf.is_named(rel, self._named)

    def classify(self, abs_path: Path) -> tuple[str, str] | None:
        """(class, pattern) for an absolute real path, locked before frozen; None if unprotected."""
        for base, in_home in ((self.root, False), (self.home, True)):
            try:
                rel = abs_path.relative_to(base).as_posix()
            except ValueError:
                continue
            for cls, pat, rx, home_rule in self.rules:
                if home_rule == in_home and rx.match(rel):
                    if cls == "frozen_when_named":
                        if in_home or not self.named(rel):
                            continue
                        return "frozen", f"{pat}, named by an approved task's done-when"
                    return cls, pat
        return None

    def check(self, raw: str, kind: str, cwd: Path, tool: str) -> None:
        """Raise Blocked if writing `raw` (kind: create or write) is not allowed."""
        p = Path(os.path.expanduser(raw))
        p = p if p.is_absolute() else cwd / p
        real = Path(os.path.realpath(p))
        hit = self.classify(real)
        if hit is None and kind == "write" and real.is_dir():
            hit = self.protected_inside(real)
        if hit is None:
            return
        cls, pat = hit
        if cls == "frozen" and kind == "create" and not real.exists():
            return
        shown = self.show(real)
        if cls == "locked":
            raise Blocked(f"{tool} would change {shown}, a locked path ({pat}). CI, hooks, agent settings and "
                          "ai_builder_flow files are changed only by the human.")
        raise Blocked(f"{tool} would change or delete {shown}, a frozen path ({pat}). You may add new tests and "
                      "records, but not edit or delete existing ones. If a test or check is wrong, or contradicts "
                      "the spec, stop and use the stop-and-escalate skill.")

    def protected_inside(self, directory: Path) -> tuple[str, str] | None:
        for f in list_files_under(directory):
            hit = self.classify(Path(os.path.realpath(f)))
            if hit:
                return hit
        return None

    def show(self, real: Path) -> str:
        try:
            return real.relative_to(self.root).as_posix()
        except ValueError:
            return str(real)


def list_files_under(directory: Path, limit: int = 20000) -> list[Path]:
    try:
        out = subprocess.run(["git", "-C", str(directory), "ls-files", "-z", "--cached", "--others",
                              "--exclude-standard", "--full-name", "--", "."],
                             capture_output=True, text=True, check=True, stdin=subprocess.DEVNULL).stdout
        top = abf.git_toplevel(directory)
        if top is not None:
            return [top / f for f in out.split("\0") if f][:limit]
    except (OSError, subprocess.CalledProcessError):
        pass
    found: list[Path] = []
    for dirpath, dirnames, filenames in os.walk(directory):
        dirnames[:] = [d for d in dirnames if d != ".git"]
        found.extend(Path(dirpath) / n for n in filenames)
        if len(found) >= limit:
            break
    return found[:limit]


# ---------------------------------------------------------------- apply_patch (Codex)

PATCH_LINE = re.compile(r"^\s*\*\*\* (Add File|Update File|Delete File|Move to): (.+?)\s*$")


def patch_targets(patch: str) -> list[tuple[str, str]]:
    targets = []
    for line in patch.splitlines():
        m = PATCH_LINE.match(line)
        if m:
            op, path = m.groups()
            targets.append((path, "create" if op in ("Add File", "Move to") else "write"))
    return targets


# ---------------------------------------------------------------- shell (best effort)

HEREDOC = re.compile(r"<<(-?)\s*(['\"]?)([A-Za-z_][A-Za-z0-9_]*)\2")
OPERATORS = re.compile(r"(&>>|&>|>>|>\||>&|<<<|<<|<>|\|\||&&|\|&|;;|[;&|()<>])")


def drop_heredoc_bodies(command: str) -> str:
    """Remove here-document bodies: they are data, and quotes inside them break the tokenizer."""
    out, pending = [], []
    for line in command.split("\n"):
        if pending:
            strip_tabs, word = pending[0]
            if (line.lstrip("\t") if strip_tabs else line) == word:
                pending.pop(0)
            continue
        out.append(line)
        pending = [(m.group(1) == "-", m.group(3)) for m in HEREDOC.finditer(line)]
    return "\n".join(out)


def normalize(command: str) -> str:
    """Join backslash-newline continuations the way the shell does, then drop here-doc bodies."""
    return drop_heredoc_bodies(re.sub(r"\\\r?\n", "", command.replace("\r\n", "\n")))


def tokenize(command: str) -> list[str]:
    text = normalize(command).replace("\r", " ").replace("\n", " ; ")
    try:
        lex = shlex.shlex(text, posix=True, punctuation_chars=";&|()<>")
        lex.whitespace_split = True
        lex.commenters = ""
        return list(lex)
    except ValueError:
        # Unbalanced quotes: split on whitespace and shell operators. This keeps `>file` as a
        # redirect and over-reports rather than under-reports.
        return [t for t in OPERATORS.sub(r" \1 ", text).replace("'", " ").replace('"', " ").split() if t]


def strip_prefixes(args: list[str]) -> list[str]:
    """Drop grammar words, variable assignments and wrappers (with their options) before the verb."""
    while args:
        head = args[0]
        if head in RESERVED or re.match(r"^[A-Za-z_][A-Za-z0-9_]*=", head):
            args = args[1:]
        elif os.path.basename(head) in WRAPPERS:
            takes_arg = WRAPPERS[os.path.basename(head)]
            args = args[1:]
            while args and args[0].startswith("-") and args[0] != "--":
                opt = args[0]
                args = args[2:] if opt in takes_arg else args[1:]
            if args and args[0] == "--":
                args = args[1:]
            if os.path.basename(head) == "timeout" and args:
                args = args[1:]  # the duration
        else:
            break
    return args


def simple_commands(tokens: list[str]) -> list[list[str]]:
    cmds, cur = [], []
    for t in tokens:
        if t in SEPARATORS:
            if cur:
                cmds.append(cur)
            cur = []
        else:
            cur.append(t)
    if cur:
        cmds.append(cur)
    return cmds


def expand(token: str, cwd: Path) -> list[str]:
    if any(c in token for c in "*?["):
        base = token if os.path.isabs(os.path.expanduser(token)) else str(cwd / token)
        hits = _glob.glob(os.path.expanduser(base))
        if hits:
            return hits
    return [token]


RESET = re.compile(r"rounds\.py\b.*?\breset\b", re.S)


def shell_targets(command: str, cwd: Path, depth: int = 0) -> list[tuple[str, str, Path]]:
    """(path, kind, cwd) for each path a shell command would write. Raises Blocked for counter resets.

    `cd` and `pushd` change the directory later commands in the chain resolve against.
    """
    if RESET.search(re.sub(r"\\\r?\n", "", command)):
        # Checked on the raw text so quoting, line continuations and wrappers cannot hide it.
        raise Blocked("only the human resets round counters (rounds.py reset). Use the stop-and-escalate "
                      "skill and ask the human instead.")
    tokens = tokenize(command)
    targets: list[tuple[str, str, Path]] = []
    for cmd in simple_commands(tokens):
        found: list[tuple[str, str]] = []
        args = list(cmd)
        # Redirections anywhere in the command.
        i, rest = 0, []
        while i < len(args):
            if args[i] in REDIRECTS and i + 1 < len(args):
                found.append((args[i + 1], "create"))
                i += 2
                continue
            if args[i] in ("<", "<<", "<<<") and i + 1 < len(args):
                i += 2
                continue
            rest.append(args[i])
            i += 1
        args = rest
        targets += [(raw, kind, cwd) for raw, kind in found]  # before any `continue` below
        found = []
        args = strip_prefixes(args)
        if not args:
            continue
        verb = os.path.basename(args[0])
        operands = [a for a in args[1:] if not a.startswith("-")]
        if verb in ("cd", "pushd"):
            dest = os.path.expanduser(operands[0]) if operands else str(Path.home())
            cwd = Path(dest) if os.path.isabs(dest) else cwd / dest
            continue
        target_dir = next((args[k + 1] for k in range(1, len(args) - 1) if args[k] in ("-t", "--target-directory")),
                          next((a.split("=", 1)[1] for a in args[1:] if a.startswith("--target-directory=")), None))
        if verb in TARGET_DIR_VERBS and target_dir is not None:
            sources = [a for a in operands if a != target_dir]
            found += [(os.path.join(target_dir, os.path.basename(s.rstrip("/"))), "create") for s in sources]
            found += [(a, "write") for a in sources] if verb == "mv" else []
        elif verb in DELETE_ALL:
            found += [(a, "write") for a in operands]
        elif verb == "mv":
            if operands:
                found += [(a, "write") for a in operands[:-1]] + [(operands[-1], "create")]
        elif verb in DEST_LAST:
            if len(operands) >= 2:
                found.append((operands[-1], "create"))
        elif verb == "tee":
            found += [(a, "create") for a in operands]
        elif verb == "touch":
            found += [(a, "create") for a in operands]
        elif verb in INPLACE and any(a.startswith("-i") or a.startswith("--in-place") or
                                     (a.startswith("-") and not a.startswith("--") and "i" in a[1:])
                                     for a in args[1:]):
            found += [(a, "write") for a in operands]
        elif verb == "dd":
            found += [(a[3:], "write") for a in args[1:] if a.startswith("of=")]
        elif verb == "git" and len(args) > 1:
            k, git_cwd = 1, cwd
            while k < len(args) and args[k].startswith("-"):
                if args[k] == "-C" and k + 1 < len(args):
                    dest = os.path.expanduser(args[k + 1])
                    git_cwd = Path(dest) if os.path.isabs(dest) else git_cwd / dest
                k += 2 if args[k] in GIT_OPTS_WITH_ARG else 1
            if k < len(args) and args[k] in GIT_WRITES:
                paths = [a for a in args[k + 1:] if not a.startswith("-") and a != "--"]
                if args[k] == "clean" and not paths:
                    paths = ["."]  # git clean deletes untracked files anywhere below
                targets += [(a, "write", git_cwd) for a in paths]
        elif verb == "find" and ("-delete" in args or "-exec" in args or "-execdir" in args):
            roots = []
            for a in args[1:]:
                if a.startswith("-") or a in ("(", "!"):
                    break
                roots.append(a)
            found += [(a, "write") for a in (roots or ["."])]
        elif verb in SHELLS and depth < 3:
            # -c, or combined short flags such as -lc, takes the script as the next argument.
            k = next((i for i, a in enumerate(args[1:], 1)
                      if a.startswith("-") and not a.startswith("--") and "c" in a[1:]), None)
            if k is not None and k + 1 < len(args):
                targets += shell_targets(args[k + 1], cwd, depth + 1)
        elif verb.rstrip("0123456789.") in INTERPRETERS and ({"-c", "-e"} & set(args)):
            k = next(i for i, a in enumerate(args) if a in ("-c", "-e"))
            code = args[k + 1] if k + 1 < len(args) else ""
            if WRITEY_CODE.search(code):
                found += [(lit, "write") for lit in re.findall(r"""['"]([^'"\s]+)['"]""", code)]
        targets += [(raw, kind, cwd) for raw, kind in found]
    return [(path, kind, base) for raw, kind, base in targets for path in expand(raw, base)]


# ---------------------------------------------------------------- merges and the default branch

# A REST path that merges: a pull request's merge or auto-merge endpoint (pulls/5/merge, a proxy's
# pulls/5/ccr/auto_merge), or the repository's merges endpoint.
REST_MERGE = re.compile(r"(?:^|/)pulls/[^/]+/(?:[^/]+/)*(?:auto[_-]?)?merge/?$|(?:^|/)repos/[^/]+/[^/]+/merges/?$",
                        re.I)
GRAPHQL_PATH = re.compile(r"(?:^|/)graphql/?$")
GRAPHQL_MERGE = re.compile(r"\b(?:mergePullRequest|enablePullRequestAutoMerge|mergeBranch)\b")
REF_PATH = re.compile(r"(?:^|/)git/refs/heads/(.+?)/?$")
CONTENTS_PATH = re.compile(r"(?:^|/)repos/[^/]+/[^/]+/contents(?:/|$)")
MCP_MERGE = re.compile(r"merge_?pull_?request|merge_?merge_?request|auto_?merge|merge_?branch|(?:^|_)pr_?merge"
                       r"|merge_?pr(?:_|$)", re.I)
MCP_DIRECT_MERGE = re.compile(r"merge_?pull_?request|merge_?merge_?request|merge_?branch|(?:^|_)pr_?merge"
                              r"|merge_?pr(?:_|$)", re.I)
MCP_FILE_WRITES = {"push_files", "create_or_update_file", "delete_file"}
GIT_PUSH_OPTS_WITH_ARG = {"--repo", "-o", "--push-option", "--receive-pack", "--exec"}
# (options naming the HTTP method, options that send a body and so make the default method POST)
HTTP_CLIENTS = {"gh": (("-X", "--method"), ("-f", "-F", "--field", "--raw-field", "--input")),
                "curl": (("-X", "--request"), ("-d", "--data", "--json", "-F", "--form", "-T", "--upload-file")),
                "wget": (("--method",), ("--post-data", "--post-file", "--body-data", "--body-file"))}


def merge_blocked(what: str, auto: bool = False) -> Blocked:
    if auto:
        return Blocked(f"{what} is merging a pull request directly, which only the human does. Land your own pull "
                       "request by enabling auto-merge, typed as one plain command: gh pr merge <number> --auto "
                       "(without --admin), or gh api -X PUT repos/<owner>/<repo>/pulls/<number>/auto_merge "
                       "-f merge_method=merge. GitHub merges it only when every required check passes.")
    return Blocked(f"{what} is merging a pull request, which only the human does. Push your own branch, open "
                   "the pull request, and stop there.")


def push_blocked(what: str, branch: str) -> Blocked:
    return Blocked(f"{what} would push to the default branch ({branch}). Push your own branch and open a pull "
                   "request. In trunk mode, land only with python3 .ai_builder_flow/core/scripts/land.py.")


def git_out(cwd: Path, *args: str) -> str:
    """git's output, or "" when git fails or cwd is not a repository (the caller then uses main and master)."""
    try:
        proc = subprocess.run(["git", "-C", str(cwd), *args], capture_output=True, text=True,
                              stdin=subprocess.DEVNULL, timeout=10)
    except (OSError, subprocess.TimeoutExpired):
        return ""
    return proc.stdout.strip() if proc.returncode == 0 else ""


def default_branches(cwd: Path, remotes: tuple[str, ...] = ()) -> set[str]:
    """main, master and the branch each named remote's HEAD points at (origin's always)."""
    names = {"main", "master"}
    for remote in dict.fromkeys(("origin", *remotes)):
        if re.fullmatch(r"[A-Za-z0-9._-]+", remote):
            head = git_out(cwd, "symbolic-ref", "-q", "--short", f"refs/remotes/{remote}/HEAD")
            if head.startswith(f"{remote}/"):
                names.add(head[len(remote) + 1:])
    return names


def hits_default(dest: str, defaults: set[str]) -> str | None:
    """The default branch a push destination reaches, else None. dest is a name, refs/heads/<name>, or a
    wildcard such as ma*, refs/heads/* or refs/*."""
    short = dest.removeprefix("refs/heads/")
    wild = any(c in dest for c in "*?[")
    for name in sorted(defaults):
        if short == name or (wild and (fnmatch.fnmatchcase(name, short)
                                       or fnmatch.fnmatchcase(f"refs/heads/{name}", dest))):
            return name
    return None


def default_name(defaults: set[str]) -> str:
    """The name to show for "the default branch": origin's when it is neither main nor master."""
    return next((d for d in sorted(defaults) if d not in ("main", "master")), sorted(defaults)[0])


def url_path(arg: str) -> str:
    return re.sub(r"^[A-Za-z][A-Za-z0-9+.-]*://[^/]+", "", arg).split("?", 1)[0].split("#", 1)[0]


def http_method(args: list[str], method_opts: tuple[str, ...], data_opts: tuple[str, ...]) -> str:
    for i, a in enumerate(args):
        for opt in method_opts:
            if a == opt and i + 1 < len(args):
                return args[i + 1].upper()
            if a.startswith(opt + "=") or (not opt.startswith("--") and a.startswith(opt) and len(a) > len(opt)):
                return a[len(opt):].lstrip("=").upper()
    sends_body = any(a == opt or a.startswith(opt + "=") or (opt.startswith("--data") and a.startswith(opt))
                     or (not opt.startswith("--") and a.startswith(opt)) for a in args for opt in data_opts)
    return "POST" if sends_body else "GET"


def gh_fields(args: list[str]) -> dict[str, str]:
    """The key=value fields of a gh api call (-f, -F, --field, --raw-field)."""
    fields: dict[str, str] = {}
    for i, a in enumerate(args):
        value = None
        if a in ("-f", "-F", "--field", "--raw-field") and i + 1 < len(args):
            value = args[i + 1]
        elif a.startswith(("--field=", "--raw-field=")):
            value = a.split("=", 1)[1]
        elif a[:2] in ("-f", "-F") and len(a) > 2:
            value = a[2:]
        if value is not None and "=" in value:
            key, val = value.split("=", 1)
            fields[key] = val
    return fields


def check_http(client: str, args: list[str], cwd: Path, auto: bool = False) -> None:
    """gh api, curl and wget: merge and auto-merge endpoints, GraphQL merge mutations, and writes to the
    default branch's ref or contents. auto (gate.auto_merge) only words the message: the auto-merge forms
    that pass are matched whole, before this runs (auto_merge_only)."""
    method = http_method(args, *HTTP_CLIENTS[client])
    paths = [url_path(a) for a in args if "/" in a]
    if any(REST_MERGE.search(p) for p in paths):
        raise merge_blocked(f"{client} calling a merge endpoint", auto)
    if client == "gh" and any(GRAPHQL_PATH.search(url_path(a)) for a in args):
        if any(GRAPHQL_MERGE.search(v) for v in gh_fields(args).values()):
            raise merge_blocked("a GraphQL merge mutation", auto)
    if method in ("GET", "HEAD"):
        return
    defaults = default_branches(cwd)
    for p in paths:
        ref = REF_PATH.search(p)
        hit = hits_default(ref.group(1), defaults) if ref else None
        if hit is None and client == "gh" and CONTENTS_PATH.search(p) and method in ("PUT", "DELETE"):
            branch = gh_fields(args).get("branch")
            hit = hits_default(branch, defaults) if branch else "the default branch, as no branch is named"
        if hit:
            raise push_blocked(f"{client} {method} {p}", hit)


def check_git_push(rest: list[str], cwd: Path) -> None:
    """rest: the arguments after `git ... push`."""
    positionals, flags, i = [], [], 0
    while i < len(rest):
        a = rest[i]
        if a == "--":
            positionals += rest[i + 1:]
            break
        if a in GIT_PUSH_OPTS_WITH_ARG:
            i += 2
            continue
        if a.startswith("-"):
            flags.append(a.split("=", 1)[0])
        else:
            positionals.append(a)
        i += 1
    shorts = "".join(f[1:] for f in flags if not f.startswith("--"))
    remote, refspecs = (positionals[0], positionals[1:]) if positionals else ("", [])
    defaults = default_branches(cwd, (remote,) if remote else ())
    if {"--all", "--mirror", "--branches"} & set(flags):
        raise push_blocked("git push --all or --mirror", default_name(defaults))
    if any(spec.lstrip("+") == ":" for spec in refspecs):
        raise push_blocked("git push with the matching refspec ':'", default_name(defaults))
    current = git_out(cwd, "symbolic-ref", "-q", "--short", "HEAD")
    if not refspecs:
        if "--tags" in flags:
            return  # tags only
        dests = {current}
        upstream = git_out(cwd, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{push}")
        dests.add(upstream.split("/", 1)[1] if "/" in upstream else "")
    elif "--delete" in flags or "d" in shorts:
        dests = set(refspecs)
    else:
        dests = set()
        for spec in refspecs:
            src, _, dst = spec.lstrip("+").partition(":")
            dst = dst or src
            dests.add(current if dst in ("HEAD", "@") else dst)
    for dest in dests:
        hit = hits_default(dest, defaults) if dest else None
        if hit:
            raise push_blocked("this git push", hit)


def closing_paren(text: str, i: int) -> int:
    """The index of the ")" that closes a "$(" whose contents start at i, or len(text) when unclosed."""
    depth, in_double, n = 1, False, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            i += 2
            continue
        if text.startswith("$(", i):
            i = closing_paren(text, i + 2) + 1
            continue
        if c == '"':
            in_double = not in_double
        elif not in_double:
            if c == "'":
                j = text.find("'", i + 1)
                i = n if j < 0 else j + 1
                continue
            if c == "(":
                depth += 1
            elif c == ")":
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    return n


def substitutions(text: str) -> list[str]:
    """The commands in $(...) and `...` that the shell runs, those inside double quotes included.
    Single-quoted text and backslash-escaped characters are literal."""
    found, in_double, i, n = [], False, 0, len(text)
    while i < n:
        c = text[i]
        if c == "\\":
            i += 2
            continue
        if text.startswith("$(", i):
            end = closing_paren(text, i + 2)
            found.append(text[i + 2:end])
            i = end + 1
            continue
        if c == "`":
            j = i + 1
            while j < n and text[j] != "`":
                j += 2 if text[j] == "\\" else 1
            found.append(text[i + 1:j])
            i = j + 1
            continue
        if c == '"':
            in_double = not in_double
        elif c == "'" and not in_double:
            j = text.find("'", i + 1)
            i = n if j < 0 else j + 1
            continue
        i += 1
    return found


def without_repo_flag(args: list[str]) -> list[str]:
    """gh's arguments without -R/--repo and its value, which gh takes before or between its command words."""
    out, i = [], 0
    while i < len(args):
        if args[i] in ("-R", "--repo"):
            i += 2
            continue
        out.append(args[i])
        i += 1
    return out


# `gh pr merge` options an auto-merge may use: switches, and options that take a value. -R/--repo also
# takes a value, and gh accepts it before `pr`, between `pr` and `merge`, and after.
GH_MERGE_SWITCHES = {"--auto", "--disable-auto", "--merge", "-m", "--squash", "-s", "--rebase", "-r",
                     "--delete-branch", "-d"}
GH_REPO_OPTS = {"-R", "--repo"}
GH_MERGE_VALUE_OPTS = {"--match-head-commit", "--subject", "-t", "--body", "-b", "--body-file", "-F",
                       "--author-email", "-A"} | GH_REPO_OPTS
# Text the shell would still expand, so the hook cannot see the arguments gh gets.
UNSEEN = re.compile(r"[$`*?\[\]{}\\]")
PR_REF = re.compile(r"[A-Za-z0-9][A-Za-z0-9._/:#-]*")


def gh_auto_merge(args: list[str]) -> bool:
    """True for gh's arguments (the words after `gh`) that only enable or disable auto-merge: `pr merge`
    with known switches, known options with their values, at most one pull request, and -R/--repo with its
    value wherever gh takes it. Options and values are paired in one pass, as gh pairs them: an option that
    takes a value takes the next word, so that word must not start with "-" (gh would take `--subject -R` as
    the subject "-R" and read what follows as options). --auto=false, a later --flag=value overriding an
    earlier one, --admin, any other option, a shell expansion, a glob or a brace all fail."""
    command, toggle, refs, i = [], False, 0, 0
    while i < len(args):
        a = args[i]
        name = a.split("=", 1)[0] if a.startswith("--") else a
        if UNSEEN.search(a):
            return False
        if name in GH_MERGE_VALUE_OPTS and (len(command) == 2 or name in GH_REPO_OPTS):
            if name != a:
                pass  # --subject=text, --repo=owner/name: the value is in the same word
            elif i + 1 >= len(args) or args[i + 1].startswith("-") or UNSEEN.search(args[i + 1]):
                return False
            else:
                i += 1
        elif len(command) < 2:
            if a != ("pr", "merge")[len(command)]:
                return False
            command.append(a)
        elif a in ("--auto", "--disable-auto"):
            toggle = True
        elif a.startswith("-"):
            if a not in GH_MERGE_SWITCHES:
                return False
        elif PR_REF.fullmatch(a) and refs == 0:
            refs = 1
        else:
            return False
        i += 1
    return len(command) == 2 and toggle


# The only characters a plain command may hold outside quotes: no redirection, pipe, list, subshell,
# process substitution, expansion, glob, brace, tilde, escape, comment or newline can change what runs.
PLAIN_UNQUOTED = frozenset("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 ._/:=@,+-")
# What the shell still acts on inside double quotes.
DOUBLE_QUOTED_ACTIVE = frozenset("$`\\!")
# Placeholders gh fills in an endpoint and in field values when it runs, after the hook has read them:
# :owner, :repo, :branch and {owner}, {repo}, {branch}. Matched anywhere, with no word boundary: gh ends
# the word at any non-ASCII letter (Go's \b), so `:branché` is a placeholder to gh.
GH_PLACEHOLDER = re.compile(r":(?:owner|repo|branch)|\{(?:owner|repo|branch)\}", re.I)
# Control characters a plain command may hold inside quotes, where the shell keeps them as they are.
QUOTED_CONTROLS = frozenset("\n\t")


def plain_words(command: str) -> list[str] | None:
    """The words of a command the shell runs exactly as written, as one simple command, else None. Outside
    quotes only PLAIN_UNQUOTED may appear; single-quoted text is literal; double-quoted text may not hold
    $, `, \\ or !. So no operator, redirection, expansion, glob or escape stands between these words and
    the argument list the program gets."""
    words: list[str] = []
    word, started, i = "", False, 0
    while i < len(command):
        c = command[i]
        if c in "'\"":
            end = command.find(c, i + 1)
            quoted = command[i + 1:end]
            if end < 0 or (c == '"' and DOUBLE_QUOTED_ACTIVE & set(quoted)) \
                    or any((ord(q) < 32 or ord(q) == 127) and q not in QUOTED_CONTROLS for q in quoted):
                return None
            word, started, i = word + command[i + 1:end], True, end + 1
        elif c == " ":
            if started:
                words.append(word)
            word, started, i = "", False, i + 1
        elif c in PLAIN_UNQUOTED:
            word, started, i = word + c, True, i + 1
        else:
            return None
    if started:
        words.append(word)
    return words


# The only `gh api` calls that count as an auto-merge, matched whole: the endpoint (GitHub's, or this
# cloud proxy's ccr/ path), its one optional field, and a mutation that holds one enablePullRequestAutoMerge
# with literal arguments and a selection of plain field names. Anything else, however close, is left to the
# usual checks, which block every merge and auto-merge form.
AUTO_MERGE_ENDPOINT = re.compile(r"repos/[A-Za-z0-9][A-Za-z0-9-]*/(?!\.\.?/)[A-Za-z0-9._-]+/pulls/[0-9]+"
                                 r"/(?:ccr/)?auto_merge")
AUTO_MERGE_METHOD = re.compile(r"merge_method=(?:merge|squash|rebase)")
AUTO_MERGE_MUTATION = re.compile(r'query=\s*mutation\s*\{\s*enablePullRequestAutoMerge\s*\(\s*input\s*:\s*\{'
                                 r'\s*pullRequestId\s*:\s*"[A-Za-z0-9_=-]+"\s*'
                                 r'(?:,\s*mergeMethod\s*:\s*(?:MERGE|SQUASH|REBASE)\s*)?\}\s*\)'
                                 r'\s*\{[\sA-Za-z0-9_]*\}\s*\}\s*', re.ASCII)


def gh_api_auto_merge(args: list[str]) -> bool:
    """True only for gh's arguments (the words after `gh`) in one of three exact forms:
      api -X PUT repos/<owner>/<repo>/pulls/<n>/[ccr/]auto_merge [-f merge_method=merge|squash|rebase]
      api -X DELETE repos/<owner>/<repo>/pulls/<n>/[ccr/]auto_merge
      api graphql -f query='mutation { enablePullRequestAutoMerge(input: {pullRequestId: "<id>"
                                       [, mergeMethod: MERGE|SQUASH|REBASE]}) { <fields> } }'
    No other word, option, order or spelling counts, so no option gh reads elsewhere in the command, no
    body from a file and no second field can change the request it sends."""
    if args[:3] == ["api", "-X", "PUT"] and len(args) in (4, 6) and AUTO_MERGE_ENDPOINT.fullmatch(args[3]):
        return len(args) == 4 or (args[4] == "-f" and AUTO_MERGE_METHOD.fullmatch(args[5]) is not None)
    if args[:3] == ["api", "-X", "DELETE"] and len(args) == 4:
        return AUTO_MERGE_ENDPOINT.fullmatch(args[3]) is not None
    return args[:3] == ["api", "graphql", "-f"] and len(args) == 4 \
        and AUTO_MERGE_MUTATION.fullmatch(args[3]) is not None


def auto_merge_only(command: str) -> bool:
    """With gate.auto_merge on: True when the whole command, as typed, is one plain gh call (plain_words)
    that only enables or disables auto-merge: `gh pr merge` passing gh_auto_merge, or one of the exact
    `gh api` forms in gh_api_auto_merge. It is judged on the words the shell passes to gh, so what is
    checked is what runs, and no word may hold a placeholder gh fills when it runs. A variable before gh,
    such as GH_HOST or GH_REPO, already makes the command not plain. False leaves the command to the usual
    checks, which grant nothing."""
    words = plain_words(command)
    if not words or words[0] != "gh" or any(GH_PLACEHOLDER.search(w) for w in words):
        return False
    return gh_auto_merge(words[1:]) or gh_api_auto_merge(words[1:])


def check_landing(command: str, cwd: Path, depth: int = 0, auto: bool = False) -> None:
    """Raise Blocked for a shell command that merges a pull request or pushes to the default branch.
    auto (gate.auto_merge): a whole command typed as one plain gh call that only enables or disables
    auto-merge passes (auto_merge_only); nothing inside bash -c, eval, an alias or a substitution does."""
    if auto and depth == 0 and auto_merge_only(command):
        return
    if depth < 3:
        for inner in substitutions(normalize(command)):
            check_landing(inner, cwd, depth + 1, auto)
    for cmd in simple_commands(tokenize(command)):
        args = strip_prefixes([a for a in cmd if a not in REDIRECTS])
        if not args:
            continue
        verb = os.path.basename(args[0].lstrip("`"))
        if verb in ("cd", "pushd"):
            operands = [a for a in args[1:] if not a.startswith("-")]
            dest = os.path.expanduser(operands[0]) if operands else str(Path.home())
            cwd = Path(dest) if os.path.isabs(dest) else cwd / dest
        elif verb == "gh":
            rest = without_repo_flag(args[1:])
            words = [a for a in rest if not a.startswith("-")]
            if words[:2] == ["pr", "merge"]:
                raise merge_blocked("gh pr merge", auto)
            if words[:1] == ["api"]:
                check_http("gh", rest[rest.index("api") + 1:], cwd, auto)
            if words[:2] == ["alias", "set"] and depth < 3:
                tail = rest[rest.index("set") + 1:]
                words = [a for a in tail if not a.startswith("-")]
                if len(words) >= 2:
                    # An alias takes more arguments when it runs, so its body never counts as only an
                    # auto-merge, even when gate.auto_merge is on.
                    shell = words[1].startswith("!") or {"-s", "--shell"} & set(tail)
                    check_landing(words[1].lstrip("!") if shell else f"gh {words[1]}", cwd, depth + 1)
        elif verb in ("curl", "wget"):
            check_http(verb, args[1:], cwd, auto)
        elif verb == "git":
            k, git_cwd = 1, cwd
            while k < len(args) and args[k].startswith("-"):
                if args[k] == "-C" and k + 1 < len(args):
                    dest = os.path.expanduser(args[k + 1])
                    git_cwd = Path(dest) if os.path.isabs(dest) else git_cwd / dest
                k += 2 if args[k] in GIT_OPTS_WITH_ARG else 1
            if k < len(args) and args[k] == "push":
                check_git_push(args[k + 1:], git_cwd)
        elif verb == "eval" and depth < 3:
            check_landing(" ".join(args[1:]), cwd, depth + 1, auto)
        elif verb in SHELLS and depth < 3:
            k = next((i for i, a in enumerate(args[1:], 1)
                      if a.startswith("-") and not a.startswith("--") and "c" in a[1:]), None)
            if k is not None and k + 1 < len(args):
                check_landing(args[k + 1], cwd, depth + 1, auto)


def check_mcp(tool: str, tool_input: dict, root: Path, auto: bool = False) -> None:
    """MCP tools that merge, or write files to the default branch (GitHub's push_files and the like).
    auto (gate.auto_merge): auto-merge tools that do not also merge directly pass."""
    name = tool.rsplit("__", 1)[-1]
    if MCP_MERGE.search(name) and not (auto and not MCP_DIRECT_MERGE.search(name)):
        raise merge_blocked(tool, auto)
    branch = tool_input.get("branch")
    if name in MCP_FILE_WRITES and isinstance(branch, str):
        hit = hits_default(branch, default_branches(root))
        if hit:
            raise push_blocked(tool, hit)


# ---------------------------------------------------------------- main

def decide(inp: dict, root: Path) -> None:
    tool = inp.get("tool_name", "")
    tool_input = inp.get("tool_input") or {}
    if not isinstance(tool_input, dict):
        raise Blocked("tool_input is not an object")
    cwd = Path(inp.get("cwd") or root)
    policy = Policy(root, abf.load_settings(root))
    auto = policy.settings["gate"].get("auto_merge") is True
    if tool in FILE_TOOLS:
        raw = tool_input.get("file_path") or tool_input.get("notebook_path") or tool_input.get("path")
        if not isinstance(raw, str) or not raw:
            raise Blocked(f"{tool} call without a file path")
        kind = "create" if tool == "Write" else "write"
        policy.check(raw, kind, cwd, tool)
    elif tool in PATCH_TOOLS:
        patch = tool_input.get("command") or tool_input.get("patch") or tool_input.get("input") or ""
        for raw, kind in patch_targets(patch):
            policy.check(raw, kind, cwd, tool)
    elif tool in SHELL_TOOLS:
        command = tool_input.get("command") or ""
        if isinstance(command, list) and all(isinstance(c, str) for c in command):
            command = shlex.join(command)
        if not isinstance(command, str):
            raise Blocked("Bash call without a command string")
        check_landing(command, cwd, auto=auto)
        for raw, kind, base in shell_targets(command, cwd):
            policy.check(raw, kind, base, tool)
        if "apply_patch" in command or "*** Begin Patch" in command:
            # Codex can run apply_patch through the shell with the patch in a here-document.
            for raw, kind in patch_targets(command):
                policy.check(raw, kind, cwd, tool)
    elif tool.startswith("mcp__"):
        check_mcp(tool, tool_input, root, auto)


def main() -> int:
    try:
        inp = json.loads(sys.stdin.read())
        if not isinstance(inp, dict):
            raise ValueError("hook input is not a JSON object")
        decide(inp, abf.project_root(inp.get("cwd")))
    except Blocked as exc:
        print(f"ai_builder_flow blocked this: {exc}", file=sys.stderr)
        return EXIT_BLOCK
    except Exception as exc:  # fail closed: a broken guard must not wave edits through
        print(f"ai_builder_flow pre-tool hook error, blocking to be safe: {type(exc).__name__}: {exc}",
              file=sys.stderr)
        return EXIT_BLOCK
    return 0


if __name__ == "__main__":
    sys.exit(main())
