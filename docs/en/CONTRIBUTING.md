---
description: "How to develop, verify and document AgentDevKit."
language: en
---

# Contribute

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Use [Issues][issues] for bugs and proposals. Describe the context, version and
steps needed, removing secrets and private data.

## Preparing checkout

Install [Git][git-download] and [Node.js 24+ with npm][runtime]. From the
checkout root, use `npm ci` with the repository's `package-lock.json`.

```console
git clone https://github.com/pathbit/AgentDevKit.git
cd AgentDevKit
npm ci --ignore-scripts
npm run check
```

Run `npm run examples` to explore the generated files in a temporary folder
outside Git. The command prints the folder path. To choose an ignored local
destination, see the [examples guide](examples/README.md).

The `main` branch receives changes and is the source of releases. Open pull
requests from your fork targeting `main`. The [maintenance guide][release]
explains publication.

## Choose the origin of the change

| Change | Origin |
| --- | --- |
| CLI and installation | `src/` and `bin/` |
| Client layouts | `.pbai4devs/templates/clients/` |
| Skills, rules and commands | Corresponding folders in `.pbai4devs/` |
| Shared automation | `.pbai4devs/scripts/` |
| CI and publishing | `scripts/release/` and GitHub workflows |
| Product testing | `tests/` |
| Examples of use | `examples/` and shared generator |
| Help and examples | `docs/` and the resource README |

Read the [development guide][source] and the [design](product/design.md).
Make changes in the source files or templates that generate those resources.

When you improve a guide, use the language selector to find all three
versions. Show what to install, where to download it, which folder to run
the command in, and what to expect. Run the example in a test folder. Keep
prerequisites, commands, and results aligned across Brazilian Portuguese,
English, and Spanish.

## Check and send

For Markdown-only changes, start with `npm run check`. It checks the
kit's structure and links. For code changes, also run the tests below.

```console
npm test
npm run test:infra
npm run check
```

Choose additional checks based on the change. Test installation in new and
existing projects, verify that Git changes preserve the index and files, and
check the actual package for distribution changes. See [tests][tests] and the
[development guide][source] for the Markdown linter.

Track tests and fixtures in Git. Keep reports, screenshots, downloads, generated
references, and local preferences in ignored paths. Review the diff before
opening a pull request and check that it contains the intended changes.

Update the documentation and use the [delivery review][review] to record
acceptance criteria and evidence and get an independent review. Explain the
problem, solution, and validation in the PR. Follow the [Git rules][git].
The [publishing workflow][release] reuses the approved CI artifact from
`main` and publishes the same tarball to [npm and GitHub Packages][package]
using workflow authentication. Keep tokens out of tracked files.

[Wiki](README.md) · [License MIT](../../LICENSE)

[runtime]: guides/prerequisites.md
[git-download]: https://git-scm.com/install/
[issues]: https://github.com/pathbit/AgentDevKit/issues
[source]: maintainers/development.md
[tests]: guides/tools-and-testing.md
[review]: kit/commands/revisar-entrega/COMMAND.md
[git]: kit/rules/git/RULE.md
[release]: maintainers/maintenance.md
[package]: maintainers/packages.md

[reading-pt]: ../../CONTRIBUTING.md
[reading-en]: CONTRIBUTING.md
[reading-es]: ../es/CONTRIBUTING.md
