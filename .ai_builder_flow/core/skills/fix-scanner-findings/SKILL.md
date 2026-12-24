---
name: fix-scanner-findings
description: Run the project's security scanners, fix what they report from the raw output, and re-scan, with each fix round counted against the round cap.
---

# fix-scanner-findings

Scanners decide; you fix. Feed their raw output to yourself, not a summary.

## Steps

1. **Scan.** Run the scanner commands from the project's CI gate (for example Opengrep with the repo's own rules, Gitleaks, OSV-Scanner). Save the raw output.
2. **Count the round** before fixing:
   `python3 .ai_builder_flow/core/scripts/rounds.py bump --scope scanner --detail "<tool>: <rule ids>"`
   Exit code 3 means the cap is reached: use `stop-and-escalate`.
3. **Fix** each reported issue in the code. Keep each fix minimal. Never:
   - add a suppression comment, ignore file or baseline entry to silence a finding;
   - delete input validation or error handling;
   - replace a secret with a placeholder or hard-coded fallback; load it from the environment or a secret store instead.
4. **Re-scan** with the same commands and compare against step 1.
5. Repeat from step 2 only while findings remain. When the scan is clean, run the "done when" checks.

If a finding is a false positive, do not suppress it yourself. Record it in the handoff note or ask the human; suppressions are the human's decision.
