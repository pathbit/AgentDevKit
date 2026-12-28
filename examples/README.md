---
description: Local examples of the agents and of the stages of a project.
---

# Examples

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Installation in synthetic projects

These recipes use Git, Node.js 24+, and a local tarball created from the current
copy of AgentDevKit. They are offline: with Node.js 18 to 23 the CLI would try to
download Node.js 24; see the
[prerequisites](../docs/guides/prerequisites.md).

Use temporary directories outside any Git repository and a POSIX shell; do not
run the recipes in a real project. They show installation and the query for the
next step, without simulating product approval. They were checked on macOS;
running them on Windows with Git Bash has not been validated yet.

Whenever a recipe asks for a temporary folder, run the command below and use the
printed path. Each run creates a new folder in the system temporary directory:

```sh
node -e "const f=require('node:fs'),o=require('node:os'),p=require('node:path');console.log(f.mkdtempSync(p.join(o.tmpdir(),'adk-')))"
```

At the root of AgentDevKit, create a temporary folder for the package and
generate the tarball in it:

```sh
npm pack --offline --ignore-scripts --pack-destination "<package-folder>"
```

Replace `<local-package.tgz>` below with the absolute path of the generated file.
The tarball may contain local changes not yet published; these recipes do not
prove the behavior of the published version. Offline mode limits npm, but does
not stop network access by other processes. For the public installation, see the
[installation guide](../docs/guides/installation.md).

### New project

Create another temporary folder and confirm that it is outside any Git
repository before initializing it:

```sh
cd "<new-project-folder>"
git init
npm exec --offline --yes --package "<local-package.tgz>" -- \
  agentdevkit init --agents codex,claude --lang en --yes
npm exec --offline --yes --package "<local-package.tgz>" -- \
  agentdevkit next --intent product --lang en --json
```

Look up the skill given in the `next` field and answer the questions to prepare
the project and define the product. Installation does not create a PRD or approve
decisions.

### Existing project

Create another temporary folder, confirm that it is outside any Git repository,
enter it, and generate only the fictitious files:

```sh
cd "<existing-project-folder>"
git init
node -e "const f=require('node:fs');\
f.mkdirSync('.claude');\
f.writeFileSync('AGENTS.md',\
'# Existing instructions\n\nPreserved synthetic rule.\n');\
f.writeFileSync('.claude/settings.json',\
JSON.stringify({env:{EXAMPLE:'local'}},null,2)+'\n');\
f.writeFileSync('.gitignore','project-cache/\n');\
f.writeFileSync('example.txt','staged content\n')"
git add -- example.txt
git diff --cached -- example.txt
npm exec --offline --yes --package "<local-package.tgz>" -- \
  agentdevkit init --agents codex,claude --lang en --yes
npm exec --offline --yes --package "<local-package.tgz>" -- \
  agentdevkit next --intent run --lang en --json
git diff --cached -- example.txt
```

Check `AGENTS.md`, `.claude/settings.json`, and `.gitignore` in the synthetic
folder and compare the two outputs of `git diff --cached`. The human guidance
must still be present, even if the kit adds a block to `AGENTS.md`; the other
configurations and the staged content must be preserved. Use the skill given in
`next` for the pending stage and, when preparing to run an existing project,
follow `prepare-dev`.

The commands generate new folders and do not remove earlier examples. The
application code and the data of these projects are fictitious and are not part
of the AgentDevKit Git.

## Two projects from scratch, with three specs

The examples create an in-memory task HTTP API and a terminal calculator. Each
project receives a PRD, UX decision, design, and roadmap; then each of the three
specs is written, implemented, and tested in sequence.
They are teaching products: approvals and review are simulated and do not replace
decisions or human review in a real project.

At the root of this repository, with Git, network, and Node.js 24+ with npm:

```sh
node tests/example-workflows.mjs
```

The command installs the public version of `@pathbit/agentdevkit` given in the
`package.json` of this repository, with the Codex, Claude, and Copilot clients,
in two new Git projects. It creates an exclusive folder in the system temporary
directory, outside Git, reports the path of the report, and does not delete
earlier folders. To test another published version, pass the version number as an
argument.

