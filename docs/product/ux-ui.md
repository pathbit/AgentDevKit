---
description: Journeys and communication of the command-line interface.
status: approved
---

# CLI UX

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The product uses a CLI; there is no web or desktop interface in this delivery.
The experience favors short commands, readable results, and continuity.

| Journey | Expected response |
| --- | --- |
| First use | Language and clients, with summary and next stage. |
| Existing project | Proposed changes and preservation of your own files. |
| Update | What changed, conflicts/backups, and how to check the result. |
| Plugins | Catalog and source before deciding what to prepare. |
| Diagnosis | Observed pending items and next commands or skills. |
| Automation | Single JSON and exit code, without depending on translated text. |

New installations default to English; a project installed by an earlier version
stays in Portuguese. The language changes the interface and the next steps, not
command names or paths. The saved language is reused in later runs.
Messages distinguish confirmation, warning, and failure without claiming tests
that were not run.

The first-use assistant asks for language and agents. `--purpose` is optional and
only changes the suggested next step.
Agents in applications can gather the choices through chat and use `--json` to
get the next action. The simulation lists changes and conflicts in the plan.

`doctor` answers about the kit installation. `next` guides the project work,
including the documentation stage with `next --intent document`.
`document` gathers the inventory in Markdown or JSON. Conflicts ask for a file
comparison before a replacement. See [CLI](../guides/cli.md) and
[recovery](../guides/troubleshooting.md) for the observable behavior.

The `agents` command queries the selection without writing files. Changing it
lets you simulate the plan before removing generated pointers. `agents add` and
`agents remove` change only the IDs given. `none` is the initial option without
an explicit or saved choice and keeps the shared resources. Folders with your own
files stay in the project. [Client selection][clients]

The user can look up `plugins list` and `plugins info <id>` before installation.
After `init`, `plugins install <id>` and `plugins check <id>` prepare and check
only the chosen item. [Plugins guide][plugins]

Scope authorized along with the [PRD](prd.md). Tests check the real journeys;
approval of the design does not replace evidence that it works.

[Wiki](../README.md) · [Usage flow](../guides/workflow.md)

[clients]: ../guides/installation.md#update-and-choose-agents
[plugins]: ../guides/plugins.md

[reading-en]: ux-ui.md
[reading-pt]: ../pt-BR/product/ux-ui.md
[reading-es]: ../es/product/ux-ui.md
