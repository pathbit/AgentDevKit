---
description: "AgentDevKit commands, options and answers."
language: en
---

# Reference CLI

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Run the public npm package by `npx`, without login:

```console
npx @pathbit/agentdevkit --help
```

In the tables, `agentdevkit` stands for `npx @pathbit/agentdevkit`. Run the
examples in the project folder or pass `--target <folder>`.

## Commands

| Command | Result |
| --- | --- |
| `init [pasta]` | Install the kit in the project or reapply the installation. |
| `update` | Update the source using the version of the executed package. |
| `sync` | Update catalogs and notes from the local source. |
| `sync --check` | Checks synchronization without changing the project. |
| `doctor` | Diagnoses the kit and indicates disagreements. |
| `recovery` | Please consult the journal and copy of the pending operation. |
| `recovery resolve <geração> <id>` | Records the reviewed resolution. |
| `next` | Show us the next step, without starting it. |
| `next --intent run` | Guides the preparation of an existing project. |
| `next --integrations` | Indicates where to consult artifacts from other methods. |
| `document` | Surveys an existing system using local files. |
| `lang [idioma]` | Query or change the language: pt, en or es. |
| `agents` | Shows the available clients and saved selection. |
| `agents --select` | Opens the selection menu in an interactive terminal. |
| `agents codex,claude` | Replaces the selection and synchronizes the notes. |
| `agents add <ids>`, `agents remove <ids>` | They've changed the given IDs. |
| `agents all` | Select all compatible customers. |
| `agents none` | Keeps the hub without a specific client. |
| `plugins list`, `plugins info <id>` | Consult plugins and their origins. |
| `plugins install <id>`, `plugins check <id>` | Prepare or check plugins. |
| `tools <ação>` | Query, install, update or execute tools. |
| `mcp list` | Lists the MCP servers declared in the project. |
| `mcp add <id>` | Declares a server with `--url`, `--from` or `-- <command> [args]`. |
| `mcp set <id>` | Creates or replaces the declaration, with the same options. |
| `mcp remove <id>` | Removes the server declaration. |
| `--help`/`-h`, `--version`/`-v` | Help or package version. |

Uncommanded, a CLI executes `init`, which can create files. `language` It's by
the way. `lang`; `clients`, of `agents`. The language does not translate
existing documents.

