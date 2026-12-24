#!/usr/bin/env python3
"""Validate review findings, then optionally count the fix round they start.

  validate_findings.py FILE            check only (FILE may be - for stdin)
  validate_findings.py FILE --record   also: append deferred findings to the
                                       deferred file (settings records.deferred,
                                       default .ai_builder_flow/deferred.md; on a
                                       branch other than the default, the branch's
                                       own file, .ai_builder_flow/deferred/<branch>.md)
                                       and count a review fix round if any finding blocks

Rules (core/schemas/findings.schema.json has the shape):
  - A finding is "blocking" only with re-runnable evidence:
      failing_test  needs command and observed
      reproduction  needs command and observed
      check_clause  needs clause (quoted from the frozen checks) and observed
      scanner_hit   needs tool, rule and observed
  - Blocking findings must be about correctness or security.
  - Everything else must be marked "deferred".

Exit codes: 0 valid; 1 invalid findings; 2 usage, file or settings error;
3 (with --record) the review round cap is reached: escalate.
"""

from __future__ import annotations

import argparse
import json
import sys
import unicodedata
from pathlib import Path

sys.dont_write_bytecode = True  # leave no __pycache__ in the project's vendored core
sys.path.insert(0, str(Path(__file__).absolute().parent))
import abf_common as abf  # noqa: E402

SEVERITIES = ("blocking", "deferred")
CATEGORIES = ("correctness", "security", "other")
BLOCKING_CATEGORIES = ("correctness", "security")
EVIDENCE_FIELDS = {
    "failing_test": ("command", "observed"),
    "reproduction": ("command", "observed"),
    "check_clause": ("clause", "observed"),
    "scanner_hit": ("tool", "rule", "observed"),
}
PLACEHOLDERS = {"", "n/a", "na", "none", "null", "todo", "tbd", "-", "--", "...", "?", "unknown",
                "see above", "same", "tests fail", "it fails", "fails"}
EXIT_INVALID, EXIT_USAGE, EXIT_ESCALATE = 1, 2, 3


def visible(value: str) -> str:
    """The text without control, format, private-use or unassigned characters (zero-width spaces and the like)."""
    return "".join(c for c in value if c.isspace() or unicodedata.category(c) not in ("Cc", "Cf", "Co", "Cn", "Cs"))


def is_placeholder(value: object) -> bool:
    if not isinstance(value, str):
        return True
    text = " ".join(visible(value).split())
    return text.lower() in PLACEHOLDERS or len(text) < 3


def validate(doc: object) -> list[str]:
    if not isinstance(doc, dict) or not isinstance(doc.get("findings"), list):
        return ['top level must be an object with a "findings" list']
    errors: list[str] = []
    seen: set[str] = set()
    for i, f in enumerate(doc["findings"]):
        where = f"findings[{i}]"
        if not isinstance(f, dict):
            errors.append(f"{where}: must be an object")
            continue
        fid = f.get("id")
        if not isinstance(fid, str) or not fid.strip():
            errors.append(f"{where}: needs a non-empty id")
        else:
            where = f"{where} ({fid})"
            if fid in seen:
                errors.append(f"{where}: duplicate id")
            seen.add(fid)
        if not isinstance(f.get("title"), str) or not f["title"].strip():
            errors.append(f"{where}: needs a title")
        sev, cat = f.get("severity"), f.get("category")
        if sev not in SEVERITIES:
            errors.append(f"{where}: severity must be one of {', '.join(SEVERITIES)}")
        if cat not in CATEGORIES:
            errors.append(f"{where}: category must be one of {', '.join(CATEGORIES)}")
        if "file" in f and not isinstance(f["file"], str):
            errors.append(f"{where}: file must be a string")
        if "line" in f and (not isinstance(f["line"], int) or isinstance(f["line"], bool) or f["line"] < 0):
            errors.append(f"{where}: line must be an integer >= 0")
        if sev != "blocking":
            continue
        if cat not in BLOCKING_CATEGORIES:
            errors.append(f"{where}: only correctness or security findings may block; mark it deferred")
        ev = f.get("evidence")
        if not isinstance(ev, dict):
            errors.append(f"{where}: a blocking finding needs evidence; without it, mark it deferred")
            continue
        etype = ev.get("type")
        if etype not in EVIDENCE_FIELDS:
            errors.append(f"{where}: evidence.type must be one of {', '.join(EVIDENCE_FIELDS)} for a blocking finding")
            continue
        missing = [k for k in EVIDENCE_FIELDS[etype] if is_placeholder(ev.get(k))]
        if missing:
            errors.append(f"{where}: {etype} evidence needs real {', '.join(missing)}; without it, mark it deferred")
    return errors


def _cell(text: object) -> str:
    return " ".join(str(text).replace("|", "/").split())[:200]


