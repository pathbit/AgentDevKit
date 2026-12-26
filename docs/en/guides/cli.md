---
description: "AgentDevKit commands, options and responses."
language: en
---

# CLI reference

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Run the package from the public npm registry with `npx`, without logging in:

```console
npx @pathbit/agentdevkit --help
```

In the tables, `agentdevkit` stands for `npx @pathbit/agentdevkit`. Run the
examples in the project folder or pass `--target <directory>`.

## Commands

| Command | Result |
| --- | --- |
| `init [directory]` | Installs the kit in the project or reapplies the installation. |
| `update` | Updates the source using the version of the package being run. |
| `sync` | Updates catalogs and pointers from the local source. |
| `sync --check` | Checks synchronization without changing the project. |
| `doctor` | Diagnoses the kit and reports differences. |
| `recovery` | Shows the journal and the backup of the pending operation. |
| `recovery resolve <generation> <id>` | Closes the pending operation once it has been reviewed. |
| `next` | Shows the next stage, without starting it. |
| `next --intent run` | Guides the preparation of an existing project. |
| `next --integrations` | Shows where to look up artifacts from other methods. |
| `document` | Inventories an existing system by reading it locally. |
| `lang [language]` | Shows or changes the language: pt, en or es. |
| `agents` | Shows the available clients and the saved selection. |
| `agents --select` | Opens the selection menu in an interactive terminal. |
| `agents codex,claude` | Replaces the selection and synchronizes the pointers. |
| `agents add <ids>`, `agents remove <ids>` | Change the given IDs; they accept neither `all` nor `none`. |
| `agents all` | Selects all compatible clients. |
| `agents none` | Keeps the hub with no specific client. |
| `plugins list`, `plugins info <id>` | Show plugins and their sources. |
| `plugins install <id>`, `plugins check <id>` | Prepare or check plugins. |
| `tools <action>` | Shows, installs, updates or runs tools. |
| `mcp list` | Lists the MCP servers declared in the project. |
| `mcp add <id>` | Declares a server with `--url`, `--from` or `-- <command> [args]`. |
| `mcp set <id>` | Creates or replaces the declaration, with the same options. |
| `mcp remove <id>` | Removes the server declaration. |
| `--help`/`-h`, `--version`/`-v` | Help or package version. |

With no command, the CLI runs `init`, which may create files. `language` is an
alias for `lang`; `clients`, for `agents`. The language setting does not
translate existing documents.

