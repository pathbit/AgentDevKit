---
description: "Compare planning, delivery and context approaches for coding agents."
language: en
---

# Compare tools for development with agents

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Compare the functions your team needs to plan, implement, verify and keep the
project's context. Each tool has its own workflow, and you can combine options
that play different roles in the same repository.

## Feature matrix

**✓** Documented function · **✓\*** Documented function with additional
configuration · **—** Equivalent not confirmed in the sources consulted.

The marks compare capabilities. The scope, the commands and the guarantees of
each implementation are in the notes below the tables.

### Plan and deliver

<!-- markdownlint-disable MD013 -->

| Feature | AgentDevKit | BMad Method | OpenSpec | GitHub Spec Kit | `tlc-spec-lean` | `tlc-spec-driven` | dotcontext |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Adoption in an existing repository | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Specification or plan with acceptance criteria | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓\* |
| Tasks or stories in an artifact of their own | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓\* |
| Implementation guided by the plan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓\* |
| Verification of the implementation against what was planned | ✓ | ✓ | ✓\* | ✓ | ✓ | ✓ | ✓\* |
| Criteria and evidence recorded in the verification | ✓ | ✓ | ✓\* | ✓ | ✓ | ✓ | ✓\* |
| Review of the delivery in another session or by another agent | ✓ | ✓ | — | — | ✓ | ✓ | — |
| Check of the reviewed content against the diff of a commit or fast-forward merge | ✓ | — | — | — | — | — | — |
| PRD and technical design in stages of their own | ✓ | ✓ | — | — | — | — | — |
| Survey of the code to document an existing system | ✓ | ✓ | — | — | — | — | ✓\* |
| Guidance in the terminal on the next action or artifact | ✓ | ✓ | ✓ | ✓\* | — | — | ✓ |
| Update of the current specs when archiving changes as deltas | ✓\* | — | ✓ | — | — | — | — |
| Starting or advancing the workflow through an MCP server | ✓\* | — | — | — | — | — | ✓ |

<!-- markdownlint-enable MD013 -->

AgentDevKit records the independent verdict, the result per criterion and
the references to the proofs. The `review-delivery` command can seal the
reviewed content and check the diff of the commit or of a fast-forward merge.
BMad guides the review in a new session. `tlc-spec-lean` organizes the slices
in the plan and `tlc-spec-driven` provides for a tasks file in the formal
workflow.
[Review in AgentDevKit][review] · [Review in BMad][bmad-review] ·
[Lean][tlc-lean] · [Spec Driven][tlc-driven]

OpenSpec 2 offers `openspec-verify-change` in the custom profile. In
GitHub Spec Kit, `speckit-converge` compares evidence and artifacts. Install
the `speckit` workflow to follow its execution through the CLI.
[OpenSpec skills][openspec-skills] · [Convergence][speckit-verify] ·
[Spec Kit workflows][speckit-workflows]

AgentDevKit offers both functions through optional plugins. The
`openspec` plugin uses the OpenSpec engine to apply deltas and archive the
change in `openspec/`. The `dotcontext-mcp` plugin uses the dotcontext server
to start or advance PREVC. Each engine applies its own criteria. Use
`next --integrations` to locate the recognized artifacts in the project.
[Plugins](plugins.md) · [Archiving in OpenSpec][openspec-cli] ·
[Evidence in dotcontext][dotcontext-evidence]

### Configure and maintain the project

<!-- markdownlint-disable MD013 -->

| Feature | AgentDevKit | BMad Method | OpenSpec | GitHub Spec Kit | `tlc-spec-lean` | `tlc-spec-driven` | dotcontext |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Installation or integration with multiple AI clients | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Shared structure without installing files for individual clients | ✓ | — | ✓ | ✓ | — | — | — |
| Selection of clients or targets adjustable after installation | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Synchronization of the project's own instructions between AI clients | ✓ | — | — | — | — | — | ✓ |
| Preview without writing for updating or configuring clients | ✓ | — | ✓ | — | — | — | ✓ |
| Diagnosis of the managed files and of the installed configuration | ✓ | ✓ | — | ✓ | — | — | ✓ |
| Protection of local changes to managed files during an update | ✓ | — | — | ✓ | — | — | — |
| Preservation of the Git index when configuring and synchronizing | ✓ | — | — | — | — | — | — |
| Recovery from problems in the installation or update cycle | ✓ | — | — | ✓ | — | — | — |
| Lookup in a catalog of optional modules, extensions or skills | ✓ | ✓ | — | ✓ | ✓ | ✓ | — |
| Selective installation of optional modules, extensions or skills | ✓ | ✓ | — | ✓ | ✓ | ✓ | — |
| Check of local tools from the terminal | ✓ | — | — | ✓ | — | — | — |

<!-- markdownlint-enable MD013 -->

