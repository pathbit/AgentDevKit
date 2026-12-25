---
description: Comandos, opções e respostas do AgentDevKit.
---

# Referência da CLI

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Execute o pacote do npm público por `npx`, sem login:

```console
npx @pathbit/agentdevkit --help
```

Nas tabelas, `agentdevkit` representa `npx @pathbit/agentdevkit`. Execute os
exemplos na pasta do projeto ou indique `--target <pasta>`.

## Comandos

| Comando | Resultado |
| --- | --- |
| `init [pasta]` | Instala o kit no projeto ou reaplica a instalação. |
| `update` | Atualiza a fonte usando a versão do pacote executado. |
| `sync` | Atualiza catálogos e apontamentos a partir da fonte local. |
| `sync --check` | Confere sincronização sem alterar o projeto. |
| `doctor` | Diagnostica o kit e indica divergências. |
| `recovery` | Consulta o diário e a cópia da operação pendente. |
| `recovery resolve <geração> <id>` | Encerra a pendência revisada. |
| `next` | Mostra a próxima etapa, sem iniciá-la. |
| `next --intent run` | Orienta a preparação de um projeto existente. |
| `next --integrations` | Indica onde consultar artefatos de outros métodos. |
| `document` | Inventaria um sistema existente em leitura local. |
| `lang [idioma]` | Consulta ou altera o idioma: pt, en ou es. |
| `agents` | Mostra os clientes disponíveis e a seleção salva. |
| `agents --select` | Abre o menu da seleção em um terminal interativo. |
| `agents codex,claude` | Substitui a seleção e sincroniza os apontamentos. |
| `agents add <ids>`, `agents remove <ids>` | Alteram os IDs indicados. |
| `agents all` | Seleciona todos os clientes compatíveis. |
| `agents none` | Mantém o hub sem cliente específico. |
| `plugins list`, `plugins info <id>` | Consulta plugins e suas origens. |
| `plugins install <id>`, `plugins check <id>` | Prepara ou verifica plugins. |
| `tools <ação>` | Consulta, instala, atualiza ou executa ferramentas. |
| `mcp list` | Lista os servidores MCP declarados no projeto. |
| `mcp add <id>` | Declara um servidor com `--url`, `--from` ou `-- <comando> [args]`. |
| `mcp set <id>` | Cria ou substitui a declaração, com as mesmas opções. |
| `mcp remove <id>` | Retira a declaração do servidor. |
| `--help`/`-h`, `--version`/`-v` | Ajuda ou versão do pacote. |

Sem comando, a CLI executa `init`, que pode criar arquivos. `language` é alias
de `lang`; `clients`, de `agents`. O idioma não traduz documentos existentes.

