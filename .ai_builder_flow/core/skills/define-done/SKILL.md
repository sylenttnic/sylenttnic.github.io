---
name: define-done
description: Before writing code, turn the request into a frozen task record whose "done when" lines are runnable acceptance checks. Ask clarifying questions first if the request is ambiguous.
---

# define-done

Use this at the start of every task, before any code change.

## 1. Check the request is clear

The request is ambiguous if any of these is true:

- the goal could mean two different outcomes;
- you cannot name a command that would show it is done;
- constraints conflict, or a needed fact (API, data shape, environment) is missing.

If it is ambiguous, ask at most three short questions by the escalation route (`rounds.py status` prints it; by default, the human) and stop. Do not guess and do not start coding.

## 2. Write the task record

Copy `.ai_builder_flow/core/templates/task.md` to `.ai_builder_flow/tasks/<YYYYMMDD>-<slug>.md` and fill it in. If the project keeps its own task records (`records` in `.ai_builder_flow/settings.json`), write the record there in the project's format instead, with the same parts; the gate runs the commands of the approved records it finds there:

- **Goal**: one or two sentences.
- **Constraints** and **Out of scope**: short bullets. Anything out of scope is deferred in review.
- **Done when**: each line is a command that exits 0 when that part is done, for example a test file, a test id, or a script. Prefer existing test commands.
- **Decisions to respect**: read the decisions folder (`records.decisions`; by default `.ai_builder_flow/decisions/`) and list the ones that apply.

For a one-line fix or a docs change, one "done when" line is enough. Keep the record short.

## 3. Write new acceptance tests now

If a "done when" line needs a test that does not exist, write it now, as a new file. Run it and confirm it fails for the right reason.

## 4. Freeze

Show the record and any new tests to the human and wait for approval. Where `gate.auto_merge` is true in `.ai_builder_flow/settings.json`, the owner has delegated approval: once the new tests fail for the right reason, write the record as `Status: approved` and go on, unless the request is ambiguous or touches an `escalation.owner_only` item. Create the record only when it is right: once it exists you cannot edit it. After approval:

- do not edit the record or those tests; the pre-tool hook blocks changes to existing tests, fixtures and records;
- if a check turns out to be wrong, or contradicts the spec, use `stop-and-escalate`. Do not work around it.

## 5. Record decisions

When the human settles a question, write it from `.ai_builder_flow/core/templates/decision.md` to `<records.decisions>/<YYYYMMDD>-<slug>.md` (by default `.ai_builder_flow/decisions/`). A settled point reopens only with new evidence.
