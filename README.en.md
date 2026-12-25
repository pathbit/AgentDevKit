---
description: "Portable instructions and tools for coding agents."
language: en
---

# AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

[Package on npmjs][npm-package] · [GitHub releases][github-releases]

[![npm][npm-badge]][npm-package] [![MIT][license-badge]](LICENSE)

AgentDevKit helps coding agents understand your project, plan changes and
verify their work. Its instructions live in `.pbai4devs` and can be used in
projects written in any language. The kit generates references for
[Codex, Claude, Cursor, Copilot, OpenCode and other supported clients][clients].

## Prerequisites

- **Required for the CLI.** Install Node.js 24 LTS or newer with npm and
  `npx`, included in the official distribution. On Windows, use at least
  version 24.13.1 in the 24 LTS series or choose 26 LTS or newer.
  [Download Node.js][node-download] · [Platform setup][prerequisites]
- **Git for repository workflows.** Install Git to clone the code and check
  Git ignore rules. You can install the kit in a folder without Git.
  [Download Git][git-download]
- **Coding agent and project tools.** Open the project in the client you use
  to work with coding agents. Follow your project's own requirements to build
  and test the application. [Supported clients][clients]

## Quick start

Open a terminal in your project folder and choose one command. npmjs is
the default. `@latest` requests the version marked as latest in the registry.
To repeat the installation with the same version, replace `<version>` with
the published number.

```console
npx --yes @pathbit/agentdevkit@latest init --lang en --purpose agents
npx --yes @pathbit/agentdevkit@<version> init --lang en --purpose agents
```

In the setup wizard, use the arrow keys to move and **Space** to mark each
agent. Press **Enter** to confirm or **Esc** to cancel. Confirming with no
agents marked installs the shared resources. If the terminal asks for IDs,
enter `codex` to select Codex.

To change the selection later:

```console
npx @pathbit/agentdevkit agents --select
```

In an existing folder, you can [preview the installation][preview]. For
automation or terminals without a menu, specify the client IDs:

```console
npx @pathbit/agentdevkit init --lang en --agents codex,claude --dry-run
npx @pathbit/agentdevkit init --lang en --agents codex,claude
```

Open the project in your coding agent and ask:

> Read AGENTS.md and the README. Show the project commands and suggest a
> first step. For now, only read the files.

Check the selection with `npx @pathbit/agentdevkit agents`.
[Installation options][install] · [Supported clients][clients]

## Other ways to run

### From npmjs with pnpm or Yarn

If you already use pnpm or modern Yarn, run the same package with `dlx`.
See the [commands and prerequisites][package-managers].

### From a GitHub release

Run the `.tgz` for a [published version][release]; replace `<version>` with
its number. It requires Node.js and its bundled `npx`.

The GitHub examples below require permission for the given source on npm 12
or later. On npm 11 or earlier, omit `--allow-remote=root` or
`--allow-git=root`. [Official npm options][npm-source-options]

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<version>/agentdevkit-<version>.tgz init --lang en --purpose agents
```

<!-- markdownlint-enable MD013 -->

### From the source on GitHub

With [Git installed][git-download], run the development version from
the `main` branch.

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang en --purpose agents
```

<!-- markdownlint-enable MD013 -->

## Choose what to do

| I want to… | Run in the terminal |
| --- | --- |
| Select agents | `npx @pathbit/agentdevkit agents --select` |
| Plan a product | `npx @pathbit/agentdevkit next --intent product` |
| Find out how to run the app | `npx @pathbit/agentdevkit next --intent run` |
| Document the system | `npx @pathbit/agentdevkit next --intent document` |
| Inventory before installing | `npx @pathbit/agentdevkit document` |

`next` suggests an action. Ask your coding agent to read `AGENTS.md` and use
the `proximos-passos` skill with your goal. The [workflow guide][workflow]
shows where to start in each case.

## Update and customize

- **Review and update.** See [how to preview and apply an update][update].
  Use `sync` to regenerate references from the resources already installed.
- **Set up a fresh clone.** See [how to recreate the agents using the
  selection in Git][shared-setup].
