#!/usr/bin/env python3
"""Run a script of the released ai_builder_flow core on the project this file is in.

`sync --link` installs this file as .ai_builder_flow/core/launch.py, with scripts/land.py, gate/gate.py and
the others as links to it. The core itself comes with the ai-builder-flow Claude plugin:
  1. the copy this session runs, which the plugin's SessionStart hook writes to
     ~/.cache/ai_builder_flow/core.json;
  2. else the one copy the claude.ai account synced under ~/.claude/plugins/synced/.
With no plugin, or with two copies and nothing to say which one runs, it exits 2 and runs nothing.
Python 3.10+, standard library only.
"""

import json
import runpy
import sys
from pathlib import Path

PLUGIN = "ai-builder-flow"


def is_core(path: Path) -> bool:
    try:
        manifest = json.loads((path / ".claude-plugin" / "plugin.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return False
    return manifest.get("name") == PLUGIN and (path / "scripts" / "abf_common.py").is_file()


def find_core() -> Path:
    try:
        pointer = json.loads((Path.home() / ".cache" / "ai_builder_flow" / "core.json").read_text(encoding="utf-8"))
        running = Path(pointer["core"])
    except (OSError, ValueError, KeyError, TypeError):
        running = None  # no session has started with the plugin on this machine
    if running and is_core(running):
        return running
    synced = [p for p in (Path.home() / ".claude" / "plugins" / "synced").glob(f"*/{PLUGIN}") if is_core(p)]
    if len(synced) == 1:
        return synced[0]
    why = f"{len(synced)} copies of it are installed" if synced else "it is not on this machine"
    sys.exit(fail(f"the ai_builder_flow plugin is not loaded ({why})"))


def fail(why: str) -> int:
    print(f"ai_builder_flow: {why}. Nothing ran. Stop and tell the human: this project needs the {PLUGIN} plugin "
          "from their claude.ai account in this session.", file=sys.stderr)
    return 2


def main() -> int:
    here = Path(__file__).absolute()  # the link that was run, not launch.py
    link = here.parent.parent
    core = find_core()
    script = core / here.relative_to(link)
    if not script.is_file():
        return fail(f"the released core has no {here.relative_to(link)}")
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(core / "scripts"))
    import abf_common
    abf_common.PROJECT = link.parent.parent
    sys.argv[0] = str(script)
    runpy.run_path(str(script), run_name="__main__")
    return 0


if __name__ == "__main__":
    sys.exit(main())
