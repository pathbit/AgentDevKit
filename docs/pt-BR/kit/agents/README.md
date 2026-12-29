---
description: Finalidade e criação dos perfis de agentes.
language: pt-BR
---

# Agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cada perfil tem uma única fonte em `<nome>/AGENT.md`. Use `create-agent`
quando a tarefa exigir um especialista. Defina quando delegar, quais
dados fornecer, o que o agente pode fazer e o que deve entregar.

O [revisor](reviewer/AGENT.md) lê as alterações fornecidas e relata os
problemas por impacto, com arquivo, linha e passos para verificá-los. Seu
perfil no Claude permite `Read`, `Grep` e `Glob` e bloqueia o terminal e a
edição. Forneça o diff ou os arquivos para análise.

Os 11 perfis trazem as configurações do Claude no cabeçalho da fonte. O
primeiro parágrafo após o título apresenta o papel, os limites e a entrega
esperada. O Claude recebe esse parágrafo e um link para as instruções
detalhadas. Os demais clientes usam seus próprios arquivos YAML quando
disponíveis. Referências genéricas levam apenas `name` e `description` no
cabeçalho.

Instalações novas usam o cabeçalho do Markdown. Quando o projeto já
registrava um `claude.yaml` separado, a atualização usa o cabeçalho do
pacote para renovar o arquivo intacto ou restaurar o ausente. Assim,
até um `AGENT.md` antigo e personalizado mantém os limites de ferramentas.
O YAML editado pela equipe é preservado e tem prioridade sobre o cabeçalho
do Markdown.

Consulte a [compatibilidade](../COMPATIBILITY.md) para saber como cada
cliente encontra os perfis. Se um perfil não aparecer, peça a leitura
explícita da fonte. Os adaptadores ficam em `templates/clients/`.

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

O agente principal distribui o contexto, define os arquivos de cada tarefa
e reúne os resultados. Se o cliente impedir a delegação aninhada, devolva
o próximo passo ao agente principal.
Veja o [catálogo de comandos](../commands/README.md) para saber qual fluxo
aciona cada papel e quais resultados ele recebe.

Conceda apenas as ferramentas necessárias a cada papel. O planejador lê
arquivos. Validadores podem usar o terminal para coletar evidências e
devem preservar as fontes. O terminal não isola diretórios. Aplique os
limites com permissões do ambiente e, se necessário, um sandbox.

[reading-en]: ../../../../.pbai4devs/agents/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/agents/README.md