To validate a local tarball without querying the npm registry, use
`node tests/example-workflows.mjs 0.0.30 --tarball /path/package.tgz`.
Give the exact version of the tarball; without a version, it uses the one in
`package.json`.
npm offline mode does not block the network for other processes. `--output`
accepts a new folder with an existing parent, outside Git or in `tmp/`, `temp/`,
`.agent-tests/`, and `examples/generated/` of the source, as long as it is
ignored and has no staged files. `git add -f` or concurrent changes to the ignore
rules may put the examples under version control.

1. Open `REPORT.json` in the reported folder and choose `api-tasks` or
   `cli-calculator`.
2. Read `docs/PRD.md`, `docs/UX.md`, `docs/DESIGN.md`, and `docs/ROADMAP.md`.
3. Read `docs/specs/01/SPEC.md`, `02/SPEC.md`, and `03/SPEC.md`; the tests of
   each stage are in `tests/` and the results in `.agent-tests/`.
4. Inside the chosen project, run `node --test tests/*.test.mjs`. For the
   calculator, try `node src/calc.mjs sum 2 3` and
   `node src/calc.mjs mean 2 4`.

The API is exercised on a temporary local port by the tests; it does not persist
data and is not a production-ready service. The generator code is versioned; by
default, projects, caches, and reports stay outside the AgentDevKit checkout.

### Reproduce manually with an agent

Create a temporary folder, confirm that it does not belong to a Git repository,
enter it, and run:

```sh
git init
npm init -y
npx --yes @pathbit/agentdevkit init --agents codex,claude,copilot --lang en --yes
```

In the chosen agent, run the stages and answer the questions before moving on:

1. Ask for `configure-project`, then `create-prd`: define an API to create and
   list tasks in memory. Use `create-ux-ui` to justify the absence of a visual
   interface and `create-design-doc` to decide the technical design.
2. Ask for `manage-roadmap` to order three increments: API health, task creation,
   and task listing. Review the proposed decisions.
3. For each increment, ask for `create-spec`, answer the questions, and review
   the criteria. Ask for `implement-spec` and validate the tests before the next
   spec.
4. Compare your files and results with `api-tasks` in the automatic example.
   To repeat with the calculator, use the sum, mean, and input validation specs.

The decisions of the manual project are yours; the automatic generator uses
synthetic data.

## Maturity scenarios

At the root of AgentDevKit, with Node.js 24+ and Git:

```sh
npm run examples
npm run test:examples
```

The first command prepares eight projects; the second prepares and tests another
eight in a new temporary folder outside Git. Each command reports the path.
To run a single scenario:

```sh
npm run test:examples -- --case agents-only
```

The run folder, `<temporary folder>/agentdevkit-maturity-<id>/`, has `README.md`
(scenario index), `REPORT.json` (`prepared`, `passed`, or `failed`), and one
folder per scenario. Each scenario has `.pbai4devs/` and the pointers of the
clients selected in the source: `.claude`, `.codex`, `.cursor`, `.github`
(Copilot), and `.opencode`; with all clients, also `.agents`, `.zcode`,
`.kimi-code`, `.minimax`, `.mimocode`, and `.dsh`. The examples may copy
existing project configurations, such as `.vscode`. The generator templates and
assets are the versioned source.

| Scenario | Content |
| --- | --- |
| agents-only | Shared resources, without an application |
| discovery | Draft PRD |
| planned | Product and design defined, no code |
| initial-app | API with incomplete structure |
| configured-app | API, planning, and configuration |
| maintenance | Application with synthetic release history |
| legacy | Preexisting layout and configurations |
| monorepo | Two modules and paths with spaces |

Each run creates its own folder and preserves earlier projects and reports,
including human files added to them. An existing explicit destination is refused
before any change.

The tests exercise local scripts and APIs. Product approvals and gate opinions
are synthetic data; they do not prove human review, Docker, visual interface,
deployment, or other operating systems.

Details: [test maturity](../.pbai4devs/scripts/test-maturity/README.md).
To check installation on pinned public clones (`npm run test:oss`), see
[tests](../tests/README.md).

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
