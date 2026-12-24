# Task: <short title>

Task id: <YYYYMMDD>-<slug>
Status: draft
<!-- draft | approved | done. The human sets it, or the agent where gate.auto_merge delegates approval
(AGENTS.md). Once approved the record is frozen: add a new
record instead of editing this one. CI runs the "Done when" commands of approved records. -->

## Goal

<One or two sentences: the outcome the human asked for.>

## Constraints

- <Rules the solution must follow: APIs to keep, files not to touch, performance limits.>

## Out of scope

- <Things that are related but not part of this task. Reviewers defer anything here.>

## Done when

Each line is a command that exits 0 when that part is done. Reviewers and CI run them as written.

- `<command>`: <what passing proves>
- `<command>`: <what passing proves>

## Decisions to respect

- <Links to .ai_builder_flow/decisions/ entries that apply. Reopen one only with new evidence.>