TABLE_HEADER = "| Recorded | Source | Id | Category | Where | Finding |"
TABLE_RULE = "|---|---|---|---|---|---|"


def ends_with_our_table(text: str) -> bool:
    """True when the file ends with this script's table, so new rows can follow its last line.

    records.deferred may name a register the project already keeps, with a table of its own. Rows
    appended under another table, or after text below this script's table, would join that table or
    start a table with no heading, so the caller starts a new table instead (adoption report P3)."""
    if not text.endswith("\n"):
        return False
    lines = text.split("\n")[:-1]
    i = len(lines)
    while i > 0 and lines[i - 1].startswith("|"):
        i -= 1
    table = lines[i:]
    return len(table) >= 2 and table[0].strip() == TABLE_HEADER and table[1].strip() == TABLE_RULE


def record(root: Path, doc: dict, source: str) -> int:
    settings = abf.load_settings(root)
    state = abf.State(root)
    findings = doc["findings"]
    deferred = [f for f in findings if f.get("severity") == "deferred"]
    blocking = [f for f in findings if f.get("severity") == "blocking"]
    if deferred:
        path = abf.deferred_path(root, settings)
        try:
            old = path.read_text(encoding="utf-8") if path.exists() else ""
        except (OSError, UnicodeDecodeError) as exc:
            raise abf.AbfError(f"cannot read the deferred file {path}: {exc}") from exc
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("a", encoding="utf-8") as fh:
            if not old.strip():
                fh.write("# Deferred review findings\n\nWritten by validate_findings.py --record. "
                         f"Act on these only with new evidence.\n\n{TABLE_HEADER}\n{TABLE_RULE}\n")
            elif not ends_with_our_table(old):
                fh.write(("" if old.endswith("\n") else "\n") + "\n## Deferred review findings\n\n"
                         "Written by validate_findings.py --record. Act on these only with new evidence.\n\n"
                         f"{TABLE_HEADER}\n{TABLE_RULE}\n")
            for f in deferred:
                where = f"{f.get('file', '')}:{f.get('line', '')}".strip(":") or "-"
                fh.write(f"| {abf.utc_now()} | {_cell(source)} | {_cell(f.get('id'))} | {_cell(f.get('category'))} "
                         f"| {_cell(where)} | {_cell(f.get('title'))} |\n")
    limits = abf.limits_here(root, settings)
    cap = limits[0]
    if not blocking:
        if state.scope("review")["status"] == "escalated":
            state.save()
            print("ESCALATE: the review scope is escalated. Wait for the handoff note to be answered. "
                  + abf.route_text(settings))
            return EXIT_ESCALATE
        abf.mark_green(root, state, "review", f"{source}: no blocking findings")
        state.save()
        print(f"validate_findings: no blocking findings ({len(deferred)} deferred). "
              "The review is done; do not start another review round.")
        return 0
    titles = "; ".join(f"{f.get('id')}: {f.get('title')}" for f in blocking)
    outcome, count, handoff = abf.bump(root, settings, state, "review", f"{source}: {titles}", limits=limits)
    state.save()
    if outcome == "continue":
        print(f"validate_findings: {len(blocking)} blocking finding(s). Review fix round {count} of {cap}. "
              "Fix only these, then re-review only the fixes.")
        return 0
    where = f" Handoff note: {handoff.relative_to(root).as_posix()}." if handoff else ""
    print(f"ESCALATE: blocking findings remain at the review round cap. Stop fixing. "
          f"Use the stop-and-escalate skill now.{where} {abf.route_text(settings)}")
    return EXIT_ESCALATE


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file", help="findings JSON file, or - for stdin")
    ap.add_argument("--record", action="store_true", help="record deferred findings and count a review round")
    args = ap.parse_args(argv)
    try:
        raw = sys.stdin.read() if args.file == "-" else Path(args.file).read_text(encoding="utf-8")
        doc = json.loads(raw)
    except (OSError, UnicodeDecodeError, ValueError) as exc:
        print(f"validate_findings: cannot read findings: {exc}", file=sys.stderr)
        return EXIT_USAGE
    errors = validate(doc)
    for err in errors:
        print(f"validate_findings: {err}", file=sys.stderr)
    if errors:
        print(f"validate_findings: rejected ({len(errors)} problem(s))", file=sys.stderr)
        return EXIT_INVALID
    if not args.record:
        n_block = sum(1 for f in doc["findings"] if f.get("severity") == "blocking")
        print(f"validate_findings: valid ({n_block} blocking, {len(doc['findings']) - n_block} deferred)")
        return 0
    try:
        return record(abf.project_root(), doc, "stdin" if args.file == "-" else Path(args.file).name)
    except abf.AbfError as exc:
        print(f"validate_findings: {exc}", file=sys.stderr)
        return EXIT_USAGE


if __name__ == "__main__":
    sys.exit(main())
