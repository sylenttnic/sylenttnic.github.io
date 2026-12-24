---
name: stop-and-escalate
description: Stop work, keep the failed attempt, revert to the last green commit, write a handoff note and take one specific question where the project's escalation route says (by default, the human). Use it at a round cap, after two failed corrections, when blocked, or when the spec contradicts the tests.
---

# stop-and-escalate

This is a legitimate way to finish. Use it when any of these is true:

- a hook or script printed `ESCALATE`, or exited with code 3;
- you tried to correct the same problem twice and it still fails;
- you are blocked: missing access, missing information, or a broken environment;
- the spec contradicts the tests or the "done when" checks.

Never edit tests, checks, CI or hooks to get past any of these.

## Steps

1. **Stop editing code.**
2. **Find the last green commit**: `python3 .ai_builder_flow/core/scripts/rounds.py status` prints `last_green_commit`.
3. **Keep the attempt** on a side branch, then return:
   `git switch -c abf/attempt-<UTC timestamp> && git add -A && git commit -m "abf: failed attempt" && git switch -`
4. **Revert to green** without rewriting history: if `HEAD` is past the green commit, run
   `git revert --no-edit <last_green_commit>..HEAD`.
   If no green commit is recorded, skip this step and say so in the note.
5. **Write the handoff note** from `.ai_builder_flow/core/templates/handoff.md` into the handoffs folder (`records.handoffs` in the settings; by default `.ai_builder_flow/handoffs/`), named `<UTC timestamp>.md`. If a hook already wrote one, add a new note with what it lacks. Quote evidence exactly.
6. **Ask the one question** from the note, with two or three concrete options, where the escalation route says, and end your turn. `rounds.py status` prints the route (`escalation` in the settings). By default it is the human. A question on the route's `owner_only` list always goes to the owner.

## After the question is answered

On a branch, the escalation ends with its pull request: the human lands it as it is (with the bypass) or closes it, and nobody resets a counter. Start a fresh session (Claude Code: /clear; Codex: a new thread) with the handoff note as the prompt, on a new branch from the last green commit; bring over from the side branch only the work the answer keeps. On the default branch (trunk mode), the human resets the escalated counter with `rounds.py` first. Do not continue in the old context: earlier mistakes in context cause more mistakes.
