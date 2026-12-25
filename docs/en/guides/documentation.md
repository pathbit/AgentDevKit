---
description: "Evolve existing documents and create only what is missing."
language: en
---

# Documentation without losing context

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Use `document` to start a survey of a system and `atualizar-documentacao` to
review the documents affected by a delivery. The agent uses the inventory as
the starting point to read the sources and propose additions in the authorized
paths.

## Document a system in use

Look up the inventory right at the project root, even before installing the
kit. Use `--json` for automation and `--markdown` to get a draft.

```console
npx @pathbit/agentdevkit document
npx @pathbit/agentdevkit document --markdown
```

The local lookup gathers manifests, script names, samples of sources and
tests, infrastructure and documents. Use the result to choose the modules and
flows to read. With the kit installed, `next --intent document` points to the
[documentar-legado skill][legado].

In each relevant flow, start from a code entry point, follow the effects and
check the tests. Cite a file, line, symbol or test for the facts. Explain which
evidence supports each inference and which source can answer the open
questions. Judge what a static reading supports and record execution results
only when they were actually verified.

Use the [survey template][levantamento] to consolidate the analysis.
For authorized changes, add to the existing documents with
`atualizar-documentacao`. Use a design, an ADR or a SPEC when you need to
document, respectively, the architecture, a structural decision or an increment.
The survey remains a draft until the facts and the gaps are reviewed.

## Start with what exists

After installing the kit, ask your agent:

```text
Use atualizar-documentacao. First inventory and read the existing documents.
Propose additions per file, preserving content, names and decisions.
Organize with indexes and links; create only documents that are really missing.
```

The inventory can be looked up at the project root:

```console
node .pbai4devs/scripts/inspecionar-projeto/SCRIPT.mjs
```

In the inspector's JSON, `documentation.files` lists documents and their likely
roles, and `documentation.scan` reports the limits of the search. Read the
files before using their roles to decide. If `ARCHITECTURE.md` already
describes the system's design, keep that path.

## Plan the additions

| Situation | Action |
| --- | --- |
| The document is already sufficient | Keep it and record that there is no impact. |
| A proven piece of information is missing | Add it to the appropriate section. |
| Documents are hard to find | Create or complete indexes and links. |
| A required document does not exist | Agree on the path and create only what is needed. |
| A decision is missing or contradictory | Ask before writing. |

The templates help to identify gaps. They do not replace existing documents.
Preserve their sections, anchors, facts and decisions; repeating the workflow
must not duplicate content. Do not move or delete files to standardize.

## New or existing project

In an existing project, make use of the README, guides, ADRs and product
documents. Preparing the environment or improving the documentation does not
require starting the product over.

In a new project, discover the product and the experience before the
architecture and the specs. While the goal is only to set up agents, keep the
templates without inventing a PRD, a technology or an approval. Follow the
[workflow](workflow.md).

## Check the result

Review the diff and the links. Confirm that the previous content was preserved,
that files outside the plan did not change and that no invented decisions
appeared. Use `verificar-trabalho` and `revisar-entrega`; save the proof in
`.agent-tests/`.

[Wiki](../README.md) · [Shared skill][skill] · [Tests][tests]

[skill]: ../../../.pbai4devs/skills/projeto/atualizar-documentacao/SKILL.md
[legado]: ../../../.pbai4devs/skills/projeto/documentar-legado/SKILL.md
[levantamento]: ../../../.pbai4devs/templates/levantamento-legado/TEMPLATE.md
[tests]: https://github.com/pathbit/AgentDevKit/blob/main/tests/README.md

[reading-pt]: ../../guides/documentation.md
[reading-en]: documentation.md
[reading-es]: ../../es/guides/documentation.md
