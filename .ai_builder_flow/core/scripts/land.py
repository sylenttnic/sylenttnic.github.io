#!/usr/bin/env python3
"""Land the current commit on the trunk, for projects in trunk mode (settings gate.mode "trunk").

  land.py [--remote origin] [--branch NAME] [--tools DIR] [--check-only]

Steps, each of which stops the landing when it fails:
  1. The working tree is clean: everything to land is committed.
  2. Fetch the branch, and HEAD contains it: the remote's work is not overwritten. A landing never
     forces, rebases or merges; rebase onto the branch yourself, then land again.
  3. The gate runs as it is on that branch's tip (the base), outside the checkout and with
     `python3 -I`, so the change cannot weaken the checks it is judged by. Every check runs, the
     project's tests last (gate.py all).
  4. Push HEAD to the branch, without force.
  5. The remote branch now equals HEAD.

--check-only stops after step 3, for a project's own landing script to call before it pushes.
The branch is origin's default branch unless --branch names one. The tools directory is
ABF_TOOLS_DIR, else ~/.cache/ai_builder_flow/tools; missing scanners are downloaded there first.

Exit codes: 0 landed (or, with --check-only, the gate passed); 1 refused (dirty tree, behind the
remote, gate failed, push rejected, remote differs); 2 setup error.
Python 3.10+, standard library only.
"""

from __future__ import annotations

import argparse
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(Path(__file__).absolute().parent))
import abf_common as abf  # noqa: E402

REFUSED, SETUP = 1, 2


class Refused(Exception):
    pass


def git(root: Path, *args: str, check: bool = True) -> subprocess.CompletedProcess:
    proc = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True,
                          stdin=subprocess.DEVNULL)
    if check and proc.returncode != 0:
        raise abf.AbfError(f"git {' '.join(args)} failed: {proc.stderr.strip()[-500:]}")
    return proc


def remote_default(root: Path, remote: str) -> str:
    out = git(root, "symbolic-ref", "-q", "--short", f"refs/remotes/{remote}/HEAD", check=False).stdout.strip()
    if out:
        return out.split("/", 1)[1]
    for line in git(root, "ls-remote", "--symref", remote, "HEAD", check=False).stdout.splitlines():
        if line.startswith("ref: refs/heads/"):
            return line.split("refs/heads/", 1)[1].split()[0]
    raise abf.AbfError(f"cannot tell {remote}'s default branch; name it with --branch")


def fetch(root: Path, remote: str, branch: str) -> str:
    for attempt in range(4):
        proc = git(root, "fetch", "--quiet", remote, branch, check=False)
        if proc.returncode == 0:
            return git(root, "rev-parse", "FETCH_HEAD").stdout.strip()
        if "couldn't find remote ref" in proc.stderr:
            raise abf.AbfError(f"{remote} has no branch {branch}")
        time.sleep(2 ** (attempt + 1))
    raise abf.AbfError(f"cannot fetch {remote} {branch}: {proc.stderr.strip()[-300:]}")


def run_gate(root: Path, base: str, tools: Path) -> int:
    """The gate as it is on the base commit; this change's own copy only when the base has none."""
    with tempfile.TemporaryDirectory(prefix="abf-land-") as tmp:
        core = abf.core_at(root, base, Path(tmp))
        if core is None:
            print(f"land: the base {base[:12]} has no gate, so this change's own copy runs. "
                  "A human must review this landing.")
            core = abf.CORE_DIR
        else:
            print(f"land: running the gate from the base {base[:12]}")
        cmd = [sys.executable, "-I", str(core / "gate" / "gate.py"), "all", "--project-dir", str(root),
               "--base", base, "--tools", str(tools)]
        env = {k: v for k, v in os.environ.items() if k not in ("GITHUB_ACTIONS", "GITHUB_STEP_SUMMARY")}
        return subprocess.run(cmd, stdin=subprocess.DEVNULL, env=env).returncode


def land(root: Path, remote: str, branch: str | None, tools: Path, check_only: bool) -> None:
    if git(root, "status", "--porcelain", "--untracked-files=all").stdout.strip():
        raise Refused("the working tree has uncommitted changes; commit them (or remove them), then land again")
    branch = branch or remote_default(root, remote)
    tip = fetch(root, remote, branch)
    head = git(root, "rev-parse", "HEAD").stdout.strip()
    if head == tip:
        print(f"land: HEAD is already {remote}/{branch} ({head[:12]}); nothing to land")
        return
    if git(root, "merge-base", "--is-ancestor", tip, "HEAD", check=False).returncode != 0:
        raise Refused(f"HEAD does not contain {remote}/{branch} ({tip[:12]}): someone landed first. Rebase onto "
                      f"it, re-run the checks, then land again. Never force-push")
    code = run_gate(root, tip, tools)
    if code == SETUP:
        raise abf.AbfError("the gate could not run (setup error above); nothing was pushed")
    if code != 0:
        raise Refused("the gate failed (output above); nothing was pushed. Fix the cause and land again")
    if git(root, "rev-parse", "HEAD").stdout.strip() != head:
        raise Refused(f"HEAD moved while the gate ran (the gate checked {head[:12]}); nothing was pushed. "
                      "Land again when nothing else commits")
    if git(root, "status", "--porcelain", "--untracked-files=no").stdout.strip():
        raise Refused("tracked files changed while the gate ran, so it did not test the commit; nothing was "
                      "pushed. Restore them (git status), then land again")
    if check_only:
        print("land: the gate passed (--check-only: nothing pushed)")
        return
    push = git(root, "push", "--porcelain", remote, f"{head}:refs/heads/{branch}", check=False)  # what was gated
    if push.returncode != 0:
        raise Refused(f"the push was rejected ({push.stderr.strip()[-300:]}). Fetch, rebase, land again")
    now = git(root, "ls-remote", remote, f"refs/heads/{branch}").stdout.split()
    if not now or now[0] != head:
        raise Refused(f"after the push {remote}/{branch} is {now[0][:12] if now else 'missing'}, not HEAD "
                      f"{head[:12]}; check the remote by hand")
    print(f"land: landed {head[:12]} on {remote}/{branch}, and the remote now equals HEAD")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--remote", default="origin")
    ap.add_argument("--branch")
    ap.add_argument("--tools", type=Path, default=Path(os.environ.get(
        "ABF_TOOLS_DIR", Path.home() / ".cache" / "ai_builder_flow" / "tools")))
    ap.add_argument("--check-only", action="store_true")
    args = ap.parse_args(argv)
    try:
        root = abf.project_root()
        land(root, args.remote, args.branch, args.tools.absolute(), args.check_only)
    except Refused as exc:
        print(f"land: refused: {exc}", file=sys.stderr)
        return REFUSED
    except abf.AbfError as exc:
        print(f"land: setup error: {exc}", file=sys.stderr)
        return SETUP
    return 0


if __name__ == "__main__":
    sys.exit(main())
