# Handoff: <short title>

Written: <UTC time>
Task: <task id>
Why stopped: <round cap reached | two failed corrections | blocked | spec contradicts the tests>

## What was tried

- <Attempt 1: what changed and what happened.>
- <Attempt 2: what changed and what happened.>

## Last green commit

`<sha>` (from `rounds.py status`). The failed attempt is kept on branch `<abf/attempt-...>`.

## Evidence

<The failing command and its output, or the contradiction between spec and tests, quoted exactly.>

## Question for the human

<One specific question whose answer unblocks the work. Offer two or three concrete options.>

## To resume

1. The human answers the question above, in the session or on the pull request. No command is needed.
2. On a branch, the escalation ends with its pull request: the human lands it as it is (with the bypass) or
   closes it. On the default branch (trunk mode), the human resets an escalated counter with
   `python3 .ai_builder_flow/core/scripts/rounds.py` first.
3. Start a fresh session (Claude Code: /clear; Codex: a new thread) with this note as the prompt, on a new
   branch from the last green commit.
