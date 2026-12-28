---
name: create-rule
description: Cria ou atualiza regras compartilhadas e seus apontamentos.
language: pt-BR
---

# Criar regra

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Defina finalidade, contexto e ativação. Crie ou atualize
`.pbai4devs/rules/<nome>/RULE.md` com `description` e ativação explícita.
Preserve escopos e mapeie diferenças sem ampliar a ativação silenciosamente.
Escolha o `trigger` da fonte compartilhada conforme seu escopo:
`always_on`, `model_decision`, `glob` ou `manual`. A descrição orienta
`model_decision`, e `glob` exige `globs`.
Mantenha adaptações de outros clientes em YAMLs ao lado da fonte. O manifesto é
gerado; não o edite à mão. Confira os valores na
[compatibilidade](../../../COMPATIBILITY.md).

Atualize índice/guia, siga a regra de qualidade e finalize com
`sync-agents`, inclusive após renomear ou remover regras. Verifique
ativação quando possível e informe quando a leitura precisar ser explícita.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-rule/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/create-rule/SKILL.md
