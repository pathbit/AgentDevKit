---
description: "Update or check the shared notes of the agents."
language: en
---

# Synchronize

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Entry: `sync` ed CLI uses local sources and does not imply `--force`; `update`
uses the fonts of the version of the executed package. Prerequisite: Node.js
24+.

Go on. [sync-agents](../../skills/projeto/sincronizar-agentes/SKILL.md): review
the plan of CLI, apply and check. Reconstruction repairs notes and removes
obsolete outputs whose property of the kit has been proven. Additional features,
configurations, folders and human links are preserved, including in name
collisions. Local backup does not replace Git history. After repair, run as well
`--check`. If the CLI is not in the PATH, use the version indicated in
`.pbai4devs/state/agentdevkit.json`.Add `sync --dry-run`, `sync` or `sync
--check` to the command below.

```sh
npx --yes --ignore-scripts --package=@pathbit/agentdevkit@VERSAO agentdevkit
```

The direct script uses the existing manifest and does not automatically include
new native YAMLs. Respect the selected clients. To change the saved selection,
use `agentdevkit agents <lista>`; sync does not activate all customers.

Output: updated notes or divergences found. Templates, scripts, tools, status,
tests, documents and guides are outside the mirrors.

## Migrate Copilot commands

The legacy format `formato|.github|commands|prompt` generates manually invoked
command skills under `.github/skills/<name>/SKILL.md`. In a manifest maintained
by the project, replace that format with `formato|.github|commands|command-skill`.

If synchronization rejects an explicit `nativo|.github/prompts/...` mapping,
check which command it points to. Keep the command source under
`.pbai4devs/commands/`, use the `command-skill` format and remove only the
superseded mapping line from the manifest.

Before applying, review `preserved` in the output of `sync --dry-run --json`.
Project-owned or edited prompts stay in the project and may keep the VS Code
migration notice visible. Review the listed paths before moving those files.
After applying, run `sync --check` and invoke the command in Copilot with the
project open.

[reading-pt]: ../../../../../.pbai4devs/commands/sincronizar/COMMAND.md
[reading-en]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/sincronizar/COMMAND.md
