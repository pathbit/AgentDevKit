---
description: "Preparing the tools and choosing real checks."
language: en
---

# Tools and tests

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The kit ships definitions and automations. Installing the kit does not install
every tool or choose the application's stack. See the [catalog][tools].

## Runtime and preparation

The core uses Node.js 24+ with npm; the full rule and the installation for each
system are in the [prerequisites](prerequisites.md).

To prepare only the runtime from the hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.mjs --runtime-only
```

The same JavaScript serves the supported systems. There is no PowerShell,
SH or Bash bootstrap in the kit. The native `tar` executable is used without a
shell to extract the official archive after its SHA-256 is checked. See the
[bootstrap guide][bootstrap].

To prepare a tool from the catalog, see the [plugins guide][plugins].
If you need to prepare a group of tools, run this from the hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/SCRIPT.mjs setup
```

`setup` reuses healthy installations and checks the compatible ones. A name
or a group limits the selection. Tools that require explicit selection, such as
those in the `workflow` group, need an explicit ID or group. `check`, `info`
and `run` operate on the available installation. Downloads, caches and receipts
stay local and ignored.
The manager refuses symbolic links in the paths it writes or uses as local
state; the update does not follow such links out of the installation.

Through the CLI, `tools setup base` limits the preparation to browser and lint.
Installing the CLIs does not install browsers or FFmpeg and does not grant
desktop permissions.

## Choose the proof

| Change | Verification |
| --- | --- |
| Logic or API | Tests and assertions on the result. |
| Web flow | Real browser, actions and visible result. |
| Desktop application | Open the application and run the flow. |
| Visual document | Render or open the artifact and inspect it. |
| Generator and Git | Install, synchronize and compare files/index. |

Use [verificar-trabalho][verify] to link acceptance criteria to proofs. Web can
use [agent-browser][browser] or the Playwright connector; desktop can use
[agent-desktop][desktop]. Check the console, the network, permissions and real
effects. A capture on its own does not demonstrate that everything works.

Record the environment, commands and results per criterion, including failures
and checks that were not run.

## Check AgentDevKit

In the checkout, `npm test` checks the product; `npm run test:infra` checks the
shared automations; `npm run check` validates the sources. The
[CI](../../maintainers/maintenance.md)
(in Portuguese) profiles avoid repeating the full suite
on every system.

The product's tests are in `tests/`, at the root. The shared tests
are in `scripts/<name>/tests/` inside the hub and are not installed in
projects. In an application that receives the kit, the test code follows the
directories agreed for that project.

The [maturity matrix][matrix] uses eight synthetic projects. It proves the
kit's contracts; it does not approve a real product or certify every
application. The simulated verdicts in that matrix do not replace independent
review. Use `npm run examples` to generate examples for inspection.
`npm run test:examples` creates new temporary copies and runs the scenarios.
The [examples guide][examples] explains each scenario; the
[development guide](../../maintainers/development.md)
(in Portuguese) gathers the repository's
checks.

## Keep the results

Commit test code and fixtures. Keep reports, captures, videos,
downloads and Playwright output in paths ignored by the project and check with
`git check-ignore -v -- <path>`. Record the result of each check and
close the delivery through the [review][review].

[Wiki](../README.md) · [Resources](resources.md)

[tools]: ../../../.pbai4devs/tools/README.md
[plugins]: plugins.md#look-up-and-install
[bootstrap]: ../../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md
[verify]: ../../../.pbai4devs/skills/projeto/verificar-trabalho/SKILL.md
[browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[desktop]: ../../../.pbai4devs/tools/agent-desktop/README.md
[matrix]: ../../../.pbai4devs/scripts/testar-maturidade/README.md
[review]: ../../../.pbai4devs/commands/revisar-entrega/COMMAND.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-pt]: ../../guides/tools-and-testing.md
[reading-en]: tools-and-testing.md
[reading-es]: ../../es/guides/tools-and-testing.md
