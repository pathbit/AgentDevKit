---
description: Encaminha um plano aprovado à implementação dentro do escopo.
language: pt-BR
---

# Implementar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: spec e plano aprovados, responsáveis e critérios de aceite.
Confira os pré-requisitos de
[implement-spec](../../skills/specs/implement-spec/SKILL.md).
Se faltar aprovação ou definição, volte a
[plan-delivery](../plan-delivery/COMMAND.md) pela primeira etapa pendente.

Acione o [implementer](../../agents/implementer/AGENT.md) com os arquivos
sob sua responsabilidade. Ele usa a skill, testes e ferramentas do projeto;
registra dúvidas restantes antes de decidir requisitos.

Para tarefas independentes, distribua entre subagentes disponíveis e autorizados,
como [backend](../../agents/backend-specialist/AGENT.md) e
[frontend](../../agents/frontend-specialist/AGENT.md). Dê a cada um contexto,
objetivo, dependências, arquivos exclusivos para escrita e provas esperadas.
O agente principal integra as alterações, resolve interfaces e confere os resultados.
Sem suporte à delegação, execute em sequência e informe essa limitação.

Saída: diff, critérios, comandos de execução, provas preliminares e pendências.
Passe esse conjunto a [validate-delivery](../validate-delivery/COMMAND.md).
Falhas voltam ao implementador com a prova que falhou.

[reading-en]: ../../../../../.pbai4devs/commands/implement-delivery/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/implement-delivery/COMMAND.md
