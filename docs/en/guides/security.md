---
description: "Security with local scanners, triage and proof of controls."
language: en
---

# Local security

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

The kit installs skills, rules, commands and profiles for reviewing security.
The scanners require explicit preparation; no audit or application starts
in the background just because the instruction files were installed.

The [operational guide][guide] comes with the hub in the consuming project. It
explains tool preparation, offline databases, the report and triage, as well as
the manual tests of authorization, data isolation, inputs and abuse.

- [Prepare security][prepare]: install and verify the local scanners.
- [Audit security][audit]: analyze the authorized target and interpret signals.
- [Review authorization][authorization]: test identity and access per resource.
- [Model threats][threats]: anticipate the risks at the trust boundaries.
- [Curation](security-references.md): sources, licenses and tools evaluated.

Use the [ecosystem map](resources.md) to understand how profiles, skills,
commands, rules and scripts connect. Results go in `.agent-tests/`;
scanners alone do not approve a product's security.

[Wiki](../README.md) · [Tools and tests](tools-and-testing.md)

[guide]: ../../../.pbai4devs/skills/seguranca/REFERENCE.md
[prepare]: ../../../.pbai4devs/commands/preparar-seguranca/COMMAND.md
[audit]: ../../../.pbai4devs/commands/auditar-seguranca/COMMAND.md
[authorization]: ../../../.pbai4devs/skills/seguranca/revisar-autorizacao/SKILL.md
[threats]: ../../../.pbai4devs/skills/seguranca/modelar-ameacas/SKILL.md

[reading-pt]: ../../guides/security.md
[reading-en]: security.md
[reading-es]: ../../es/guides/security.md
