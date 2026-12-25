---
description: Ordem de trabalho e regras que valem em toda tarefa.
---

# Como trabalhar

Comece pelo resultado pedido e abra só o arquivo da linha correspondente.
Comando dá a sequência, skill as decisões, perfil a responsabilidade e script
a execução. Sem atalho no cliente, abra o arquivo pelo caminho.

| Pedido | Abra |
| --- | --- |
| Saber a próxima etapa | [proximos-passos](commands/proximos-passos/COMMAND.md) |
| Consultar o ambiente ou fazer um projeto existente rodar | [diagnosticar](commands/diagnosticar/COMMAND.md) ou [preparar-dev](commands/preparar-dev/COMMAND.md) |
| Entender e documentar um sistema existente | [documentar-legado](commands/documentar-legado/COMMAND.md) |
| Definir um incremento ou executar uma entrega aprovada | [planejar-entrega](commands/planejar-entrega/COMMAND.md) ou [implementar-entrega](commands/implementar-entrega/COMMAND.md) |
| Comprovar a mudança ou revisar a entrega final | [validar-entrega](commands/validar-entrega/COMMAND.md) ou [revisar-entrega][revisao] |
| Revisar riscos de segurança | [auditar-seguranca](commands/auditar-seguranca/COMMAND.md) |
| Consultar o andamento | [status-roadmap](commands/status-roadmap/COMMAND.md) |
| Instalar ferramentas ou rodar um script do kit | [instalar-ferramentas](commands/instalar-ferramentas/COMMAND.md) ou [executar-script](skills/projeto/executar-script/SKILL.md) |
| Criar ou alterar skill, comando, regra ou perfil | [criar-recurso](skills/projeto/criar-recurso/SKILL.md) → [sincronizar](commands/sincronizar/COMMAND.md) → [verificar-agentes](commands/verificar-agentes/COMMAND.md) |
| Outro pedido | [skills](skills/README.md), [comandos](commands/README.md), [regras](rules/README.md), [perfis](agents/README.md), [skills externas](external-skills/README.md) |

## Por situação

| Quando | Faça |
| --- | --- |
| Antes de mexer em documentação | Use `atualizar-documentacao` para inventariar e ler o que existe. Preserve caminhos e conteúdo, complemente lacunas, organize por índices e nunca troque um documento por um modelo. |
| Projeto existente | Preserve documentos e decisões comprovados; para rodá-lo, use `preparar-dev`. Melhoria de estrutura e mudança funcional têm escopos separados. |
| Precisa provar uma mudança | Siga `verificar-trabalho`; mudança web exige teste no navegador. Validação e revisão cobrem falhas e cenários adversariais, não só o caminho de sucesso. |
| Mudou acesso, dados, entradas ou dependências | Use `revisar-seguranca`. |
| Após qualquer implementação | Conclua [revisar-entrega][revisao]: documentação afetada, prova por critério e [revisor](agents/revisor/AGENT.md) independente. O relatório fica em `.agent-tests/`; antes de gravar, confirme com `git check-ignore .agent-tests/x` que a pasta está ignorada. Achado ou prova pendente impede concluir. |
| Ao fechar uma etapa | Explique a próxima e reúna as perguntas dela com `proximos-passos`, no idioma de `.pbai4devs/state/agentdevkit.json` (padrão: português). Atualize fatos e links afetados; sem impacto, registre a justificativa. |
| Só o kit está sendo configurado | Mantenha apenas os modelos. Os documentos reais nascem de perguntas e respostas quando o projeto começar e evoluem, com o README, pelos [modelos da fase](templates/README.md). |
| Há tarefas independentes | Use subagentes disponíveis e autorizados: dê a cada um contexto, dependências, arquivos exclusivos de escrita e provas esperadas; integre e confira no agente principal. Escolha os [perfis](agents/README.md) pela necessidade, sem impor tecnologia. |
| Antes de repassar a próxima ação | Confira a etapa pendente e suas evidências com `proximos-passos`; sem como verificar, informe a lacuna e inspecione. |
| Não há subagentes | Trabalhe em sequência, informe o limite e não apresente a própria revisão como independente. |
| Antes de recriar um procedimento | Consulte as skills externas e ative só o que a tarefa pede, dentro da stack decidida. Instale só as ferramentas que o pedido exige. |
| Antes de rodar um `.mjs` | Confira Node.js 24+ com npm. Com Node 18+, rode `node .pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.mjs --runtime-only`; sem Node/npm, instale pelo sistema operacional. |
| Antes de `git add` | Arquivos gerados pelo kit podem aparecer no Git: confira `git status` e decida as regras pelos [modelos de ignore](templates/gitignore/TEMPLATE.md). |
| Criou, alterou, renomeou ou removeu um recurso do kit | Rode `sincronizar-agentes` e confira com `--check`; não edite à mão os JSON gerados. |
| Instalar ou reconfigurar o kit | Se o pedido e o estado não disserem quais clientes usar, pergunte; sem resposta, mantenha a escolha salva ou `none`. Use os IDs da [compatibilidade](COMPATIBILIDADE.md), sem deduzir pelo aplicativo, SO ou pastas, e registre pela CLI: `--agents codex,claude`, `agents`, `agents add <id>`, `agents remove <id>`. Com `.pbai4devs/project.json` versionado, siga o [README](README.md). |
| Primeiro uso do kit | Indique o objetivo com `init --purpose <objetivo>` (`agents`, `product`, `run` ou `document`) ou responda ao assistente interativo; se passar idioma e clientes na CLI, passe também o objetivo. `agentdevkit document` mostra o inventário antes de instalar. |

## Produto novo

Siga a ordem. Em funcionalidade nova, não ofereça pular a aprovação da spec
ou do plano.

| Etapa | Skill | Resultado |
| --- | --- | --- |
| 1 | `configurar-projeto` | Trabalho preparado sem código; destinos dos documentos combinados e registrados em `.pbai4devs/state/configuracao/ESTADO.md`. |
| 2 | `criar-prd` e `criar-ux-ui` | Produto e experiência definidos; UX/UI pode ser não aplicável com justificativa aprovada. |
| 3 | `criar-design-doc` | Arquitetura e tecnologia aprovadas. |
| 4 | `gerenciar-roadmap` | Entregas e dependências planejadas. |
| 5 | `criar-spec` | Spec aprovada; exige os documentos anteriores aprovados. |
| 6 | `implementar-spec` | Dúvidas esclarecidas, plano aprovado, ambiente configurado e verificado pelo [modelo](templates/ambiente-local/TEMPLATE.md), código implementado e aceites provados. |

[revisao]: commands/revisar-entrega/COMMAND.md
