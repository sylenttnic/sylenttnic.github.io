#!/usr/bin/env python3
"""Fix-round counter for ai_builder_flow. Python 3.10+, standard library only.

  rounds.py status                         show counters, cap, tier, ceiling, total, escalation route
  rounds.py bump --scope S [--detail TEXT] count one fix round; exit 3 means escalate
  rounds.py check                          exit 1 if any scope is escalated or over the cap (for CI)
  rounds.py reset --scope S --reason TEXT  human only: clear a counter after answering a handoff

Scopes: "checks" (counted by the Stop hook), "review" (counted by validate_findings.py
--record), "scanner" (counted by the fix-scanner-findings skill), or any other name.
The counters live in .ai_builder_flow/state.json on the default branch, and in the branch's own
.ai_builder_flow/rounds/<branch>.json on any other branch; status prints which (state_file). On a
branch, an escalation ends with the branch's pull request, so nobody needs to reset it.
Cap and ceiling come from settings ("rounds"), never from here. With rounds.tiers set, the cap is the
tier of the files the change touches since it left the default branch; rounds.total_cap bounds the
rounds of all scopes together. At the cap, the escalation follows settings "escalation".
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(Path(__file__).absolute().parent))
import abf_common as abf  # noqa: E402

EXIT_ESCALATE = 3


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status")
    b = sub.add_parser("bump")
    b.add_argument("--scope", required=True)
    b.add_argument("--detail", default="")
    sub.add_parser("check")
    r = sub.add_parser("reset")
    g = r.add_mutually_exclusive_group(required=True)
    g.add_argument("--scope")
    g.add_argument("--all", action="store_true")
    r.add_argument("--reason", required=True)
    args = ap.parse_args(argv)

    try:
        root = abf.project_root()
        settings = abf.load_settings(root)
        state = abf.State(root)
    except abf.AbfError as exc:
        print(f"rounds: {exc}", file=sys.stderr)
        return 2
    limits = abf.limits_here(root, settings)
    cap, tier, _ = limits
    ceiling, total_cap = settings["rounds"]["ceiling"], settings["rounds"].get("total_cap", 0)

    if args.cmd == "status":
        print(json.dumps({"cap": cap, "tier": tier, "ceiling": ceiling, "total_cap": total_cap,
                          "total": state.data.get("total"), "scopes": state.data["scopes"],
                          "last_green_commit": state.data.get("last_green_commit"),
                          "state_file": state.path.relative_to(root).as_posix(),
                          "escalation": settings["escalation"], "route": abf.route_text(settings)},
                         indent=2, sort_keys=True))
        return 0

    if args.cmd == "check":
        bad = [f"{name}: {sc.get('status')} with {sc.get('count', 0)} round(s), cap {cap}"
               for name, sc in sorted(state.data["scopes"].items())
               if sc.get("status") == "escalated" or sc.get("count", 0) > cap]
        for line in bad:
            print(f"rounds: {line}")
        if bad:
            print(f"rounds: a round cap was reached; the human answers the handoff note. {abf.resume_hint(root)}",
                  file=sys.stderr)
            return 1
        print("rounds: OK")
        return 0

    if args.cmd == "bump":
        outcome, count, handoff = abf.bump(root, settings, state, args.scope, args.detail, limits=limits)
        state.save()
        if outcome == "continue":
            print(f"rounds: {args.scope} fix round {count} of {cap}. Fix only what is failing, then re-check.")
            return 0
        where = f" Handoff note: {handoff.relative_to(root).as_posix()}." if handoff else ""
        print(f"ESCALATE: {args.scope} reached its round cap. Stop fixing. "
              f"Use the stop-and-escalate skill now.{where} {abf.route_text(settings)}")
        return EXIT_ESCALATE

    # reset
    scopes = list(state.data["scopes"]) if args.all else [args.scope]
    for name in scopes:
        abf.reset(state, name, args.reason)
    state.save()
    print(f"rounds: reset {', '.join(scopes) or 'nothing'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