- **Change clients.** Check the selection with `agents` and change individual
  IDs with `agents add <id>` or `agents remove <id>`. See the [CLI][cli].
- **Choose optional tools.** Run `npx @pathbit/agentdevkit plugins list` and see
  sources and installation steps in the [plugin guide][plugins].
- **Reuse documents from another workflow.** Run `next --integrations` to
  locate references in your project. See the [comparison guide][comparison].

## Explore

| I want to… | Read |
| --- | --- |
| Learn the concepts and find a guide | [Documentation](docs/en/README.md) |
| Add, edit, and synchronize project MCP servers | [Project MCP servers](.pbai4devs/mcp/README.md) |
| Improve existing documentation | [Inventory and additions](docs/en/guides/documentation.md) |
| Create a skill or command | [Resources](docs/en/guides/resources.md) |
| Choose a workflow by outcome | [Resources in practice](docs/en/guides/recursos-na-pratica.md) |
| Install tools and verify work | [Tools and tests][tests] |
| Review security with local tools | [Local security](docs/en/guides/security.md) |
| Look up options or fix an error | [CLI][cli] · [Troubleshooting][help] |
| Improve the kit | [Contributing](CONTRIBUTING.md) |
| Try the scenarios | [Examples](https://github.com/pathbit/AgentDevKit/tree/main/examples) |

## Develop this repository

Use Node.js 24+ with npm, at the repository root:

```console
npm ci --ignore-scripts
npm run check
npm test
npm run examples
```

Examples are generated in a system temporary directory outside Git, reported
by the command. To test every scenario, run `npm run test:examples`; to verify
the package, `npm run verify`.
See the [development guide](docs/maintainers/development.md) for the project
structure and commands.

Detailed guides are in Portuguese. Local tools have a separate installation
step. The [release artifacts and checksums][release] let you verify the package
published to [both registries][packages].

[Changelog](CHANGELOG.md) · [Roadmap](docs/product/roadmap.md)
· [Plugins and credits](docs/en/guides/plugins.md)

---

## Contributing and Branch Protection

Open a pull request from your fork targeting `main`. See the
[contributing guide](CONTRIBUTING.md) for the checks to run before
submitting.

Found a bug or have an idea? [Open an issue][issues] using the contribution
forms. See [how to participate](docs/maintainers/community.md).

---

## 📄 License

Distributed under the [MIT license](LICENSE).
Installation includes the kit license in `.pbai4devs/LICENSE` and preserves
your project's license and files.

[clients]: .pbai4devs/COMPATIBILIDADE.md
[release]: https://github.com/pathbit/AgentDevKit/releases/latest
[github-releases]: https://github.com/pathbit/AgentDevKit/releases
[npm-source-options]: https://docs.npmjs.com/cli/v12/commands/npm-install/#allow-remote
[npm-package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[npm-badge]: https://img.shields.io/npm/v/%40pathbit%2Fagentdevkit
[license-badge]: https://img.shields.io/badge/license-MIT-blue
[tests]: docs/en/guides/tools-and-testing.md
[cli]: docs/en/guides/cli.md
[help]: docs/en/guides/troubleshooting.md
[issues]: https://github.com/pathbit/AgentDevKit/issues/new/choose
[packages]: docs/maintainers/packages.md
[package-managers]: docs/en/guides/installation.md#pnpm-and-yarn
[prerequisites]: docs/en/guides/prerequisites.md
[node-download]: https://nodejs.org/en/download
[git-download]: https://git-scm.com/install/
[install]: docs/en/guides/installation.md
[preview]: docs/en/guides/installation.md#simulate-on-an-existing-project
[update]: docs/en/guides/installation.md#update-and-choose-agents
[shared-setup]: docs/en/guides/installation.md#recreate-the-agent-setup-from-git
[workflow]: docs/en/guides/workflow.md
[plugins]: docs/en/guides/plugins.md
[comparison]: docs/en/guides/comparacao.md

[reading-pt]: README.md
[reading-en]: README.en.md
[reading-es]: README.es.md

---

Developed with ❤️ by [Pathbit](https://www.pathbit.com.br/)
