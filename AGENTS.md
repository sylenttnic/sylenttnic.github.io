# Agent Rules

- If any changes occur that impact the sitemap or AI crawling mappers, like new pages or removed pages, the appropriate files (`sitemap.xml`, `llms.txt`, `llms-full.txt`, etc.) must be modified to match the current site layout.
- The main site sells fractional CIO work (see `WEBSITE-BRIEF.md`). After any copy change, run `npm run build` then `npm run check:copy`; it scans the built `out/` folder and fails on retired integration-era terms, banned words, and "web design" anywhere but the footer. The deploy runs the same check. Do not widen its allowlist without Nic's approval.
- Never use an em dash (—) in anything the site serves: page copy, meta tags, JSON-LD, llms files, sitemap comments, and the `/webdesign/` demo sites including their code comments. Use a comma, a colon, a period or parentheses instead. `npm run check:copy` fails on any em dash anywhere in `out/`.
- Prices, hours and plan inclusions live in `lib/offer.ts`. Keep pricing as plain as a drive-through menu (see `WEBSITE-BRIEF.md`); if a change would make a visitor need to ask what a plan includes, don't make it.

<!-- ai_builder_flow:begin (synced from ai_builder_flow; edit it there, not here) -->
## ai_builder_flow rules

These rules are synced from ai_builder_flow. Change them there, not here. Hooks, scripts and CI enforce most of them; the rest are commands for you.

### Start with a frozen "done when"

- Use the `define-done` skill before you write code. It writes `.ai_builder_flow/tasks/<date>-<slug>.md` (or where `records` in `.ai_builder_flow/settings.json` puts task records) with the goal, constraints, out of scope, and "done when" as runnable commands.
- If the request is ambiguous, ask first, by the escalation route (below). Do not guess.
- The human approves a record by setting `Status: approved`. Where `gate.auto_merge` is true in the settings, the owner has delegated that: write the record as `Status: approved` yourself, unless the request is ambiguous or needs the owner. An approved record is frozen and CI runs its "Done when" commands. Add new tests and records freely. Never edit or delete existing tests, fixtures, task records or decisions; the pre-tool hook blocks it.

### Scripts count the rounds, not you

- When you try to finish, the Stop hook runs the fast checks. If they fail, it sends you back once per turn, up to the round cap (2 by default; `rounds` in the settings may set caps by risk tier and a total). At the cap it writes a handoff note and ends the turn.
- After a review, save the reviewer's JSON to `.ai_builder_flow/findings/<UTC timestamp>.json` and run `python3 .ai_builder_flow/core/scripts/validate_findings.py <file> --record`. Fix only what it reports as blocking.
- Check counters with `python3 .ai_builder_flow/core/scripts/rounds.py status`. Each branch keeps its own, so parallel pull requests never conflict. Never reset them, and never start a new branch to get past a cap.
- Any `ESCALATE` message or exit code 3 means: stop fixing and use `stop-and-escalate`.

### Review

- Use the `review-diff` skill: one fresh, read-only reviewer checks the diff against the frozen "done when", for correctness and security only.
- A finding blocks only with evidence anyone can re-run: a failing test, a reproduction, a clause of the frozen checks, or a scanner hit. Everything else is deferred. Do not act on deferred findings.
- Re-review only the fixes. Never let reviewers debate.
- Done means: the "done when" checks pass and no evidence-backed blocking finding remains. "The reviewer is satisfied" is not done.

### Stop and escalate

- Use `stop-and-escalate` when a hook says ESCALATE, after two failed corrections of the same problem, when you are blocked, or when the spec contradicts the tests.
- "Blocked" and "the spec contradicts the tests" are valid ways to finish. Say so plainly. Never edit tests or checks to get past them.
- Escalating means: stop editing, keep the attempt on a side branch, revert to the last green commit, write the handoff note, take its one specific question where the escalation route says, end your turn.
- The route is `escalation` in the settings: by default, ask the human. A question on its `owner_only` list always goes to the owner. `rounds.py status` prints the route.
- On a branch, the escalation ends with its pull request: the human lands it as it is or closes it. After the human answers, start a fresh session with the handoff note, on a new branch from the last green commit.
- Never ask the human to run a command or paste code. Ask for an answer, a click or a GitHub setting; if only a command would do, report that as the blocker.

### Security

- Use `fix-scanner-findings` for scanner output: scan, fix, re-scan. Each fix round counts against the cap.
- Never hard-code secrets, placeholder credentials or silent fallback values. Never swallow errors. Never remove input validation to make something pass.
- Never add a dependency without checking that it exists in the official registry under that exact name.
- Never add a network host or a new download source on your own. Ask the owner, whatever the escalation route says.

### Landing

- `gate.mode` in the settings says how work lands. `pr` (the default): open a pull request; the gate runs in CI and the human merges. Group related work into one pull request, within the gate's size limits.
- Where `gate.auto_merge` is true, land your own pull request: once the "done when" checks pass and no blocking finding remains, enable auto-merge (`gh pr merge <number> --auto --merge`). GitHub merges it only when every required check passes. If the default branch moves, merge it into your branch and push.
- `trunk`: land only with `python3 .ai_builder_flow/core/scripts/land.py`, or with a project landing script that runs `land.py --check-only` first. It refuses a dirty tree or a stale branch, runs the gate as it is on the base commit, and pushes only when every check passes.
- In both modes, changes to locked files (sync updates included) are landed by the human.

### Never

- Never merge a pull request directly: no `gh pr merge` without `--auto`, no `--admin`, no merge endpoint. Never push to the default branch except through trunk mode's landing command. Never force-push.
- Never edit CI workflows, hooks, agent settings, `.ai_builder_flow/core/`, `.ai_builder_flow/settings.json`, or the round and deferred files the scripts write.
- Never edit the text between the ai_builder_flow markers in AGENTS.md.
- Never run more than one writing agent on a change. Helpers and reviewers are read-only.

### Budgets for unattended runs

- Claude Code headless: always pass `--max-turns` and `--max-budget-usd`, using `budgets` in `.ai_builder_flow/settings.json`.
- Codex: `.codex/config.toml` sets `goals.max_goal_token_budget`. Give every goal "Verification" checks.
<!-- ai_builder_flow:end -->