If the journal indicates a pending operation, see [recovery
procedure](troubleshooting.md#resume-after-interruption) before running
`recovery resolve`.

`mcp` writes the declarations to `.pbai4devs/mcp/servers.json`. Run `sync` to
apply them to the clients and `sync --check` to verify. See [MCP in the
project](../../../.pbai4devs/mcp/README.md) (in Portuguese).

## Options

| Option | Usage |
| --- | --- |
| `--target <pasta>` | Target project; do not match with target folder `init`. |
| `--lang <idioma>` | Language of this execution. |
| `--agents <lista>` | Comma-separated IDs, `all` or `none`. |
| `--clients <lista>` | Alias for `--agents`. |
| `--yes`, `-y` | Avoids initial questions; does not force conflicts. |
| `--dry-run` | Displays the plan without applying changes. |
| `--local` | In `init`, keeps the new hub files on local checkout. |
| `--check` | In `sync`, checks the project without applying synchronization. |
| `--force` | Requests enabled managed repairs, with backup. |
| `--json` | Produces an answer JSON for automation. |
| `--intent <goal>` | In `next`: `product`, `run` or `document`. |
| `--purpose` | Objective guiding the next step in `init`. |
| `--markdown` | In `document`, issues the inventory at Markdown. |
| `--integrations` | In `next`: consultation of external references in the project. |
| `--url <url>` | In `mcp add` and `mcp set`: address of an HTTP MCP server. |
| `--from <file>` | In `mcp add` and `mcp set`: JSON file with the server definition. |

Client IDs and their dependencies are in the
[compatibility list](../../../.pbai4devs/COMPATIBILIDADE.md) (in Portuguese).
The [installation guide](installation.md#options-and-verification) explains the
menu and what applies without an interactive terminal.

`agents --json` reports:

- `kitInstalled`: whether the kit is installed in the project.
- `clients` and `configuredClients`: the selection. With `none`, `clients`
  contains `["none"]` and `configuredClients` is empty.
- `clientRoots`: the client folders, including shared paths that the selected
  client uses.
- `statePath`, when the local state exists, and `projectConfigPath`, when the
  selection comes from `.pbai4devs/project.json`.

Use `init --purpose agents|product|run|document` to indicate whether you want to
prepare the agents, plan product, run the application or document what exists.
The goal guides the next action of CLI.

`init --local` is described in
[keep the hub local](installation.md#keep-the-hub-local).

## Update and preview

`update` uses the executed version; to choose another one, set it to the package
name. `sync` use what is already in `.pbai4devs`: it does not download another
version. Both combine features and remove obsolete notes when the property of
the kit is proven. Own features and settings remain in the project. Old
directories without proof of ownership may remain empty. By changing selection,
shared folders continue when another client needs them; additional team files
should be preserved.

Before applying in existing project, check the plan with the version you want to
use. [update guide][update] Shows the full sequence.

```console
npx @pathbit/agentdevkit update --dry-run --json
```

Use `init --dry-run --json`, `sync --dry-run --json` or `agents codex,claude
--dry-run --json` for other operations. `plan`, `conflicts`, `preserved`,
`untrackedPaths` e `localIgnore` before applying. Unsolved conflicts interrupt
the operation; do not assume that a name collision makes a file the property of
the kit. When updating an old installation with Claude rules, the CLI can
preserve the rules and refuse the operation by scope or unverified metadata,
including with `--force`. Review the specified files and their sources and
dependencies; do not delete the rules to circumvent the refusal. A registered
hash does not prove the current metadata or the effective activation in the
client. The human output shows up to five conflicting paths; use `--json` for
the full list and the reasons available on `preserved`. In the migration of
0.0.21, the kit updates global Claude references with proven origin. The old Git
reference is only removed when the exact content is proven and the path is out
of the index. An existing Markdown reference, fully identical to that generated
and without previous record, is preserved and can satisfy the discovery without
being adopted.
Historical removal logs follow previous policy and require revision.
Verifications are not atomic with other file system changes: avoid editing the
files involved while the operation is ongoing.

## Diagnosis and Synchronisation

Use `doctor` to check the installation and `sync --check` to detect divergences
in relation to the installed sources. The two commands only consult the project.
If there are proposed changes, examine `sync --dry-run --json` before running
`sync`Without Git, the CLI may indicate Git's to-do in `sync --check`.

## & Tools

To prepare a catalog item, use `plugins list`, `plugins info <id>` and
`plugins install <id>`. `list` and `info` work before `init`; `install` and
`check` use the kit installed in the project. See sources, licenses and
requirements in the [plugins guide](plugins.md).

The shares are `list`, `setup`, `install`, `update`, `check`, `info`, `run` e
`unlock`. Consult or execute does not install silently. `setup` prepares
compatible tools; other commands can receive a name or group. See [tools and
tests](tools-and-testing.md).

In `tools`, use `--` before the arguments that belong to the tool:

```console
npx @pathbit/agentdevkit tools run agent-browser -- --json --help
```

In this example, `--json` It belongs to the agent-browser. Kit options stay
before the separator. `--help` e `--version` the kit does not require an
installed project.

## JSON and return

Read the structured fields; do not depend on the translated message.

| Field | Content |
| --- | --- |
| `ok`, `command`, `version`, `language`, `target`, `next` | Present in every response. |
| `plan`, `conflicts`, `backup`, `error` | Depending on the operation: plan, conflicts, backup copy and error. |
| `preserved` | Paths kept by the project and the reason. |
| `untrackedPaths`, `localIgnore` | State of the ignore rules. `localIgnore.legacyMigration` shows the migration of the old block in `.git/info/exclude` and where the original copy is. |
| `stage`, `maturity` | In `next --intent product`, after a completed inspection: suggested stage and detected maturity. They are not approvals. Without an installed kit or with an incomplete inventory, `maturity` is not reported. |
| `next[0].references` | In `next --intent run`: files, relative to the target project, that guide the run. |
| `integrations` | In `next --integrations`, added to the normal response: `id`, `name`, `url`, `paths` relative to the root and `instruction` per method; `plugin` gives the ID for `plugins info`. |

`next --integrations` works before installation. It reports only recognized
default paths and does not open external documents, download packages or run
tools. If planning, applying or `tools` fails after a possible change, `next` in
that response tells you to preserve files and review the state before resuming;
the warning does not create a persistent pending operation or block another
call. If the output itself fails, the JSON may be incomplete and is not
recovered automatically.

| Code | Meaning |
| --- | --- |
| `0` | Operation completed; also examine the type of response. |
| `1` | Failure, conflict or diagnosis with pending. |
| `2` | Invalid arguments; tools can propagate other codes. |
| `130` | Interactive selection cancelled (`E_CANCELLED`); nothing was changed. |

`doctor` checks the kit, not the whole product. `next` can exit successfully
while pointing to a step that is still pending. After `init` or `update`, follow
the command copied from the output to `doctor`, then `sync --check` and `next`;
with divergences, check `sync --dry-run --json`. The
[workflow](workflow.md#1-identify-the-situation) explains how `next` chooses the
step.

## Inventory of an existing system

`document` works before installation. In the project folder,
`npx @pathbit/agentdevkit document` shows the local inventory: manifests, script
names, infrastructure, file samples, tests, documents and gaps. `--json` is for
automation and `--markdown` prints a survey with `status: rascunho`, with
behaviours pending until the sources are read. `next --intent document` points
to `document` and, with the kit installed, to the `documentar-legado` skill. See
the [documentation guide](documentation.md#documenting-a-system-in-use).

[Wiki](../README.md) · [Troubleshooting](troubleshooting.md)

[update]: installation.md#update-and-choose-agents

[reading-pt]: ../../guides/cli.md
[reading-en]: cli.md
[reading-es]: ../../es/guides/cli.md
