---
description: Finalidade e criação de skills compartilhadas.
language: pt-BR
---

# Skills

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Escolha a skill pelo resultado que você precisa. A fonte fica em
`<grupo>/<nome>/SKILL.md`. O [guia compartilhado](../INSTRUCTIONS.md) mostra a
ordem de trabalho e o catálogo local `../catalog.json` reúne todos os recursos.

| Quero… | Por onde começar |
| --- | --- |
| Descobrir em que ponto o projeto está | [next-steps](project/next-steps/SKILL.md) |
| Preparar um produto ou configurar a tecnologia aprovada | [configure-project](project/configure-project/SKILL.md) |
| Rodar ou reparar um projeto existente na máquina | [prepare-dev](project/prepare-dev/SKILL.md) |
| Definir o produto, a experiência ou a arquitetura | [create-prd](product/create-prd/SKILL.md), [create-ux-ui](product/create-ux-ui/SKILL.md) ou [create-design-doc](product/create-design-doc/SKILL.md) |
| Especificar um incremento para aprovação ou entregar um incremento aprovado | [create-spec](specs/create-spec/SKILL.md) ou [implement-spec](specs/implement-spec/SKILL.md) |
| Escolher casos de teste ou comprovar uma mudança pronta | [plan-qa](quality/plan-qa/SKILL.md) ou [verify-work](project/verify-work/SKILL.md) |
| Revisar o diff ou investigar uma hipótese específica de falha | [review-code](quality/review-code/SKILL.md) ou [validate-adversarially](quality/validate-adversarially/SKILL.md) |
| Diagnosticar riscos de segurança e priorizar correções | [review-security](security/review-security/SKILL.md) |
| Conferir acesso, mapear ameaças ou corrigir um achado | [review-authorization](security/review-authorization/SKILL.md), [model-threats](security/model-threats/SKILL.md) ou [fix-vulnerability](security/fix-vulnerability/SKILL.md) |

Para tarefas específicas, consulte também as skills de `git`,
[backend](development/implement-backend/SKILL.md),
[frontend](development/implement-frontend/SKILL.md),
[arquitetura](architecture/assess-architecture/SKILL.md) e
[performance](quality/assess-performance/SKILL.md).

Use `create-skill` quando uma tarefa recorrente precisar de decisões próprias.
Para criar outro tipo de recurso, comece por `create-resource`. Mantenha
instruções essenciais no arquivo e detalhes opcionais em referências.
Use `use-external-skills` para referências curadas e `update-documentation`
para manter os documentos. Para concluir implementações, use o comando
[review-delivery](../commands/review-delivery/COMMAND.md).

As skills de segurança integram a instalação do kit. Os scanners exigem
[preparo explícito](../commands/prepare-security/COMMAND.md).
Ao alterar o inventário, sincronize os índices e apontamentos locais.

[reading-en]: ../../../../.pbai4devs/skills/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/skills/README.md
