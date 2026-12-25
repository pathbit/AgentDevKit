# AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]
· [Package on npmjs][npm-package] · [GitHub releases][github-releases]

[![npm][npm-badge]][npm-package] [![MIT][license-badge]](LICENSE)

AgentDevKit installs one set of instructions, skills and commands for coding
agents in `.pbai4devs` and generates the references for the clients you use:
[Codex, Claude, Cursor, Copilot, OpenCode and others][clients].

## Quick start

Requires [Node.js 24+ with npm][prerequisites]. In the project folder:

```console
npx --yes @pathbit/agentdevkit@latest init --lang en --purpose agents
```

Mark the agents with **Space** and confirm with **Enter**. The kit creates
`.pbai4devs/` and `AGENTS.md` in the root, plus the folders of the chosen
clients. Without a menu (automation or a plain terminal), pass the IDs:

```console
npx @pathbit/agentdevkit init --lang en --agents codex,claude --dry-run
npx @pathbit/agentdevkit init --lang en --agents codex,claude
```

Open the project in your coding agent and ask:

> Read AGENTS.md and the README. Show the project commands and propose a
> first step. For now, only read the files.

[Other ways to install][install]: pnpm, Yarn, a fixed version and GitHub.

## After installing

| I want to… | Run in the terminal |
| --- | --- |
| Check the installation | `npx @pathbit/agentdevkit doctor` |
| Change the agents | `npx @pathbit/agentdevkit agents --select` |
| See the next step | `npx @pathbit/agentdevkit next` |
| Run an existing application | `npx @pathbit/agentdevkit next --intent run` |
| Document the system | `npx @pathbit/agentdevkit document` |
| Preview a kit update | `npx @pathbit/agentdevkit@latest update --dry-run` |

## Documentation

- [Installation and update][install] · [Prerequisites][prerequisites]
- [Workflow][workflow] · [CLI reference][cli]
- [Troubleshooting][help] · [Supported clients][clients]
- [All guides](docs/en/README.md) · [Changelog](CHANGELOG.md)

## Develop this repository

```console
npm ci --ignore-scripts
npm run check
npm test
```

See [Contributing](CONTRIBUTING.md) and the
[development guide](docs/maintainers/development.md), both in Portuguese.

---

## Contributing and Branch Protection

Open a pull request from your fork targeting `main`. See the
[contributing guide](CONTRIBUTING.md) for the checks to run before
submitting.

Found a bug or have an idea? [Open an issue][issues] using the contribution
forms. See [how to participate](docs/maintainers/community.md) (in Portuguese).

---

## 📄 License

Distributed under the [MIT license](LICENSE).
Installation includes the kit license in `.pbai4devs/LICENSE` and preserves
your project's license and files.

[cli]: docs/en/guides/cli.md
[help]: docs/en/guides/troubleshooting.md
[install]: docs/en/guides/installation.md
[prerequisites]: docs/en/guides/prerequisites.md
[clients]: .pbai4devs/COMPATIBILIDADE.md
[workflow]: docs/en/guides/workflow.md
[issues]: https://github.com/pathbit/AgentDevKit/issues/new/choose
[github-releases]: https://github.com/pathbit/AgentDevKit/releases
[npm-package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[npm-badge]: https://img.shields.io/npm/v/%40pathbit%2Fagentdevkit
[license-badge]: https://img.shields.io/badge/license-MIT-blue

[reading-pt]: README.md
[reading-en]: README.en.md
[reading-es]: README.es.md

---

Developed with ❤️ by [Pathbit](https://www.pathbit.com.br/)
