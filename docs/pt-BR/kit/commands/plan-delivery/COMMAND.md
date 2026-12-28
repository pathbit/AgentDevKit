---
description: Reúne dúvidas e produz um plano verificável para a entrega.
language: pt-BR
---

# Planejar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: objetivo ou caminho da spec, restrições e decisões existentes.
Sem esse contexto, reúna as perguntas antes de propor implementação.

Acione o [planner](../../agents/planner/AGENT.md). Ele usa
[next-steps](../../skills/project/next-steps/SKILL.md) para reconhecer
a fase e encaminhar às skills de produto, design ou spec. Em projeto existente,
leia os documentos reais antes de usar templates.

Quando o escopo justificar, consulte o [architect](../../agents/architect/AGENT.md)
para fronteiras, alternativas, riscos e decisões de design. Identifique tarefas
independentes, dependências, responsáveis por arquivos e provas necessárias;
inclua backend, frontend, QA, segurança e performance quando aplicáveis.
Planeje subagentes conforme a capacidade do cliente, sem antecipar fases do produto.

Saída: escopo, dúvidas, tarefas, dependências, arquivos e provas por critério.
Encaminhe ao agente principal para obter as aprovações pendentes. Com a spec
e o plano aprovados, entregue-os com os aceites a
[implement-delivery](../implement-delivery/COMMAND.md).

[reading-en]: ../../../../../.pbai4devs/commands/plan-delivery/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/plan-delivery/COMMAND.md