If the journal shows a pending operation, read the
[recovery procedure](troubleshooting.md#resume-after-an-interruption) before
running `recovery resolve`.

`mcp` writes the declarations to `.pbai4devs/mcp/servers.json`. Run `sync` to
apply them to the clients and `sync --check` to check them. See [MCP in the
project](../../../.pbai4devs/mcp/README.md) (in Portuguese).

## Options

| Option | Use |
| --- | --- |
| `--target <directory>` | Target project; do not combine it with the folder passed to `init`. |
| `--lang <language>` | Language for this run; `init`, `update`, `sync` and `agents` also save it in the project. |
| `--agents <list>` | Comma-separated IDs, `all` or `none`. |
| `--clients <list>` | Alias for `--agents`. |
| `--yes`, `-y` | Skips the initial questions; does not force conflicts. |
| `--dry-run` | Shows the plan without applying changes. |
| `--local` | In `init`, keeps the new hub files in the local checkout. |
| `--check` | In `sync`, checks the project without applying the synchronization. |
| `--force` | Requests the managed repairs that are allowed, with a backup. |
| `--json` | Produces a JSON response for automation. |
| `--intent <goal>` | In `next`: `product`, `run` or `document`. |
| `--purpose <goal>` | In `init`: `agents`, `product`, `run` or `document`. |
| `--markdown` | In `document`, outputs the inventory as Markdown. |
| `--integrations` | In `next`: looks up external references in the project. |
| `--url <url>` | In `mcp add` and `mcp set`: address of an HTTP MCP server. |
| `--from <file>` | In `mcp add` and `mcp set`: JSON file with the server definition. |

The client IDs and their dependencies are in the
[compatibility list](../../../.pbai4devs/COMPATIBILIDADE.md). The
[installation guide](installation.md#options-and-verification) explains the
menu and what applies without an interactive terminal.

`agents --json` reports:

- `kitInstalled`: whether the kit is installed in the project.
- `clients` and `configuredClients`: the selection. With `none`, `clients`
  contains `["none"]` and `configuredClients` is empty.
- `clientRoots`: the client folders, including shared paths that the selected
  client uses.
- `statePath`, when the local state exists, and `projectConfigPath`, when the
  selection comes from `.pbai4devs/project.json`.

`init --purpose agents|product|run|document` is optional: it says whether you
only want to set up the agents, plan a product, run the application or document
what exists, and changes just the next step the CLI shows.

`init --local` is described in
[use the hub only in the local checkout](installation.md#use-the-hub-only-in-the-local-checkout).

## Update and preview

`update` uses the version being run; to choose another one, pin it in the
package name. `sync` uses what is already in `.pbai4devs`: it does not download
another version. Both reconcile resources and remove obsolete pointers when the
kit's ownership of them is proven. The project's own resources and settings
stay in the project. Old directories with no proof of ownership may be left in
place, empty. When the selection changes, shared folders stay if another client
needs them; additional files from the team must be preserved.

Before applying to an existing project, check the plan with the version you
intend to use. The [update guide][update] shows the full sequence.

```console
npx @pathbit/agentdevkit update --dry-run --json
```

Use `init --dry-run --json`, `sync --dry-run --json` or
`agents codex,claude --dry-run --json` for the other operations. Examine `plan`,
`conflicts`, `preserved` and `localIgnore` before applying;
unresolved conflicts stop the operation. The human-readable output shows up to
five conflicting paths; use `--json` for the full list and the reasons available
in `preserved`. Avoid editing the files involved while the operation is running.

## Diagnosis and synchronization

Use `doctor` to check the installation and `sync --check` to detect differences
from the installed sources. Both commands only read the project. If changes are
proposed, examine `sync --dry-run --json` before running `sync`. Without Git,
both commands finish with a warning: the check of the files visible to Git is
left until after Git is initialized.

## Tools

To prepare a catalog item, use `plugins list`, `plugins info <id>` and
`plugins install <id>`. `list` and `info` work before `init`; `install` and
`check` use the kit installed in the project. See sources, licenses and
requirements in the [plugins guide](plugins.md).

The actions of `tools` are `list`, `setup`, `install`, `update`, `check`,
`info`, `run` and `unlock`. Looking up or running a tool does not install
anything silently. `setup` prepares the compatible tools; other commands can
take a name or a group. See [tools and tests](tools-and-testing.md).

In `tools`, use `--` before the arguments that belong to the tool:

```console
npx @pathbit/agentdevkit tools run agent-browser -- --json --help
```

In this example, `--json` belongs to agent-browser. Kit options go before the
separator. The kit's `--help` and `--version` do not require an installed
project.

## JSON and exit codes

Read the structured fields; do not depend on the translated message.

| Field | Content |
| --- | --- |
| `ok`, `command`, `version`, `language`, `target`, `next` | Present in every response. |
| `plan`, `conflicts`, `backup`, `error` | Depending on the operation: plan, conflicts, backup and error. |
| `preserved` | Paths kept by the project and the reason. |
| `localIgnore` | State of the ignore rules. `localIgnore.legacyMigration` shows the migration of the old block from `.git/info/exclude` and where the original copy was kept. |
| `stage`, `maturity` | In `next --intent product`, after a completed inspection: suggested stage and detected maturity. They are not approvals. Without an installed kit or with an incomplete inventory, `maturity` is not reported. |
| `next[0].references` | In `next --intent run`: files, relative to the target project, that guide the run. |
| `integrations` | In `next --integrations`, added to the normal response: `id`, `name`, `url`, `paths` relative to the root and `instruction` per method; `plugin` gives the ID for `plugins info`. |

`next --integrations` works before installation. It reports only recognized
standard paths and does not open external documents, download packages or run
tools. If planning, applying or `tools` fails after a possible change, `next` in
that response tells you to preserve files and review the state before resuming;
the warning does not create a persistent pending operation or block another
call. If the output itself fails, the JSON may be incomplete and is not
recovered automatically.

| Code | Meaning |
| --- | --- |
| `0` | Operation completed; also examine the type of the response. |
| `1` | Failure, conflict or a diagnosis with pending issues. |
| `2` | Invalid arguments; tools may propagate other codes. |
| `130` | Interactive selection cancelled (`E_CANCELLED`); nothing was changed. |

`doctor` checks the kit, not the whole product. `next` can exit successfully
while pointing to a stage that is still pending. After `init` or `update`, run
the `doctor` command copied from the output, then `sync --check` and `next`; if
there are differences, check `sync --dry-run --json`. The
[workflow](workflow.md#1-identify-the-situation) explains how `next` chooses the
stage.

## Inventory of an existing system

`document` works before installation. In the project folder,
`npx @pathbit/agentdevkit document` shows the local inventory: manifests, script
names, infrastructure, file samples, tests, documents and gaps. `--json` is for
automation and `--markdown` outputs a survey with `status: rascunho`, with
the behaviors pending until the sources are read. `next --intent document`
points to `document` and, with the kit installed, to the `documentar-legado`
skill. See the
[documentation guide](documentation.md#document-a-system-in-use).

[Wiki](../README.md) · [Troubleshooting](troubleshooting.md)

[update]: installation.md#update-and-choose-agents

[reading-pt]: ../../guides/cli.md
[reading-en]: cli.md
[reading-es]: ../../es/guides/cli.md
