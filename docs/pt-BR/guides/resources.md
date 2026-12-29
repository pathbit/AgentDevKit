---
description: Tipos de recursos, fontes compartilhadas e ciclo de manutenção.
language: pt-BR
---

# Recursos compartilhados

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Edite a origem em `.pbai4devs`. As pastas dos clientes contêm referências e
metadados de descoberta; editar uma cópia gerada cria divergência.
O catálogo `.pbai4devs/catalog.json` permite encontrar recursos por tipo.
O hub permanece completo mesmo com poucos clientes selecionados. Apenas os
apontamentos necessários são gerados; consulte ou altere a seleção com `agents`
na [CLI](cli.md). Pastas compartilhadas podem atender mais de um cliente.

## Escolher o tipo certo

Os caminhos abaixo são relativos a `.pbai4devs/`.

| Tipo | Responsabilidade | Fonte | Exemplo |
| --- | --- | --- | --- |
| Skill | Procedimento e decisões. | `skills/<grupo>/<nome>/SKILL.md` | [create-spec][ex-spec] reúne dúvidas e critérios. |
| Regra | Convenção aplicada a um contexto. | `rules/<nome>/RULE.md` | [quality][ex-quality] orienta os cuidados da entrega. |
| Comando | Entrada de um caso de uso. | `commands/<nome>/COMMAND.md` | [validate-delivery][ex-validar] reúne as provas. |
| Agente | Responsável por uma tarefa. | `agents/<nome>/AGENT.md` | [reviewer][reviewer] examina a mudança em leitura. |
| Modelo | Base a preencher. | `templates/<nome>/TEMPLATE.md` | [spec][ex-spec-template] de um incremento. |
| Tool | Configuração e entrada de uma CLI. | `tools/<nome>/TOOL.json` | [agent-browser][ex-browser] exercita uma interface web. |
| Script | Automação executável reutilizável. | `scripts/<nome>/SCRIPT.mjs` | [sync-agents][ex-sync] recria os apontamentos. |

O [guia instalado][start] ajuda a escolher por intenção. Se o cliente não
mostrar um comando ou perfil, peça ao agente para ler a fonte em `.pbai4devs` e
seguir as instruções pertinentes ao pedido.

Uma skill explica como decidir; um script executa a operação. Um comando
encaminha a essas fontes, sem repetir suas instruções. Uma regra mantém uma
convenção recorrente; um agente define quem revisa ou executa determinado papel.

Uma skill pode orientar o uso de outras skills, comandos e agentes. Quem faz
essas chamadas é o cliente de IA, dentro das ferramentas e permissões disponíveis.
Um workflow é a sequência de passos e entregas descrita no comando; não precisa
ser outro tipo de arquivo ou um agendamento em segundo plano.

O agente principal reúne resultados e mantém o contexto. Quando um cliente
não permite delegação aninhada, o especialista devolve o próximo passo ao
principal. Markdown e links não criam processos nem executam código sozinhos.

## Especialistas e colaboração

Os [perfis disponíveis](../../../.pbai4devs/agents/README.md) cobrem arquitetura,
backend, frontend, QA, validação, segurança, performance e revisão; a tabela de
lá informa o que cada um entrega.

Use apenas os perfis relevantes à tarefa e à fase do projeto. Quando o cliente
permitir, distribua tarefas independentes entre subagentes com arquivos de
escrita exclusivos, dependências explícitas e evidências esperadas. O principal
integra os resultados. Sem delegação, execute sequencialmente e informe o que
não teve revisão independente; links não garantem execução automática.

## Criar ou evoluir

Comece por [create-resource][recurso] para localizar um fluxo já existente.
Use o criador específico quando souber o tipo:

- [create-skill][skill]: procedimento reutilizável.
- [create-rule][regra]: convenção com contexto e ativação definidos.
- [create-command][comando]: caso de uso e encaminhamento.
- [create-agent][agente]: perfil especializado, como revisão em leitura.

```text
Use create-skill para orientar a revisão de contratos de API.
Confira se há algo equivalente, reúna dúvidas e proponha uma fonte concisa.
Reutilize scripts e ferramentas existentes; não copie instruções nos clientes.
```

Defina finalidade, entrada, saída, pré-requisitos e o que comprova a conclusão.
Indique quem recebe a saída e em qual situação. Um comando pode reutilizar
várias skills e um perfil pode contribuir em fluxos diferentes. Ferramentas
usam seu `SCRIPT.mjs` para delegar ao instalador comum.
Reúna dúvidas antes de tomar decisões. Detalhes opcionais podem ficar em
referências próximas; o arquivo principal deve continuar fácil de encontrar.

## Metadados e formatos

Markdown usa frontmatter YAML e um H1. Skills precisam de `name` e
`description`. Regras definem `trigger`: `always_on`, `model_decision`, `glob`
ou `manual`; `glob` exige `globs`, e decisão do modelo exige descrição útil.

Para alterar um adaptador, edite `templates/clients/ADAPTERS.json` no hub.
Consulte a [compatibilidade][compatibilidade] para saber como cada cliente
encontra os recursos.

O agrupamento varia conforme o formato realmente suportado pelo cliente.
Uma referência correta não prova que o aplicativo a carregou automaticamente.
Não use symlinks para substituir os apontamentos Markdown.

### Um revisor com acesso de leitura

Cada um dos 11 perfis tem uma única fonte. Este exemplo resume a descrição
de [`agents/reviewer/AGENT.md`][reviewer]. Forneça ao revisor o diff ou os
arquivos para análise. Ele pode ler e pesquisar o conteúdo sem precisar
executar `git diff`.

