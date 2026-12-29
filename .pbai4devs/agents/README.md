---
description: Purpose and creation of agent profiles.
---

# Agents

Each profile has one source in `<name>/AGENT.md`. Use `create-agent` when
a task needs a specialist. Define when to delegate, what input to supply,
what the agent may do and what it must return.

The [reviewer](reviewer/AGENT.md) reads the supplied changes and reports
findings by impact, with file, line and verification steps. Its Claude
profile allows `Read`, `Grep` and `Glob` and blocks shell access and edits.
Give it the diff or the files to inspect.

The 11 profiles keep Claude settings in the source header. The first
paragraph after the title gives the role, limits and expected result.
Claude receives that paragraph and a link to the detailed instructions.
Other clients use their own YAML files where available. Generic references
carry only `name` and `description` in the header.

New installations use the Markdown header. When updating a project that
recorded a separate `claude.yaml`, the kit refreshes an unmodified file
from the packaged header and restores a missing one. This keeps tool
limits in place even for an older, customized `AGENT.md`. A team's edited
YAML stays in place and takes priority over the Markdown header.

Check [compatibility](../COMPATIBILITY.md) for discovery support. If a
client cannot find a profile, ask it to read the source explicitly. Client
adapters live in `templates/clients/`.

| Profile | Delivers |
| --- | --- |
| [Planner](planner/AGENT.md) | Questions, scope, and a verifiable plan. |
| [Implementer](implementer/AGENT.md) | Code, tests, and documentation. |
| [Software architect](architect/AGENT.md) | Architecture decisions, contracts, and risks. |
| [Backend specialist](backend-specialist/AGENT.md) | Service implementation and contracts. |
| [Frontend specialist](frontend-specialist/AGENT.md) | Interface implementation and flows. |
| [QA engineer](qa-engineer/AGENT.md) | Test strategy, plus functional and adversarial proof. |
| [Performance analyst](performance-analyst/AGENT.md) | Comparable measurements and bottleneck investigation. |
| [Validator](validator/AGENT.md) | Actual result for each acceptance criterion. |
| [Security auditor](security-auditor/AGENT.md) | Triage and proof of controls. |
| [Documenter](documenter/AGENT.md) | Documents consistent with the delivery. |
| [Reviewer](reviewer/AGENT.md) | Independent opinion on the final state. |

The main agent shares context, assigns files to each task and gathers
results. If the client prevents nested delegation, return the next step
to the main agent.
See the [command catalog](../commands/README.md) to learn which flow
calls each role and which results it receives.

Grant only the tools each role needs. The planner reads files. Validators
can use a terminal to gather evidence and must leave sources untouched.
Terminal access does not isolate directories. Enforce boundaries with
environment permissions and a sandbox where needed.