- **Configuration and versioning.** AgentDevKit saves the selection in
  `.pbai4devs/state/agentdevkit.json` and uses that selection in `sync`. Use
  `agents add <ids>` and `agents remove <ids>` to change the clients
  individually. The `none` selection keeps `.pbai4devs` and `AGENTS.md` without
  configuring a specific client. Commit the shared sources and handle
  the generated pointers as the installation guide says. OpenSpec offers
  `init --tools none` and lets you repeat `init` to add clients.
  Spec Kit records the installed integrations and offers `--integration none`.
  [AgentDevKit CLI][cli] · [Installation and Git][install-guide] ·
  [OpenSpec setup][openspec-setup] ·
  [Spec Kit integrations][speckit-integrations] ·
  [Spec Kit `none` mode][speckit-none]
- **Selection and diagnosis.** AgentDevKit uses `--dry-run` for the preview,
  `doctor` for the diagnosis and `sync --check` to check the synchronization
  without writing. OpenSpec also offers `update --dry-run`. The BMad guide
  documents `bmad status` in the v7 preview and the selection of clients when
  installing modules. Tech Leads Club configures the targets when installing
  individual skills. dotcontext uses presets per export, has a preview of the
  MCP configuration and offers a diagnosis of the Codex hooks. Each check
  has the scope of the operation that the tool describes.
  [AgentDevKit CLI][cli] · [OpenSpec CLI][openspec-cli] ·
  [BMad installation][bmad-install] · [TLC catalog][tlc-catalog] ·
  [dotcontext CLI][dotcontext-cli]
- **Preservation and recovery.** AgentDevKit preserves the Git index,
  flags conflicts with your own content and lets you look at the journal and
  the backup of a pending operation through `recovery`. Review the state and
  the backup before using `recovery resolve`. Spec Kit uses manifests to detect
  changes, to block updates of changed integrations without `--force` and to
  roll back failures of the operation itself, with snapshots in certain
  conflicts. OpenSpec 2 preserves changes in the old paths during the migration
  and warns that the update replaces direct edits to skills in
  `.agents/skills`. Recovery of dotcontext sessions belongs to the workflow.
  [Preservation and recovery in AgentDevKit][install-guide] ·
  [Spec Kit integration cycle][speckit-integrations] ·
  [OpenSpec 2 migration][openspec-upgrade] ·
  [dotcontext runtime][dotcontext-runtime]
- **Optional items.** `plugins list` and `plugins info` look up the external
  tools and skills recognized by AgentDevKit. `plugins install` and
  `plugins check` act on the selected items, with the corresponding
  managers. `tools check` verifies auxiliary tools, while
  `specify check` verifies executables required by the Spec Kit integrations.
  The BMad catalog offers modules such as Test Architect. Spec Kit offers
  extensions with search and installation, and Tech Leads Club uses one catalog
  shared by the two skills in the table. `dotcontext admin skill list` lists
  the skills of the context, which `admin skill export` exports to the clients.
  [AgentDevKit CLI][cli] · [BMad modules][bmad-modules] ·
  [Spec Kit extensions][speckit-extensions] ·
  [Spec Kit CLI][speckit-core] · [TLC catalog][tlc-catalog] ·
  [dotcontext CLI][dotcontext-cli]

## When to consider each option

| Approach | When to consider it | Highlights |
| --- | --- | --- |
| **AgentDevKit** | Sharing instructions between agent clients and guiding adoption in new or existing projects. | Common source in `.pbai4devs`, selective configuration, local survey and review of the delivery by criteria and proofs. [CLI][cli] · [Workflow][workflow-guide] |
| **BMad Method** | Exploring ideas and organizing discovery, planning and development. | Skills with entry points of their own for each activity. [Official documentation][bmad] |
| **OpenSpec** | Organizing the work by change and keeping the current specs. | Proposals, specs, design and tasks organized from proposal to archiving. [Overview][openspec] |
| **GitHub Spec Kit** | Specifying, planning and breaking down the work by feature. | Commands to go from specification to implementation and an adoption guide that starts from the architecture and the tests of an existing project. [Project][speckit] · [Existing projects][speckit-existing] |
| **Tech Leads Club `tlc-spec-lean`** | Using a short plan with verifiable criteria. | Plan reviewed by a person, checks tied to the criteria and review by another agent. [Official skill][tlc-lean] |
| **Tech Leads Club `tlc-spec-driven`** | Detailing tasks, dependencies and verification points. | Specification, design and tasks according to the scope, with execution and verification stages. [Official skill][tlc-driven] |
| **dotcontext**, by Vinicius Lana (Vini Lana) | Keeping persistent context and following the execution across agents. | Context in `.context/`, PREVC workflow, MCP server and optional hooks for compatible clients. The project was previously published as `@ai-coders/context`. [Project README][dotcontext] |

## How to check in your project

In the AI client, use the syntax available for the installed integration.

- **AgentDevKit**. Compare the guidance from `npx @pathbit/agentdevkit next`
  with the inventory from `npx @pathbit/agentdevkit document --markdown`.
  In a project with the kit installed, `sync --check` checks the
  synchronization.
  [CLI][cli] · [Documentation of existing systems][legacy] ·
  [Supported clients][compatibility]
- **BMad Method**. Use `bmad` in the AI client to look up the next stage.
  If you use the ticket tree, `tickets.py next` shows the work queue
  in the terminal. To investigate existing code, see `bmad-deep-recon`.
  [Existing project][bmad-existing] · [Planning][bmad-plan] ·
  [Ticket tree][bmad-tickets]
