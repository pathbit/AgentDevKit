---
description: Mantém documentos e exemplos coerentes com uma alteração verificada.
---

# Atualizar documentação

Entrada: mudança, evidências e documentos relacionados.
Acione o [documenter](../../agents/documenter/AGENT.md) com a
[skill](../../skills/project/update-documentation/SKILL.md) correspondente.

Ele inventaria e lê o material, propõe complementos por caminho, atualiza
somente fatos confirmados e verifica links e exemplos. Scripts passam por
[run-script](../../skills/project/run-script/SKILL.md).

Saída: decisões por documento, diff e provas locais para o agente principal.
Se já houver entrega ou revisão em andamento, devolva o resultado a esse
fluxo. Para uma tarefa avulsa de documentação, use o
[gate de entrega](../review-delivery/COMMAND.md) para a revisão independente.
