---
description: Executa provas da entrega e prepara a revisão independente.
language: pt-BR
---

# Validar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: critérios, diff, provas existentes, ambiente e instruções de execução.
Se faltar aplicação ou ferramenta, registre os critérios afetados e prossiga
com as provas viáveis.

Acione o [validator](../../agents/validator/AGENT.md) com
[verify-work](../../skills/project/verify-work/SKILL.md).
Ele usa [run-script](../../skills/project/run-script/SKILL.md) e as
verificações reais definidas no projeto. Não há comando universal de testes.

Conforme o risco, envolva [QA](../../agents/qa-engineer/AGENT.md),
[segurança](../../agents/security-auditor/AGENT.md) e
[performance](../../agents/performance-analyst/AGENT.md). Cubra casos de sucesso,
limite e falha, permissões e integração quando aplicáveis. Para backend, exercite
contratos e dados; para interface, teste fluxos reais no navegador ou desktop.
Em performance, registre ambiente, carga, métricas e comparação com a meta.
Não invente metas nem marque como aprovado o que não foi executado.

Saída: resultado por critério, comandos e provas em `.agent-tests/`. Código de
teste e fixtures são versionáveis. O validador devolve falhas ao implementador
e entrega as provas ao agente principal. Com os critérios comprovados, siga
[review-delivery](../review-delivery/COMMAND.md) para fechar documentação,
revisão independente e gate.

[reading-en]: ../../../../../.pbai4devs/commands/validate-delivery/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/validate-delivery/COMMAND.md
