---
description: Finalidade e criação dos perfis de agentes.
language: pt-BR
---

# Agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O perfil compartilhado usa metadados portáteis. YAMLs ao lado da origem adaptam
campos e permissões por cliente. A integração usa `templates/clients/`,
fora das instruções distribuídas aos projetos.
Consulte a [compatibilidade](../COMPATIBILITY.md) antes de prometer descoberta.

Perfis definem papel, entrada, resultado, ferramentas e limites. Use
`create-agent` quando uma tarefa justificar revisão ou delegação especializada.
Cada perfil usa `<nome>/AGENT.md`.

O [reviewer](reviewer/AGENT.md) examina alterações sem editá-las. Cada cliente
recebe o formato previsto por seu adaptador; quando uma entrada não for
descoberta automaticamente, peça leitura explícita da fonte compartilhada.

| Perfil | Entrega |
| --- | --- |
| [Planejador](planner/AGENT.md) | Dúvidas, escopo e plano verificável. |
| [Implementador](implementer/AGENT.md) | Código, testes e documentação. |
| [Arquiteto de software](architect/AGENT.md) | Decisões, contratos e riscos de arquitetura. |
| [Especialista backend](backend-specialist/AGENT.md) | Implementação e contratos de serviços. |
| [Especialista frontend](frontend-specialist/AGENT.md) | Implementação e fluxos de interface. |
| [Engenheiro de QA](qa-engineer/AGENT.md) | Estratégia e provas funcionais e adversariais. |
| [Analista de performance](performance-analyst/AGENT.md) | Medições comparáveis e investigação de gargalos. |
| [Validador](validator/AGENT.md) | Resultado real por critério de aceite. |
| [Auditor de segurança](security-auditor/AGENT.md) | Triagem e provas de controles. |
| [Documentador](documenter/AGENT.md) | Documentos coerentes com a entrega. |
| [Revisor](reviewer/AGENT.md) | Parecer independente do estado final. |

O agente principal distribui o contexto, limita os arquivos de cada tarefa
e reúne os resultados. Um perfil não precisa chamar outro diretamente:
quando o cliente proíbe delegação aninhada, devolva o próximo passo ao principal.
Veja o [catálogo de comandos](../commands/README.md) para saber qual fluxo
aciona cada papel e quais resultados ele recebe.

Sidecars limitam ferramentas onde o formato permite. O planejador usa leitura;
os validadores têm terminal para produzir evidências, sem editar fontes.
Permitir terminal não cria isolamento por diretório. Respeite as permissões
do ambiente e não trate instruções como substitutas de sandbox.

[reading-en]: ../../../../.pbai4devs/agents/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/agents/README.md