```markdown
---
name: reviewer
description: Use after code changes to review correctness, security and tests.
tools: Read, Grep, Glob
disallowedTools: Bash, Edit, Write, NotebookEdit
model: sonnet
color: blue
---

# Reviewer

You are a senior code reviewer. Review the supplied changes without editing
files or running commands. Prioritize defects by impact, cite the file and line,
and explain how to verify each finding.
```

O cabeçalho YAML identifica o agente, descreve quando delegar e define as
ferramentas, os bloqueios, o modelo e a cor no Claude. Só o implementador
pré-carrega `implement-spec` com `skills: [implement-spec]`.

Após o H1, deixe uma linha em branco. Em até 500 caracteres de texto
simples, descreva o papel, os limites e a saída esperada. Deixe Markdown
e links fora desse parágrafo. Coloque os procedimentos detalhados e os
links para skills nos parágrafos seguintes. Com o Claude selecionado, a
sincronização grava o primeiro parágrafo e um link para a fonte em
`.claude/agents/reviewer.md`.

Se você já mantém um `claude.yaml` junto ao `AGENT.md`, o cabeçalho desse
arquivo tem prioridade por inteiro. Confira as permissões dele à parte.
O kit distribui os 11 perfis sem esse arquivo adicional. Outros clientes
usam seus próprios YAMLs quando disponíveis. Referências genéricas levam
apenas `name` e `description` no cabeçalho.

Instalações novas usam o cabeçalho do Markdown. Quando o projeto já
registrava um `claude.yaml` separado, a atualização usa o cabeçalho do
pacote para renovar o arquivo intacto ou restaurar o ausente. Assim,
até um `AGENT.md` antigo e personalizado mantém os limites de ferramentas.
O YAML editado pela equipe é preservado e tem prioridade sobre o cabeçalho
do Markdown.

Hooks são opcionais. O kit não os ativa automaticamente. Revise cada hook
antes de configurá-lo explicitamente. Para consultar `claudeHooks` offline,
sem executar os hooks nem consultar o Docker, rode o comando na raiz do
projeto.

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe
```

## Sincronizar e conferir

Após alterar uma fonte, use a [CLI](cli.md) na raiz do projeto instalado:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
```

Use o mesmo pacote, versão e registro da instalação e revise o plano antes de
aplicar. A CLI recalcula o manifesto, inclusive quando um YAML nativo foi criado
ou alterado; o
[script direto](../../../.pbai4devs/scripts/sync-agents/README.md)
reutiliza o manifesto existente. O manifesto instalado respeita os clientes
escolhidos: para reparar recursos, altere a seleção pela CLI em vez de trocá-lo
por uma lista de todos. `--force` pede reparo somente para caminhos gerenciados
elegíveis; com conflito, confira a propriedade, o escopo e os arquivos
preservados em [conflitos e backups](troubleshooting.md#conflitos-e-backups).

Regras Claude `manual` e `model_decision` ficam na origem para leitura
explícita. Para `glob`, configure `claude.yaml` com `paths` explícitos; glob de
outro cliente não é tratado como equivalente. Ao desmarcar Claude, regras
antigas são preservadas, e `doctor`, `sync --check` e o script
`sync-agents` com `--check` avisam que ainda podem estar ativas.

Não edite ou versione `catalog.json`, `skills.json`, `rules.json` ou
`agents.json`: são derivados locais. Configurações nativas e documentos
do projeto não devem ser substituídos por cópias desses índices.
Em uma instalação existente, `check-resources` confere o hub e as derivações
registradas, sem exigir frontmatter nos documentos humanos do projeto.

## O que permanece fora dos espelhos

Somente os quatro tipos agênticos têm apontamentos: skills, regras, comandos e
agentes. Modelos, scripts, tools, testes, estado e guias ficam na origem.
Downloads de tools e [skills externas][externas] permanecem locais e ignorados.
O código de testes e as fixtures necessárias são fontes versionáveis; resultados
não são. Consulte os [modelos de ignore][ignore] e confira com Git que a
alteração não ocultou arquivos necessários nem incluiu artefatos. Mantenha um
README conciso ao criar uma pasta de primeiro nível no hub.

**[ Próximo passo ]** Escolha o criador, edite a fonte e use sync/check.
Para provas reais, consulte [ferramentas e testes](tools-and-testing.md).

[recurso]: ../../../.pbai4devs/skills/project/create-resource/SKILL.md
[skill]: ../../../.pbai4devs/skills/project/create-skill/SKILL.md
[regra]: ../../../.pbai4devs/skills/project/create-rule/SKILL.md
[comando]: ../../../.pbai4devs/skills/project/create-command/SKILL.md
[agente]: ../../../.pbai4devs/skills/project/create-agent/SKILL.md
[compatibilidade]: ../../../.pbai4devs/COMPATIBILITY.md
[externas]: ../../../.pbai4devs/external-skills/README.md
[ignore]: ../../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reviewer]: ../../../.pbai4devs/agents/reviewer/AGENT.md

[ex-spec]: ../../../.pbai4devs/skills/specs/create-spec/SKILL.md
[ex-quality]: ../../../.pbai4devs/rules/quality/RULE.md
[ex-validar]: ../../../.pbai4devs/commands/validate-delivery/COMMAND.md
[ex-spec-template]: ../../../.pbai4devs/templates/spec/TEMPLATE.md
[ex-browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[ex-sync]: ../../../.pbai4devs/scripts/sync-agents/README.md
[start]: ../../../.pbai4devs/INSTRUCTIONS.md

[reading-en]: ../../guides/resources.md
[reading-pt]: resources.md
[reading-es]: ../../es/guides/resources.md