- **OpenSpec**. After creating a change with the `openspec-propose` skill, check
  `openspec status --change <id>` in the terminal. Compare the files of the
  change with the current specs to see what archiving incorporates.
  [CLI][openspec-cli] · [Structure and deltas][openspec-concepts]
- **GitHub Spec Kit**. Follow the workflow from `/speckit-specify` to
  `/speckit-implement` and check `spec.md`, `plan.md` and `tasks.md`.
  Use `/speckit-converge` to look for differences between the code and those
  artifacts. For a workflow started through the CLI, check
  `specify workflow status <run_id>`.
  [Quick start][speckit-quickstart] · [Workflows][speckit-workflows]
- **Tech Leads Club**. See how `tlc-spec-lean` organizes the slices and the
  criteria in `plan.md` and triggers a review by another agent.
  In `tlc-spec-driven`, see the `tasks.md` of the formal workflow and the link
  between criteria, checks and proofs.
  [Lean][tlc-lean] · [Spec Driven][tlc-driven] ·
  [Supported clients][tlc-catalog]
- **dotcontext**. See the plans and context persisted in `.context/`.
  With the CLI installed, `dotcontext admin workflow guide` presents the
  PREVC guidance in the terminal. See also the configuration for
  exporting instructions and for MCP integration.
  [Project README][dotcontext] · [Release notes][dotcontext-releases]

## Adopt only what you use

Look up the workflows recognized in the project before or after installing the
kit:

```console
npx @pathbit/agentdevkit next --integrations
```

The lookup uses local files and folders to point to references and documents
that you can make use of. Use `--intent product` or `--intent run` to state
your goal and `--json` for structured output. When it finds signs of them in
the project, `next` suggests this lookup and keeps the main guidance.
The project's approvals remain valid.

If the project already has reviewed specs or decisions, start with them. Choose
one source for the acceptance criteria of each delivery and record where the
proofs are kept. This lets you keep, for example, the specs in OpenSpec and use
AgentDevKit for the local preparation and the shared instructions.

In an existing project, first look at the plan with `init --dry-run` and limit
the AgentDevKit pointers with `--agents`. Install and configure each
external tool in a separate action, following its documentation when
it uses the same clients or paths.
[AgentDevKit installation][install-guide]

[cli]: cli.md
[workflow-guide]: workflow.md
[install-guide]: installation.md
[legacy]: documentation.md#document-a-system-in-use
[compatibility]: ../../.pbai4devs/COMPATIBILITY.md
[review]: ../../.pbai4devs/commands/review-delivery/COMMAND.md
[bmad]: https://docs.bmad-method.org/
[bmad-existing]: https://docs.bmad-method.org/scenarios/change-an-existing-codebase/
[bmad-install]: https://docs.bmad-method.org/start/install-bmad/
[bmad-modules]: https://docs.bmad-method.org/customize/add-modules/
[bmad-plan]: https://docs.bmad-method.org/scenarios/plan-a-feature-as-a-team/
[bmad-review]: https://docs.bmad-method.org/build/review-a-change/
[bmad-tickets]: https://docs.bmad-method.org/reference/ticket-tree/#what-is-ready
[openspec]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/start/overview.md
[openspec-cli]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/reference/cli.md
[openspec-concepts]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/guides/concepts.md
[openspec-setup]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/start/setup.md
[openspec-skills]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/reference/skills.md
[openspec-upgrade]: https://github.com/Fission-AI/OpenSpec/releases/tag/v2.0.0
[speckit]: https://github.com/github/spec-kit
[speckit-core]: https://github.github.com/spec-kit/overview/core.html#check-installed-tools
[speckit-existing]: https://github.github.com/spec-kit/how-to/existing-projects.html
[speckit-extensions]: https://github.github.com/spec-kit/extensions/cli.html
[speckit-integrations]: https://github.github.com/spec-kit/integrations/cli.html
[speckit-none]: https://github.github.com/spec-kit/integrations/none.html
[speckit-quickstart]: https://github.github.com/spec-kit/quickstart
[speckit-verify]: https://github.github.com/spec-kit/reference/agentic-sdd.html
[speckit-workflows]: https://github.github.com/spec-kit/workflows/overview.html
[tlc-lean]: https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28development%29/tlc-spec-lean/SKILL.md
[tlc-driven]: https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28development%29/tlc-spec-driven/SKILL.md
[tlc-catalog]: https://github.com/tech-leads-club/agent-skills#-supported-agents
[dotcontext]: https://github.com/vinilana/dotcontext#what-dotcontext-is
[dotcontext-cli]: https://github.com/vinilana/dotcontext#cli-reference
[dotcontext-evidence]: https://github.com/vinilana/dotcontext#executable-evidence
[dotcontext-releases]: https://github.com/vinilana/dotcontext/releases
[dotcontext-runtime]: https://github.com/vinilana/dotcontext#harness-runtime

[reading-en]: comparison.md
[reading-pt]: ../pt-BR/guides/comparison.md
[reading-es]: ../es/guides/comparison.md
