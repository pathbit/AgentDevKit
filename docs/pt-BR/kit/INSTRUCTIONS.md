---
description: Ordem de trabalho e regras que valem em toda tarefa.
language: pt-BR
---

# Como trabalhar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comece pelo resultado pedido e abra só o arquivo da linha correspondente.
Comando dá a sequência, skill as decisões, perfil a responsabilidade e script
a execução. Sem atalho no cliente, abra o arquivo pelo caminho.

| Pedido | Abra |
| --- | --- |
| Saber a próxima etapa | [next-steps](commands/next-steps/COMMAND.md) |
| Consultar o ambiente ou fazer um projeto existente rodar | [diagnose](commands/diagnose/COMMAND.md) ou [prepare-dev](commands/prepare-dev/COMMAND.md) |
| Entender e documentar um sistema existente | [document-legacy](commands/document-legacy/COMMAND.md) |
| Definir um incremento ou executar uma entrega aprovada | [plan-delivery](commands/plan-delivery/COMMAND.md) ou [implement-delivery](commands/implement-delivery/COMMAND.md) |
| Comprovar a mudança ou revisar a entrega final | [validate-delivery](commands/validate-delivery/COMMAND.md) ou [review-delivery][revisao] |
| Revisar riscos de segurança | [audit-security](commands/audit-security/COMMAND.md) |
| Consultar o andamento | [roadmap-status](commands/roadmap-status/COMMAND.md) |
| Instalar ferramentas ou rodar um script do kit | [install-tools](commands/install-tools/COMMAND.md) ou [run-script](skills/project/run-script/SKILL.md) |
| Criar ou alterar skill, comando, regra ou perfil | [create-resource](skills/project/create-resource/SKILL.md) → [sync](commands/sync/COMMAND.md) → [check-agents](commands/check-agents/COMMAND.md) |
| Outro pedido | [skills](skills/README.md), [comandos](commands/README.md), [regras](rules/README.md), [perfis](agents/README.md), [skills externas](external-skills/README.md) |

## Por situação

| Quando | Faça |
| --- | --- |
| Antes de mexer em documentação | Use `update-documentation` para inventariar e ler o que existe. Preserve caminhos e conteúdo, complemente lacunas, organize por índices e nunca troque um documento por um modelo. |
| Projeto existente | Preserve documentos e decisões comprovados; para rodá-lo, use `prepare-dev`. Melhoria de estrutura e mudança funcional têm escopos separados. |
| Precisa provar uma mudança | Siga `verify-work`; mudança web exige teste no navegador. Validação e revisão cobrem falhas e cenários adversariais, não só o caminho de sucesso. |
| Mudou acesso, dados, entradas ou dependências | Use `review-security`. |
| Após qualquer implementação | Conclua [review-delivery][revisao]: documentação afetada, prova por critério e [reviewer](agents/reviewer/AGENT.md) independente. O relatório fica em `.agent-tests/`; antes de gravar, confirme com `git check-ignore .agent-tests/x` que a pasta está ignorada. Achado ou prova pendente impede concluir. |
| Ao fechar uma etapa | Explique a próxima e reúna as perguntas dela com `next-steps`, no idioma do projeto que essa skill indica. Atualize fatos e links afetados; sem impacto, registre a justificativa. |
| Só o kit está sendo configurado | Mantenha apenas os modelos. Os documentos reais nascem de perguntas e respostas quando o projeto começar e evoluem, com o README, pelos [modelos da fase](templates/README.md). |
| Há tarefas independentes | Use subagentes disponíveis e autorizados: dê a cada um contexto, dependências, arquivos exclusivos de escrita e provas esperadas; integre e confira no agente principal. Escolha os [perfis](agents/README.md) pela necessidade, sem impor tecnologia. |
| Antes de repassar a próxima ação | Confira a etapa pendente e suas evidências com `next-steps`; sem como verificar, informe a lacuna e inspecione. |
| Não há subagentes | Trabalhe em sequência, informe o limite e não apresente a própria revisão como independente. |
| Antes de recriar um procedimento | Consulte as skills externas e ative só o que a tarefa pede, dentro da stack decidida. Instale só as ferramentas que o pedido exige. |
| Antes de rodar um `.mjs` | Confira Node.js 24+ com npm. Com Node 18+, rode `node .pbai4devs/scripts/prepare-tools/BOOTSTRAP.mjs --runtime-only`; sem Node/npm, instale pelo sistema operacional. |
| Antes de `git add` | Arquivos gerados pelo kit podem aparecer no Git: confira `git status` e decida as regras pelos [modelos de ignore](templates/gitignore/TEMPLATE.md). |
| Criou, alterou, renomeou ou removeu um recurso do kit | Rode `sync-agents` e confira com `--check`; não edite à mão os JSON gerados. |
| Instalar ou reconfigurar o kit | Se o pedido e o estado não disserem quais clientes usar, pergunte; sem resposta, mantenha a escolha salva ou `none`. Use os IDs da [compatibilidade](COMPATIBILITY.md), sem deduzir pelo aplicativo, SO ou pastas, e registre pela CLI: `--agents codex,claude`, `agents`, `agents add <id>`, `agents remove <id>`. Com `.pbai4devs/project.json` versionado, siga o [README](README.md). |
| Primeiro uso do kit | `init` indica o próximo passo; `--purpose` (`agents`, `product`, `run` ou `document`) é opcional e só muda essa indicação. `agentdevkit document` mostra o inventário antes de instalar. |

## Produto novo

Siga a ordem. Em funcionalidade nova, não ofereça pular a aprovação da spec
ou do plano.

| Etapa | Skill | Resultado |
| --- | --- | --- |
| 1 | `configure-project` | Trabalho preparado sem código; destinos dos documentos combinados e registrados em `.pbai4devs/state/configuration/STATE.md`. |
| 2 | `create-prd` e `create-ux-ui` | Produto e experiência definidos; UX/UI pode ser não aplicável com justificativa aprovada. |
| 3 | `create-design-doc` | Arquitetura e tecnologia aprovadas. |
| 4 | `manage-roadmap` | Entregas e dependências planejadas. |
| 5 | `create-spec` | Spec aprovada; exige os documentos anteriores aprovados. |
| 6 | `implement-spec` | Dúvidas esclarecidas, plano aprovado, ambiente configurado e verificado pelo [modelo](templates/local-environment/TEMPLATE.md), código implementado e aceites provados. |

Uma instalação atualizada de uma versão anterior continua usando
`.pbai4devs/state/configuracao/ESTADO.md` quando esse arquivo existe; nunca
crie os dois arquivos.

[revisao]: commands/review-delivery/COMMAND.md

[reading-en]: ../../../.pbai4devs/INSTRUCTIONS.md
[reading-pt]: INSTRUCTIONS.md
[reading-es]: ../../es/kit/INSTRUCTIONS.md
