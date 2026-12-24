#!/usr/bin/env python3
"""Stop hook for Claude Code and Codex: run the fast checks, count rounds, escalate at the cap.

Both tools send JSON on stdin with stop_hook_active and accept the same JSON on stdout:
  {}                                       let the agent stop
  {"decision": "block", "reason": "..."}   send the agent back for one fix round
  {"continue": false, "stopReason": ...}   end the turn; nothing may continue it
Codex needs JSON on stdout whenever the hook exits 0, so this hook always prints JSON.

Rules, so the hook can never become the loop:
  - stop_hook_active set: never block. Report the check result to the human only.
  - Checks pass: let the agent stop, clear the "checks" counter, remember HEAD as green. When the newest
    event is already that green and only round records changed since, write nothing, so committing the
    record does not make the next Stop write again (abf_common.green_already_recorded).
  - Checks fail and rounds remain: block once, with the failing output.
  - Checks fail at the cap: write a handoff note, mark the scope escalated, end the turn.
  - Escalated: never block again. On a branch the escalation ends with the branch; on the default
    branch, only a human reset clears it.
The counters live in the branch's own round file, or on the default branch in state.json (abf_common).
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(Path(__file__).absolute().parent.parent / "scripts"))
import abf_common as abf  # noqa: E402

SCOPE = "checks"


def run_fast_checks(root: Path, settings: dict) -> tuple[list[str], str]:
    """Return (names of failing checks, combined failure output)."""
    timeout = settings.get("fast_check_timeout_seconds", 300)
    failing, outputs = [], []
    for i, check in enumerate(settings.get("fast_checks", [])):
        name = check.get("name") or f"check {i + 1}"
        try:
            proc = subprocess.run(check["run"], shell=True, cwd=root, capture_output=True, text=True,
                                  errors="replace", timeout=timeout, stdin=subprocess.DEVNULL)
            ok, text = proc.returncode == 0, f"exit code {proc.returncode}\n{proc.stdout}{proc.stderr}"
        except subprocess.TimeoutExpired:
            ok, text = False, f"timed out after {timeout} s"
        if not ok:
            failing.append(name)
            outputs.append(f"--- {name}: {check['run']}\n{text}")
    return failing, "\n".join(outputs)


def decide(inp: dict, root: Path) -> dict:
    settings = abf.load_settings(root)
    if not settings.get("fast_checks"):
        return {}
    failing, output = run_fast_checks(root, settings)
    state = abf.State(root)
    limits = abf.limits_here(root, settings)
    cap = limits[0]
    route = abf.route_text(settings)
    handoffs = settings["records"]["handoffs"]
    if not failing:
        if not abf.green_already_recorded(root, settings, state, SCOPE):
            abf.mark_green(root, state, SCOPE, "fast checks pass")
            state.save()
        return {}
    names = ", ".join(failing)
    tail = abf.clean_text(output, settings.get("failure_output_chars", 3000))
    sc = state.scope(SCOPE)

    if inp.get("stop_hook_active"):
        return {"systemMessage": f"ai_builder_flow: fast checks still fail ({names}) after the hook's fix round "
                                 f"({sc['count']} of {cap} used). The agent's 'done' is not verified."}
    if sc["status"] == "escalated":
        msg = (f"ai_builder_flow ESCALATED: fast checks fail ({names}) and the round cap was already reached. "
               f"Read the newest note in {handoffs}/. No more fix rounds until the human answers it. "
               f"{abf.resume_hint(root)} {route}")
        return {"continue": False, "stopReason": msg, "systemMessage": msg}

    outcome, count, handoff = abf.bump(root, settings, state, SCOPE, f"failing: {names}", output, limits)
    state.save()
    if outcome == "continue":
        return {"decision": "block", "reason": (
            f"ai_builder_flow: fast checks failed ({names}). This is fix round {count} of {cap}. "
            "Fix the cause in the code. Do not edit tests, checks, CI, hooks or settings. "
            "If the checks contradict the spec, or you cannot fix this, use the stop-and-escalate skill "
            f"instead.\n\n{tail}")}
    where = handoff.relative_to(root).as_posix() if handoff else f"{handoffs}/"
    msg = (f"ai_builder_flow ESCALATE: fast checks still fail ({names}) at the round cap. "
           f"The agent must stop. Handoff note: {where}. {route} {abf.resume_hint(root)}")
    return {"continue": False, "stopReason": msg, "systemMessage": msg}


def main() -> int:
    try:
        inp = json.loads(sys.stdin.read() or "{}")
        if not isinstance(inp, dict):
            raise ValueError("hook input is not a JSON object")
        result = decide(inp, abf.project_root(inp.get("cwd")))
    except (abf.AbfError, ValueError, OSError) as exc:
        # Never block on our own failure: a blocking Stop hook that keeps failing is a loop.
        result = {"systemMessage": f"ai_builder_flow Stop hook error, checks not run: {exc}"}
    abf.emit(result)
    return 0


if __name__ == "__main__":
    sys.exit(main())
