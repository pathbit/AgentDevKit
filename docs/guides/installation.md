---
description: Instalação do AgentDevKit e geração local dos agentes.
---

# Instalação

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

O pacote traz o gerador e as fontes compartilhadas. A instalação prepara
`.pbai4devs` e cria somente os apontamentos dos agentes escolhidos.

## Pré-requisitos

Requer [Node.js 24+ com npm e npx](prerequisites.md) no Windows, macOS ou Linux;
Git é opcional. O Node.js serve só à CLI: a aplicação continua usando o próprio
runtime e as próprias ferramentas.

## Instalar

### npm público

O [pacote público no npmjs](https://www.npmjs.com/package/@pathbit/agentdevkit)
é o caminho principal e funciona sem conta. Na pasta do projeto, use `@latest`
para a versão mais recente ou troque `<versão>` pelo número publicado para
repetir a mesma instalação.

```console
npx @pathbit/agentdevkit@latest init
npx @pathbit/agentdevkit@<versão> init
```

Se o npm pedir confirmação para baixar o pacote, confirme para continuar.

No menu, as setas navegam, **Espaço** marca, **Enter** confirma e **Esc**
cancela. Para trocar a seleção depois, execute
`npx @pathbit/agentdevkit agents --select`.

O kit não instala as ferramentas da aplicação nem os clientes de código durante
`init`.

### pnpm e Yarn

Se já usa outro gerenciador, o comando equivalente executa o mesmo pacote do
npmjs sem adicioná-lo às dependências do projeto:

| Gerenciador | Comando |
| --- | --- |
| [pnpm][pnpm-install] | `pnpm dlx @pathbit/agentdevkit@latest init` |
| [Yarn moderno][yarn-install] | `yarn dlx @pathbit/agentdevkit@latest init` |
| [Bun][bun-install] | `bun x @pathbit/agentdevkit init` |

Yarn Classic (1.x) não tem `dlx`. Para fixar a versão, troque `@latest` por
`@<versão>`. Para gerar JSON com Yarn, use `--json` na CLI e `-q` após `dlx`.
Com política de idade mínima no gerenciador ([pnpm][pnpm-age],
[Yarn][yarn-age]), uma versão recém-publicada pode não resolver: aguarde ou use
`npx`.

### Tarball da release ou código da `main`

A primeira linha usa o arquivo `.tgz` de uma
[versão publicada](https://github.com/pathbit/AgentDevKit/releases/latest);
troque `<versão>` pelo número dela. A segunda executa a versão em
desenvolvimento da branch `main` e exige
[Git instalado](https://git-scm.com/install/).

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<versão>/agentdevkit-<versão>.tgz init --lang pt --purpose agents
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang pt --purpose agents
```

<!-- markdownlint-enable MD013 -->

O npm 12 ou posterior exige `--allow-remote=root` e `--allow-git=root` para
essas origens. No npm 11 ou anterior, omita as duas opções.
[Opções oficiais do npm](https://docs.npmjs.com/cli/v12/commands/npm-install/#allow-remote)

O mesmo pacote também está no GitHub Packages, que exige token para baixar; veja
[como instalar por lá](../maintainers/packages.md#instalar-pelo-github-packages).

### Opções e verificação

No primeiro uso interativo, `init` pergunta o idioma, os agentes e o objetivo
que faltarem; em terminais sem suporte ao menu, digite os IDs separados por
vírgulas. `--json`, `--yes`, `--dry-run` ou a ausência de terminal interativo
evitam as perguntas: valem as opções explícitas, depois a seleção salva e, por
último, `none`, que prepara só as instruções compartilhadas e `AGENTS.md`. Com
idioma e clientes explícitos, use `--purpose` para indicar o objetivo.
`--agents all` seleciona todos os clientes ativos; veja a
[lista de clientes][clients] e as demais opções na [CLI](cli.md).

Ao final de `init`, confira se `AGENTS.md` e a pasta `.pbai4devs` existem
na raiz do projeto. Rode o diagnóstico com a mesma versão que instalou.
Este exemplo usa `@latest`, como o começo rápido.

```console
npx @pathbit/agentdevkit@latest --version
npx @pathbit/agentdevkit@latest doctor
```

Em um projeto com Git, execute também
`npx @pathbit/agentdevkit@latest sync --check`. A verificação deve indicar
que os apontamentos dos clientes escolhidos estão sincronizados. Sem Git,
`doctor` pode apontar uma pendência nas regras locais do Git.
[Diagnóstico e sincronização][diagnostics]

Consulte `npx @pathbit/agentdevkit@latest next` para retomar pelo objetivo do
projeto e o [guia de plugins](plugins.md) para preparar ferramentas.

### Simular em um projeto existente

Na raiz do projeto, use o mesmo idioma e cliente na simulação e na aplicação.
Neste exemplo, o cliente é Codex:

```console
npx @pathbit/agentdevkit init --lang pt --agents codex --dry-run
```

O plano lista mudanças e conflitos. Acrescente `--json` para consultar a lista
completa e os motivos de preservação. Depois da revisão, execute o mesmo
`init` sem `--dry-run`. Para instalar só as instruções compartilhadas, use
`--agents none` nos dois comandos. Se o kit já está instalado, simule
[`update`](#atualizar-e-escolher-agentes). Em um monorepo, escolha a raiz
onde a equipe mantém as instruções e abra o agente nesse mesmo diretório.

### Usar o hub apenas no checkout local

Use `init --local` quando quiser manter o hub `.pbai4devs` no seu checkout.
O kit grava a regra em `.pbai4devs/.gitignore`. Isso também ajuda quando um
validador do projeto usa a listagem do Git para selecionar seus próprios
arquivos. Na pasta do projeto, simule a instalação.

```console
npx @pathbit/agentdevkit init --local --agents none --lang pt --dry-run
```

Revise o plano e repita o comando sem `--dry-run`. O mesmo `init --local`
ativa o modo em uma instalação existente. Use `doctor` e `sync --check`
na mesma pasta para conferir o resultado. `update` e `sync` preservam a
escolha salva.

A regra vale para arquivos ainda não rastreados dentro de `.pbai4devs`; o que já
está rastreado continua rastreado. `AGENTS.md`, arquivos dos clientes e
artefatos de teste dependem das regras do projeto.

## O que fica no projeto

| Conteúdo | Tratamento |
| --- | --- |
| `.pbai4devs` com recursos e templates | Fonte compartilhada do kit. |
| Recursos nos clientes | Apontamentos locais; podem aparecer no Git. |
| Entradas da raiz criadas pelo kit | Arquivos locais gerados. |
| Índices, manifesto e seleção | Derivados locais; confira o ignore do kit. |
| Arquivos humanos | Confira o plano e os limites abaixo. |
| Downloads e resultados de testes | Locais; confira as regras do projeto. |
| `.pbai4devs/LICENSE` | Licença MIT do kit, copiada do pacote. |

As atualizações preservam ACLs e atributos estendidos suportados pela cópia
nativa da plataforma. No macOS, ACLs que negam escrita, flags de proteção e
metadados cuja leitura falha continuam bloqueando a alteração. A verificação
de diretórios, mudanças simultâneas e ACLs no Windows tem limites; confira
[conflitos e backups](troubleshooting.md#conflitos-e-backups) antes de restaurar.

O gerador completo permanece no pacote npm. Ele não copia `bin/`, `src/`,
`scripts/release/` ou os testes do produto para o projeto atendido.
Instalar o kit não inicia uma aplicação nem instala todas as ferramentas.
`init`, `sync` e `update` guardam dados de recuperação em `.pbai4devs/.local/`
e não criam a pasta `.agent-tests/`.
A licença existente na raiz do projeto não é substituída. A cópia do hub
identifica a licença dos recursos do AgentDevKit, sem redefinir a do projeto.

## Git e migração

O ignore de `.pbai4devs` controla somente sua própria árvore. O kit preserva
a configuração Git, o índice e as regras de ignore do projeto. Apontamentos,
resultados e arquivos privados podem aparecer no Git. Antes de adicioná-los,
confira o status e ajuste as regras do projeto.

Ignorar não remove arquivos já rastreados; a equipe decide como ajustar o
rastreamento. `--dry-run` e `sync --check` não alteram o índice. `doctor` e
`sync --check` também apontam credenciais visíveis e artefatos já rastreados.

## Recriar os agentes a partir do Git

Depois de instalar o kit, crie `.pbai4devs/project.json` para registrar
os clientes e o idioma da equipe. Este exemplo usa Codex e Claude.

```json
{"schemaVersion": 1, "language": "pt", "clients": ["codex", "claude"]}
```

Versione o hub e esse arquivo. Use as regras de ignore do projeto para manter
locais as pastas geradas para os clientes. Se já houver um `AGENTS.md` ou
`CLAUDE.md` da equipe, mantenha o arquivo e acrescente um link para
`.pbai4devs/INSTRUCTIONS.md`.

Após clonar, execute na raiz com [Node.js 24+](prerequisites.md). O comando usa
as fontes do próprio repositório e dispensa acesso ao npm.

```console
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs --check
```

Esses comandos recriam os apontamentos, mas não gravam o estado local. Até
executar `npx @pathbit/agentdevkit sync` uma vez, `doctor` e `sync --check`
terminam com código 1 e indicam `missing: .pbai4devs/state/agentdevkit.json`.
Com `project.json` no repositório, mude clientes e idioma editando esse arquivo
e executando `sync`: `agents add`, `agents remove`, `agents --select` e `lang
<idioma>` respondem `E_PROJECT_CONFIG`.

Para atualizar as fontes distribuídas pelo kit e reaplicar a seleção, confira
o plano e execute a atualização com uma versão que reconheça `project.json`.

```console
npx --yes @pathbit/agentdevkit@latest update --dry-run
npx --yes @pathbit/agentdevkit@latest update
```

Com `.pbai4devs/source-lock.json` no repositório, o kit usa os hashes desse
arquivo para saber o que pode atualizar; versione o hub e o lock depois de
revisar o diff.

## Atualizar e escolher agentes

Use a versão desejada do pacote para planejar e aplicar a atualização. Por
exemplo, para usar a versão marcada como `latest` no npm:

```console
npx @pathbit/agentdevkit@latest update --dry-run --json
```

Revise `plan`, `conflicts` e `preserved`. Depois da revisão, aplique o plano
usando a versão indicada no campo `version` da resposta JSON. No comando
abaixo, substitua `VERSÃO` pelo número exibido:

```text
npx @pathbit/agentdevkit@VERSÃO update
```

Use `doctor` e, com Git, `sync --check` depois da atualização.

A seleção salva continua válida. Para ajustá-la, consulte `agents`, então
use `agents add cursor` para acrescentar ou `agents remove cursor` para
retirar apenas esse cliente. `agents codex,claude` substitui a lista
completa e `agents none` mantém só os recursos compartilhados. As mudanças
de seleção aceitam `--dry-run`.

`sync` usa as fontes já instaladas e não baixa outra versão. Veja todos os
comandos na [referência da CLI](cli.md) e o código `E_UPGRADE` na
[solução de problemas](troubleshooting.md).

Para atualizar instalações com pastas antigas do Antigravity, Kimi ou Gemini
CLI, consulte a [migração de clientes][migracao].

## Preservação dos arquivos

Skills e outros recursos próprios podem coexistir com os do kit. Um nome
igual não comprova propriedade: conteúdo humano e arquivos adicionais não
devem ser descartados para reconstruir apontamentos. Remoções automáticas
ficam restritas a arquivos obsoletos cuja propriedade possa ser comprovada.
`--force` não autoriza substituir conteúdo próprio; backups ficam em
`.pbai4devs/.local/` e devem ser revisados quando houver reparo gerenciado.

Em entradas como `AGENTS.md` ou `CLAUDE.md` e em recursos nativos compatíveis,
o kit pode acrescentar uma referência delimitada:

```markdown
<!-- BEGIN AGENTDEVKIT -->
Leia e siga [origem](caminho/para/.pbai4devs/recurso.md).
<!-- END AGENTDEVKIT -->
```

O texto e o frontmatter humanos permanecem; a referência usa o caminho real
do recurso. Um arquivo que não possa receber o bloco é preservado e informado,
sem prometer a adição do apontamento. Repetir a operação não duplica o bloco.
Edite suas instruções fora do bloco gerado. Nomes de entradas
com caixa diferente são reaproveitados quando há uma única opção.
Configurações que não são instruções não recebem uma mesclagem arbitrária.
Arquivos mistos não passam a pertencer ao kit. Sua visibilidade para o Git
também depende da regra aplicada à pasta do cliente.

Links simbólicos preexistentes são preservados sem atravessá-los. O campo
`preserved` lista caminhos próprios encontrados no planejamento ou em colisões,
sem inventariar rotas não examinadas. A ausência de um caminho não prova que ele
foi verificado ou preservado. Um formato não suportado ou um bloco alterado é
informado; `--force` não permite apagar instruções humanas para reconstruir um
apontamento.

Essa preservação não autoriza trocar arquivos gerenciados por links. Links
em caminhos já pertencentes ao kit, no hub, no estado ou em ferramentas
continuam sujeitos à recusa de segurança. Nenhum link humano é adotado como
propriedade do kit, e `--force` não o substitui.

Arquivos humanos continuam pertencendo à equipe, inclusive quando contêm um
link. Se uma atualização falhar, o kit preserva o estado parcial e mostra
como consultar o diário e comparar o projeto com a cópia anterior.
Siga o [procedimento de recuperação](troubleshooting.md#retomar-após-uma-interrupção)
antes de retomar a operação.

O [fluxo de trabalho](workflow.md) orienta a próxima etapa do projeto.
Se houver erro, consulte [solução de problemas](troubleshooting.md).

[Wiki](../README.md) · [Spec de segurança][spec]

[clients]: ../../.pbai4devs/COMPATIBILIDADE.md
[diagnostics]: cli.md#diagnóstico-e-sincronização
[migracao]: ../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[spec]: ../specs/security-ecosystem/SPEC.md

[pnpm-install]: https://pnpm.io/installation
[yarn-install]: https://yarnpkg.com/getting-started/install
[pnpm-age]: https://pnpm.io/settings/dependency-resolution#minimumreleaseage
[yarn-age]: https://yarnpkg.com/configuration/yarnrc#npmMinimalAgeGate
[bun-install]: https://bun.sh/docs/installation

[reading-pt]: installation.md
[reading-en]: ../en/guides/installation.md
[reading-es]: ../es/guides/installation.md
