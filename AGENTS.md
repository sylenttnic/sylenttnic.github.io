# Agent Rules

- If any changes occur that impact the sitemap or AI crawling mappers, like new pages or removed pages, the appropriate files (`sitemap.xml`, `llms.txt`, `llms-full.txt`, etc.) must be modified to match the current site layout.
- The main site sells fractional CIO work (see `WEBSITE-BRIEF.md`). After any copy change, run `npm run build` then `npm run check:copy`; it scans the built `out/` folder and fails on retired integration-era terms, banned words, and "web design" anywhere but the footer. The deploy runs the same check. Do not widen its allowlist without Nic's approval.
- Never use an em dash (—) in anything the site serves: page copy, meta tags, JSON-LD, llms files, sitemap comments, and the `/webdesign/` demo sites including their code comments. Use a comma, a colon, a period or parentheses instead. `npm run check:copy` fails on any em dash anywhere in `out/`.
- Prices, hours and plan inclusions live in `lib/offer.ts`. Keep pricing as plain as a drive-through menu (see `WEBSITE-BRIEF.md`); if a change would make a visitor need to ask what a plan includes, don't make it.

<!-- ai_builder_flow:begin (synced from ai_builder_flow; edit it there, not here) -->
## ai_builder_flow rules

This repo follows ai_builder_flow and reads the current release straight from it: no copy is kept here. The `ai-builder-flow` Claude plugin brings the rules, skills, hooks and gate into each session.

- The rules are in your context when the session starts in or above this repo. If you do not see them, run `python3 .ai_builder_flow/core/scripts/show.py rules` and follow what it prints.
- If that command says the plugin is not loaded, stop before you change anything. Tell the human that the `ai-builder-flow` plugin is missing from this session. Do not copy the rules or scripts from elsewhere.
- The scripts under `.ai_builder_flow/core/` are launchers for the released ones. Run them at those paths. Never edit them or this section.
- This project's own settings are in `.ai_builder_flow/settings.json`.
<!-- ai_builder_flow:end -->
