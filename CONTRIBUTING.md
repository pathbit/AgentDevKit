---
description: How to develop, check, and document AgentDevKit.
---

# Contributing

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Use [issues][issues] for bugs and proposals. Describe the context, the version,
and the necessary steps, removing secrets and private data.

## Prepare the checkout

Install [Git][git-download] and [Node.js 24+ with npm][runtime]. At the root of
the checkout, use the repository's `package-lock.json` with `npm ci`.

```console
git clone https://github.com/pathbit/AgentDevKit.git
cd AgentDevKit
npm ci --ignore-scripts
npm run check
```

The checkout contains sources. Run `npm run examples` to explore the agents in a
temporary folder outside Git, which the command reports. To choose an ignored
local destination, see the guide in
[`examples/`](https://github.com/pathbit/AgentDevKit/blob/main/examples/README.md).

The `main` branch receives the changes and is the source of releases. Open pull
requests from your fork to `main`. The [maintenance guide][release] explains
publishing.

## Choose the source of the change

| Change | Source |
| --- | --- |
| CLI and installation | `src/` and `bin/` |
| Client layout | `.pbai4devs/templates/clients/` |
| Skills, rules, and commands | Their folders in `.pbai4devs/` |
| Shared automation | `.pbai4devs/scripts/` |
| CI and publishing | `scripts/release/` and GitHub workflows |
| Product tests | `tests/` |
| Usage examples | `examples/` and the shared generator |
| Help and examples | `docs/` and the resource README |

Read the [source code guide][source] and the [design](docs/product/design.md).
Modify sources and templates, not catalogs, state, or client files.

Every document, the kit included, exists in English, Portuguese and Spanish;
see [languages](docs/maintainers/languages.md). To improve a guide, find its three
versions through the language switcher.
Document what to install, where to download it, in which folder to run the
command, and what result to expect. Run the example in a test folder. Keep the
same prerequisites, commands, and results in PT-BR, English, and Spanish.

## Check and submit

For Markdown-only changes, start with `npm run check`. It checks the kit
structure, the links and the
[language of the files](docs/maintainers/languages.md). For code changes, also
follow the test routine below.

```console
npm test
npm run test:infra
npm run check
```

Choose extra checks according to the impact of the change. Installation requires
new and existing projects; Git requires preserving the index and the files;
distribution requires the real package. See [tests][tests].
The [development guide][source] explains how to include Markdown lint.

Keep tests and fixtures versioned. Reports, captures, downloads, pointers, and
local preferences stay ignored. Review the diff before submitting and confirm it
contains only sources and intentional changes.

Update the documentation and use the [delivery review][review] to gather
criteria, evidence, and independent review. The PR should explain the problem,
the solution, and the validation. Follow the [Git rules][git].
[Publishing][release] reuses the artifact approved by `main` CI. The same
tarball goes to [public npm and GitHub Packages][package], with the workflow's
authentication. Keep tokens out of the code and out of the versioned `.npmrc`.

[Wiki](docs/README.md) · [MIT License](LICENSE)

[runtime]: docs/guides/prerequisites.md
[git-download]: https://git-scm.com/install/
[issues]: https://github.com/pathbit/AgentDevKit/issues
[source]: docs/maintainers/development.md
[tests]: docs/guides/tools-and-testing.md
[review]: .pbai4devs/commands/review-delivery/COMMAND.md
[git]: .pbai4devs/rules/git/RULE.md
[release]: docs/maintainers/maintenance.md
[package]: docs/maintainers/packages.md

[reading-en]: CONTRIBUTING.md
[reading-pt]: docs/pt-BR/CONTRIBUTING.md
[reading-es]: docs/es/CONTRIBUTING.md