Se o diário indicar uma operação pendente, consulte o
[procedimento de recuperação](troubleshooting.md#retomar-após-uma-interrupção)
antes de executar `recovery resolve`.

`mcp` grava as declarações em `.pbai4devs/mcp/servers.json`. Execute `sync` para
aplicá-las aos clientes e `sync --check` para conferir. Veja [MCP no
projeto](../../.pbai4devs/mcp/README.md).

## Opções

| Opção | Uso |
| --- | --- |
| `--target <pasta>` | Projeto-alvo; não combine com a pasta de `init`. |
| `--lang <idioma>` | Idioma desta execução. |
| `--agents <lista>` | IDs separados por vírgula, `all` ou `none`. |
| `--clients <lista>` | Alias de `--agents`. |
| `--yes`, `-y` | Evita perguntas iniciais; não força conflitos. |
| `--dry-run` | Exibe o plano sem aplicar alterações. |
| `--local` | Em `init`, mantém os novos arquivos do hub no checkout local. |
| `--check` | Em `sync`, confere o projeto sem aplicar a sincronização. |
| `--force` | Solicita reparos gerenciados permitidos, com backup. |
| `--json` | Produz uma resposta JSON para automação. |
| `--intent <objetivo>` | Em `next`: `product`, `run` ou `document`. |
| `--purpose` | Objetivo que orienta o próximo passo em `init`. |
| `--markdown` | Em `document`, emite o inventário em Markdown. |
| `--integrations` | Em `next`: consulta de referências externas no projeto. |
| `--url <url>` | Em `mcp add` e `mcp set`: endereço de um servidor MCP HTTP. |
| `--from <arquivo>` | Em `mcp add` e `mcp set`: arquivo JSON com a definição do servidor. |

Os IDs dos clientes e suas dependências estão na
[lista de compatibilidade](../../.pbai4devs/COMPATIBILIDADE.md). A
[instalação](installation.md#opções-e-verificação) explica o menu e o que vale
sem terminal interativo.

`agents --json` informa:

- `kitInstalled`: se o kit está instalado no projeto.
- `clients` e `configuredClients`: a seleção. Com `none`, `clients` contém
  `["none"]` e `configuredClients` fica vazio.
- `clientRoots`: as pastas dos clientes, inclusive caminhos compartilhados que o
  cliente selecionado usa.
- `statePath`, quando o estado local existe, e `projectConfigPath`, quando a
  seleção vem de `.pbai4devs/project.json`.

Use `init --purpose agents|product|run|document` para indicar se quer preparar
os agentes, planejar produto, rodar a aplicação ou documentar o que existe.
O objetivo orienta a próxima ação da CLI.

`init --local` está descrito em
[usar o hub apenas no checkout local](installation.md#usar-o-hub-apenas-no-checkout-local).

## Atualização e prévia

`update` usa a versão executada; para escolher outra, fixe-a no nome do
pacote. `sync` usa o que já está em `.pbai4devs`: ele não baixa outra versão.
Ambos conciliam recursos e removem apontamentos obsoletos quando a propriedade
do kit é comprovada. Recursos e configurações próprios permanecem no projeto.
Diretórios antigos sem comprovação de propriedade podem permanecer vazios.
Ao mudar a seleção, pastas compartilhadas continuam quando outro cliente
precisa delas; arquivos adicionais da equipe devem ser preservados.

Antes de aplicar em projeto existente, confira o plano com a versão que
pretende usar. O [guia de atualização][update] mostra a sequência completa.

```console
npx @pathbit/agentdevkit update --dry-run --json
```

Use `init --dry-run --json`, `sync --dry-run --json` ou
`agents codex,claude --dry-run --json` para as outras operações. Examine
`plan`, `conflicts`, `preserved`, `untrackedPaths` e `localIgnore` antes de
aplicar. Conflitos sem solução interrompem a operação; não presuma que uma
colisão de nomes torna um arquivo propriedade do kit.
Ao atualizar uma instalação antiga com regras Claude, a CLI pode preservar
as regras e recusar a operação por escopo ou metadados não verificados,
inclusive com `--force`. Revise os arquivos indicados e suas fontes e
dependências; não apague as regras para contornar a recusa. Um hash registrado
não comprova os metadados atuais nem a ativação efetiva no cliente.
A saída humana mostra até cinco caminhos em conflito; use `--json` para a
lista completa e os motivos disponíveis em `preserved`.
Na migração da 0.0.21, o kit atualiza referências Claude globais com origem
comprovada. A referência Git antiga só é retirada quando o conteúdo exato
é comprovado e o caminho está fora do índice.
Uma referência Markdown existente, integralmente idêntica à gerada e sem
registro anterior, é preservada e pode satisfazer a descoberta sem ser adotada.
Registros históricos de remoção seguem a política anterior e exigem revisão.
As verificações não são atômicas com outras alterações no sistema de arquivos:
evite editar os arquivos envolvidos enquanto a operação estiver em andamento.

## Diagnóstico e sincronização

Use `doctor` para verificar a instalação e `sync --check` para detectar
divergências em relação às fontes instaladas. Os dois comandos só consultam
o projeto. Se houver mudanças propostas, examine `sync --dry-run --json`
antes de executar `sync`. Sem Git, a CLI pode indicar pendência de Git
em `sync --check`.

## Ferramentas

Para preparar um item do catálogo, use `plugins list`, `plugins info <id>` e
`plugins install <id>`. `list` e `info` funcionam antes do `init`; `install` e
`check` usam o kit instalado no projeto. Veja origens, licenças e requisitos no
[guia de plugins](plugins.md).

As ações são `list`, `setup`, `install`, `update`, `check`, `info`, `run`
e `unlock`. Consultar ou executar não instala silenciosamente.
`setup` prepara as ferramentas compatíveis; outros comandos podem receber
um nome ou grupo. Consulte [ferramentas e testes](tools-and-testing.md).

Em `tools`, use `--` antes dos argumentos que pertencem à ferramenta:

```console
npx @pathbit/agentdevkit tools run agent-browser -- --json --help
```

Nesse exemplo, `--json` pertence ao agent-browser. Opções do kit ficam antes
do separador. `--help` e `--version` do kit não exigem um projeto instalado.

## JSON e retorno

Leia os campos estruturados; não dependa da tradução da mensagem.

| Campo | Conteúdo |
| --- | --- |
| `ok`, `command`, `version`, `language`, `target`, `next` | Presentes em toda resposta. |
| `plan`, `conflicts`, `backup`, `error` | Conforme a operação: plano, conflitos, cópia e erro. |
| `preserved` | Caminhos mantidos pelo projeto e o motivo. |
| `untrackedPaths`, `localIgnore` | Estado das regras de ignore. `localIgnore.legacyMigration` mostra a migração do bloco antigo de `.git/info/exclude` e onde ficou a cópia original. |
| `stage`, `maturity` | Em `next --intent product`, após uma inspeção concluída: etapa sugerida e maturidade detectada. Não são aprovações. Sem kit instalado ou com inventário incompleto, `maturity` não é informado. |
| `next[0].references` | Em `next --intent run`: arquivos, relativos ao projeto-alvo, que orientam a execução. |
| `integrations` | Em `next --integrations`, acrescentado à resposta normal: `id`, `name`, `url`, `paths` relativos à raiz e `instruction` por método; `plugin` indica o ID para `plugins info`. |

`next --integrations` funciona antes da instalação. Indica apenas caminhos
padrão reconhecidos e não abre documentos externos, baixa pacotes ou executa
ferramentas. Se o planejamento, a aplicação ou `tools` falhar após uma possível
alteração, `next` nessa resposta orienta preservar arquivos e revisar o estado
antes de retomar; o aviso não cria uma pendência persistente nem impede outra
chamada. Se a própria saída falhar, o JSON pode estar incompleto e não é
recuperado automaticamente.

| Código | Significado |
| --- | --- |
| `0` | Operação concluída; examine também o tipo da resposta. |
| `1` | Falha, conflito ou diagnóstico com pendências. |
| `2` | Argumentos inválidos; ferramentas podem propagar outros códigos. |
| `130` | Seleção interativa cancelada (`E_CANCELLED`); nada foi alterado. |

`doctor` verifica o kit, não o produto inteiro. `next` pode terminar com sucesso
enquanto orienta uma etapa ainda pendente. Depois de `init` ou `update`, siga o
comando copiado da saída para `doctor`, depois `sync --check` e `next`; com
divergências, confira `sync --dry-run --json`. O
[fluxo de trabalho](workflow.md#1-identificar-a-situação) explica como `next`
escolhe a etapa.

## Inventário de um sistema existente

`document` funciona antes da instalação. Na pasta do projeto,
`npx @pathbit/agentdevkit document` mostra o inventário local: manifestos, nomes
de scripts, infraestrutura, amostras de arquivos, testes, documentos e lacunas.
`--json` serve à automação e `--markdown` emite um levantamento com
`status: rascunho`, com os comportamentos pendentes até a leitura das fontes.
`next --intent document` indica `document` e, com o kit instalado, a skill
`documentar-legado`. Veja o
[guia de documentação](documentation.md#documentar-um-sistema-em-uso).

[Wiki](../README.md) · [Solução de problemas](troubleshooting.md)

[update]: installation.md#atualizar-e-escolher-agentes

[reading-pt]: cli.md
[reading-en]: ../en/guides/cli.md
[reading-es]: ../es/guides/cli.md
