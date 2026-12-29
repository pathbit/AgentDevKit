---
description: Identifies the local environment and project structure without making changes.
---

# Diagnose

Input: the current project. With Node.js 24+ available, run
[diagnose-environment](../../scripts/diagnose-environment/) and
[inspect-project](../../scripts/inspect-project/) directly, without `--check`:

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs
node .pbai4devs/scripts/inspect-project/SCRIPT.mjs
```

If network access is not allowed and the Docker context is not proven to be
local, pass `--no-docker-probe` to the diagnosis. If a runtime is missing, report
the prerequisite. This step only inspects and does not start the application.
Interpret the reported availability; a zero exit code does not approve missing
dependencies or tools that are not yet verified.

For an offline [Claude Code hooks](https://code.claude.com/docs/en/hooks)
inventory, use `--no-docker-probe`. In `claudeHooks`, `project` and `local`
count recognized handlers by event in `.claude/settings.json` and
`.claude/settings.local.json` separately. `disabled` means that file requests
`disableAllHooks`. Check `/hooks` in Claude Code for the session configuration.
The inventory does not merge settings, register hooks, run them, or display
their commands or arguments.

`agents.markers` counts Markdown files directly under `.claude/agents` with a
line starting with the `hooks` key in the opening frontmatter. This is a text
check. It can miss other YAML forms. The scan skips links and limits each file
to 64 KiB and the directory to 64 entries. For `unverified`, review the indicated
source and reason locally. Counts may be partial. Keep private values out of reports.

Output: project type, OS, available tools, and pending items. Summarize the
results; save reports in `.agent-tests/` when needed. Use
[prepare-dev](../prepare-dev/COMMAND.md) if the request includes repair or setup.
