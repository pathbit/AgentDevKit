---
description: Sources, local generation, and architecture of AgentDevKit.
status: approved
---

# Technical design

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The repository contains the generator. Installation produces the structure used
by agents in another project. [PRD](prd.md) and [specs](../specs/README.md)
define the contracts of each delivery.

## Sources in the repository

```text
AgentDevKit/
├── src/              CLI and installation
├── bin/              npx package entry point
├── tests/            product tests
├── scripts/release/  CI, packaging, and publishing
├── examples/         example guide
├── docs/             product guides and decisions
└── .pbai4devs/        shared skills, rules, templates, and tools
```

npm metadata, license, documentation, and GitHub workflows stay in their default
places. Native client folders, indexes, and local state are not part of the
versioned source.

`npm run examples` generates the demo trees in a temporary folder outside Git,
which the command reports.
They contain `.claude`, `.codex`, and the other clients, without mixing examples
with the active configuration at the root. `npm run test:examples` runs the
scenarios. The [development guide](../maintainers/development.md) gathers the
project commands.

## Installed result

`.pbai4devs` receives the shared resources, without copying the generator core,
the release automations, or the product-only tests. The client layouts come from
the [declarative configuration][clients]. Native files are small pointers to the
hub, without symlinks.

The `LICENSE` at the package root is the canonical source of the kit's MIT
license. `init` and `update` copy its bytes to `.pbai4devs/LICENSE`; the target
project's root license stays intact. Changes to the managed license follow the
same conflict protection and backup as the other hub files.

The saved choice determines the derivations. Updates and syncs do not reactivate
cleared clients. In a new installation, `none` leaves only the shared resources,
including `AGENTS.md`. The generated manifest has only the header. `all`
preserves the intent to use all of them; old states with no recorded selection
keep this behavior.

## Installation and ownership

The installer builds a plan, checks hashes and paths, presents conflicts, and
applies changes with a local backup. `--dry-run` does not change files or the
index.

Human entries receive references in a delimited kit block. The outside text,
frontmatter, and existing name are preserved; only the block hash is recorded.
External changes remain allowed; changes inside the block require review and do
not authorize overwriting the file with `--force`. New and fully generated files
keep full ownership.
The legacy TOML reader recognizes the managed contribution in `prompt` during
migration. Since `0.0.36`, the kit disables creation and renewal in `.gemini/`.
`GEMINI.md` remains as the Antigravity entry. Native configurations remain under
human control.
It is never possible to ignore only part of a file in Git. See the
[integration spec][additive].

The kit preserves the Git configuration, the existing ignores, and the index.
Local files may appear in the status; the diagnosis reports this visibility and
possible exposed private files. The team decides the project's rules.

The state records version, choice, and local ownership. Indexes and manifest can
be rebuilt. Downloads, credentials, and reports stay outside the package; check
the project's ignores before preparing Git changes.

The plugin catalog uses the definitions of external tools and skills.
`plugins list` and `plugins info` query the package before `init` and the local
catalog after installation. `plugins install` and `plugins check` forward the
operation to the corresponding manager.
[Plugins and credits](../guides/plugins.md)

## Inventory and documentation evolution

The inspector includes documentation metadata in the JSON: paths, type, probable
role, source of the hint, size, and hash when within the limits. It does not
write files, does not emit content, and does not read symbolic destinations.
Limits and warnings prevent reading a partial search as absence of docs.

`document` uses this inspection to prepare an inventory draft in Markdown or
JSON. `next --intent document` guides the agent's reading flow based on the
project state. [CLI commands](../guides/cli.md)

The `update-documentation` skill uses this inventory before the templates. The
agent reads the material, proposes actions per file, and applies authorized
additions. Organization uses indexes and links, preserving paths and content.
Product and approvals depend on the user's real decisions.

## Runtime

The launcher accepts Node 18+ and prepares Node 24+ before loading the core. The
bootstrap uses JavaScript, official download, SHA-256, and extraction through
`tar` with separate arguments, without a shell. Failures preserve the previous
runtime.
Without Node, the agent first uses the operating system's native installer.

## Check and publishing

CI separates the full suite from the portability tests. Publishing uses an
approved artifact of the same commit and checks version, source, and checksum.
There is no new packaging between test and publishing.

Before packaging, the distribution stage derives the public README from the
source: it removes the YAML frontmatter and resolves local links to absolute
GitHub URLs. The versioned README keeps its YAML and its working links.
The package identifies PathBit as author, includes keywords, and declares MIT.

Public npm receives the same tarball as the release, as `@pathbit/agentdevkit`.
The workflow prioritizes the repository secret `NPMJS_TOKEN`, received through
the internal variable `NPM_TOKEN`; without a token, it uses OIDC. It confirms the
integrity of the version in the registry and tests `--version`, `init`, `doctor`,
and `sync --check` through `npm exec`, in a temporary project with a new cache.
The commands suggested by the CLI and the notes use the package name and version.
The manual package mode allows publishing an existing tag without changing its
release. Installation in the target project is validated without a token or
authentication configuration, as described in
[npm package](../maintainers/packages.md).

Tests prove files and operations performed. Loading in a specific application
depends on that client's capabilities; generating a reference does not prove that
the skill runs.

[Wiki](../README.md) · [Maintenance](../maintainers/maintenance.md) ·
[Resources](../guides/resources.md)

[clients]: ../../.pbai4devs/templates/clients/ADAPTERS.json
[additive]: ../specs/additive-integration/SPEC.md

[reading-en]: design.md
[reading-pt]: ../pt-BR/product/design.md
[reading-es]: ../es/product/design.md
