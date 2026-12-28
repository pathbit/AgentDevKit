---
description: Initial inventory of the AgentDevKit configuration.
preparation: done
technical_setup: done
local_environment:
  compose: infra/compose/compose.local.yml
  port: null
  host: null
  tools: .pbai4devs/tools/
documents:
  readme: README.md
  contributing: CONTRIBUTING.md
  changelog: CHANGELOG.md
  security: docs/guides/security.md
  adrs: null
  prd: docs/product/prd.md
  ux_ui: docs/product/ux-ui.md
  design: docs/product/design.md
  roadmap: docs/product/roadmap.md
  releases: null
  specs: docs/specs
  tasks: docs/tasks
---

# Project configuration

## Inventory

The PRD, the CLI experience and the existing design are recorded as approved.
The roadmap and the spec index record the work and its audits. This inventory
does not prove that each criterion is implemented. A local inspection with
`inspect-project` identified the existing documents; its results have to be
recorded again as shareable evidence.

## Preparation and technical setup

- Preparation and technical setup were checked in the local environment described
  below. Completing them does not certify that the product has no defects.
- The project is a Node.js CLI; no server, port or persistent service was found.
  The registered Compose file runs the CLI and exits.
- Prerequisites, tools, build and the basic flow were verified in the environment
  used; the platform limits and the pending tests are real.
- Reconcile the historical rollback criteria with the evolution of recovery
  before treating it as ready to implement.

## Local preparation evidence

On November 15, 2026 the diagnosis identified macOS ARM64, Node `26.13.0`, npm
`11.20.0`, Git available and Docker/Compose with a reachable daemon. `setup all`
installed or reused the 11 compatible tools and confirmed their versions; the
later diagnosis reported no missing tools. The local evidence is in
`.agent-tests/preparacao-recuperacao-o83wpC/`.

The tool manager test passed 115 cases. The seven functional proofs of the
Vercel tools passed with fixtures; they run no browser, product, proxy, TLS or
video recording. The local report is at
`.agent-tests/vercel-labs/smoke-vKkYOM/REPORT.json`.

Six strict recovery tests failed when they reproduced the loss of human
replacements in the installer and in sync, also after an update in the
installer. A seventh one found mutating calls after the failure. These proofs
reproduce product defects, not the unavailability of Docker or of the runtime.
They prevent declaring recovery safe or approving a release. The historical
rollback contract still has to be reconciled.

A fixture with synthetic human content confirmed that a backup can be visible to
Git when the project does not ignore it; the index and the ignore rules stayed
intact. The guides now say to check visibility before adding files to Git.

A temporary Compose proof ran the local candidate package `0.0.30` on Node 24,
without network, over a synthetic existing project. The six operations kept the
human files and the watched Git files. This does not prove concurrent recovery,
Windows or a permanent project configuration.

On November 15, 2026, before the permanent configuration,
`inspect-project --check` reported that `infra/compose/compose.local.yml`,
`.dockerignore` and `Makefile` were missing and returned an incomplete contract.
The document inventory finished without warnings or truncation. The local report
is at `.agent-tests/revisao-recuperacao-2a5Fou/inventario.json`. The application
is a short-running CLI, with no server or port.

Compose, `.dockerignore` and `Makefile` were added. The diagnosis, `make setup`,
`make up` and `make lint` passed on macOS; the CLI ran in the Linux Node 24
container, without network. The build passed on a temporary copy; the earlier
`0.0.30` artifact was preserved. The Docker context proof confirmed seven files
kept and 37 excluded in a synthetic fixture. After these adjustments,
`inspect-project --check` recorded a complete structural contract. The reviews
found risks in the direct build and in recovery; the findings stay open and
prevent declaring the delivery complete.

Before the targeted permission fix, `make test` ended with 658 passes, one
skipped NTFS proof and eight TODOs. The permission reproduction passed after the
fix on macOS and Linux; at the time, seven recovery TODOs did not run their
fixtures in the default suite and failed in strict mode. Today there are eleven
portable cases pending after adding the concurrent update in sync and the
cleanup after publication, two more cases of concurrent backup, four of metadata
and six of file protection on macOS, and three of xattr on Linux. The six new
proofs verify the refusal for an ACL or immutable flag in the observed state; the
update uses synthetic legacy content. The earlier default suite does not prove
the fix. Logs are in `.agent-tests/configuracao-cli-8AkUjb/`.
