# Adoption report: sylenttnic.github.io

Project: sylenttnic/sylenttnic.github.io
Commit: a41dc906650a12837f754abd8cbff30525dee403
ai_builder_flow: 871683beb056b7258f4620fde4cb8d8a16af13db
Status: approved

## Decisions for the human

None of the project's rules contradicts a shared rule. The install itself needs one yes, for three effects:

- Website changes keep going live without the owner, but only through `land.py`, which pushes to `main` after every check passes.
- The deploy workflow and agent settings become locked: the owner lands changes to those.
- A landing over 1,200 lines or 40 files is refused.

## Summary

- Agents read one file, `AGENTS.md` (four rules), which points to `WEBSITE-BRIEF.md` and `lib/offer.ts`. All of it is kept, and nothing moves or is deleted.
- Today a push to `main` deploys with only the build and the copy check. The repo's 14 test scripts run nowhere automatically.
- 13 of the 14 pass today. `admin-portal-test` fails because its made-up sale has a fixed refund date, 19 December 2026, that has passed. It is left out of the gate until fixed.
- Four tests read files from `sylentt-smb-site-generation` beside this repo. They run when it is there, as it is for the work queue, and are reported as not run when it is not.
- Tried on a throwaway copy with a fake remote: the install worked; a good change passed every check and landed by itself in about 2.5 minutes; a page with an em dash and an edit to the deploy workflow were both refused.
- The dependency scan warns about known advisories already on main, including Next.js 14.1.0. Warnings do not block landing.

## Items

| Item | Bucket | Reason |
|---|---|---|
| `AGENTS.md` | keep | Four website rules (sitemap files, copy check, no em dash, offer prices) the shared rules do not cover. |
| `.github/workflows/deploy.yml` | keep | The live deploy; the layer locks it and does not change it. |
| `WEBSITE-BRIEF.md` | keep | The brief that AGENTS.md points to. |
| `lib/offer.ts` | keep | Prices and plan contents used by the site. |
| `.jules/bolt.md` | keep | One old journal note from another tool; harmless. |
| `docs/` | keep | Archived terms, a legal record. |
| `scripts/` | keep | The copy check and the tests the gate will run. |

## Sync settings

- test-command: a clean install, the build, the copy check, then the tests that pass today
- fast checks: none, as in sylentt-smb-site-generation
- frozen: existing tests only when a task record names them, as in sylentt-smb-site-generation
- size-exclude: the defaults plus the archived terms
- change size: 1,200 lines. Of the 53 landings on main since 20 November, the median was 20 lines, the 90th percentile 350, and 2 were over 1,200.

```json
{
  "fast_checks": [],
  "escalation": {
    "route": "Add one line to runs/triage/INBOX.md in sylentt-smb-site-generation (its form is at the top of that file), then end your turn. A question on the owner-only list goes to runs/work-queue/NIC-ACTIONS.md there as an N item instead.",
    "owner_only": [
      "anything on the Nic-only list in the project's approval protocol (sent to a real person, public or indexed, client handoff, infrastructure deletion, budget raise, what sites may claim)",
      "adding a network host or a new download source",
      "a change to a locked file"
    ]
  },
  "protected_paths": {
    "frozen": [
      ".ai_builder_flow/tasks/**",
      ".ai_builder_flow/decisions/**",
      ".ai_builder_flow/handoffs/**",
      ".ai_builder_flow/findings/**"
    ],
    "frozen_when_named": [
      "tests/**",
      "test/**",
      "spec/**",
      "**/__tests__/**",
      "**/fixtures/**",
      "**/testdata/**",
      "**/test_*.py",
      "**/*_test.py",
      "**/*_test.go",
      "**/*.test.*",
      "**/*.spec.*",
      "scripts/*-test.mjs"
    ]
  },
  "gate": {
    "mode": "trunk",
    "max_changed_lines": 1200,
    "size_exclude": [
      "**/package-lock.json",
      "**/npm-shrinkwrap.json",
      "**/yarn.lock",
      "**/pnpm-lock.yaml",
      "**/poetry.lock",
      "**/uv.lock",
      "**/Pipfile.lock",
      "**/Cargo.lock",
      "**/go.sum",
      "**/composer.lock",
      "**/Gemfile.lock",
      ".ai_builder_flow/core/**",
      "docs/terms-archive/**"
    ],
    "test_command": "set -e; npm ci --no-audit --no-fund; npm run build; npm run check:copy; t='account-chat account-undo portal-section-colors rep-name rep-numbers rep-portal rep-requests welcome-signin welcome-words'; if [ -d ../sylentt-smb-site-generation/scripts ]; then t=\"$t account-photo account-registrant account-start-paid rep-playbook\"; else echo 'NOT RUN: account-photo, account-registrant, account-start-paid, rep-playbook (no sylentt-smb-site-generation beside this repo)'; fi; echo $t | tr ' ' '\\n' | xargs -P 4 -I{} node scripts/{}-test.mjs"
  }
}
```

## Cleanup pull request

Only the report copy is added, as `.ai_builder_flow/adoption.md`; every row is `keep`.

## Proposals for ai_builder_flow

- Say in the shared rules that a cloud session with several repositories loads no hooks or permission rules, so there only the landing checks protect a project.
