---
name: review-diff
description: Review the current diff once, in a fresh read-only context, against the frozen "done when" checks, for correctness and security only. Output structured findings; only evidence-backed findings block.
---

# review-diff

One reviewer per round. The reviewer starts fresh, cannot edit, and sees only the diff, the task record and the decisions.

## 1. Start a fresh, read-only reviewer

- **Claude Code**: launch a subagent that has no edit tools, or run headless:
  `claude -p --disallowedTools "Edit,Write,NotebookEdit" --max-turns 30 "<prompt>"`
- **Codex**: `codex exec --sandbox read-only --output-schema .ai_builder_flow/core/schemas/findings.schema.json "<prompt>"`

Give it this prompt, with the paths filled in:

> Review `git diff <base>...HEAD` against the "Done when" checks in `<task record>`. Read the decisions folder (`records.decisions` in `.ai_builder_flow/settings.json`; by default `.ai_builder_flow/decisions/`) first; settled points are not findings. Judge correctness and security only; style, naming and refactors are out of scope. Run the "done when" commands and any test you need. Output only JSON matching `.ai_builder_flow/core/schemas/findings.schema.json`. A finding may be `blocking` only with evidence anyone can re-run: a failing test (command and observed output), a reproduction (command and observed output), a quoted clause of the "done when" checks that the diff breaks (clause and observed), or a scanner hit (tool, rule, observed). Mark everything else `deferred`.

On a re-review, give it only the diff of the fixes since the last review, and ask it to check only that those fixes resolve the blocking findings.

## 2. Validate and count

Save the reviewer's JSON to `.ai_builder_flow/findings/<UTC timestamp>.json`, then run:

`python3 .ai_builder_flow/core/scripts/validate_findings.py .ai_builder_flow/findings/<file>.json --record`

- Exit 1: the findings break the rules. Send the errors back to the reviewer once; it must fix the evidence or mark findings deferred. Do not fix code for an invalid finding.
- Exit 0 with blocking findings: fix only those, then re-review only the fixes.
- Exit 0 with no blocking findings: the review is done. Do not start another round.
- Exit 3: the round cap is reached. Use `stop-and-escalate`.

Deferred findings are recorded in the deferred file (`records.deferred` in the settings; by default `.ai_builder_flow/deferred.md`, and on a branch other than the default the branch's own `.ai_builder_flow/deferred/<branch>.md`). Do not act on them in this task.

## Never

- Never let two reviewers debate. If you use several, merge their findings once.
- Never treat "the reviewer is satisfied" as done. Done is: the "done when" checks pass and no evidence-backed blocking finding remains.
