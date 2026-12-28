---
description: Guia rápido para desenvolver e validar o AgentDevKit.
---

# Desenvolver o AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comece com Git, Node.js 24+ e npm. `npm ci` remove `node_modules` antes de
instalar; preserve qualquer conteúdo local dessa pasta. Na raiz do checkout:

```console
npm ci --ignore-scripts
npm run check
npm test
```

A branch `main` recebe as mudanças e é a origem das releases. A publicação
automática depende do CI aprovado na `main` e da versão do pacote.

`npm run check` confere estrutura e links. Para incluir o lint Markdown,
prepare `markdownlint-cli2` pelo
[script de ferramentas](../../../.pbai4devs/scripts/prepare-tools/README.md).
O perfil `npm run verify` prepara a ferramenta antes da checagem.

## Ambiente Compose

A aplicação é uma CLI: cada execução termina e não abre porta nem mantém
serviço, banco ou volume. Para executá-la em Linux isolado, instale Docker com
Compose e GNU Make (os alvos exigem um shell POSIX) e disponibilize a imagem
uma vez:

```console
docker pull node:24-bookworm
make doctor
make up
```

`make up` imprime a versão usando a imagem local, sem rede no container e com
o checkout montado somente para leitura; não testa o pacote publicado.
`make down` e `make logs` explicam o ciclo sem remover recursos Docker. Sem
Make, consulte a ajuda da CLI com:

```console
cd infra/compose
docker compose -p adk-cli -f compose.local.yml run --rm --pull never cli
```

| Alvo | O que faz |
| --- | --- |
| `make setup` | Verifica os pré-requisitos e usa `npm ci --ignore-scripts`; recusa executar se `node_modules` já existir. |
| `make lint`, `make test` | Encaminham aos comandos npm acima. |
| `make build` | Grava em `.agent-tests/release/<versão>/`; recusa uma pasta da mesma versão já existente. |

Antes de outro build, revise e preserve o artefato anterior em outro local e
evite builds simultâneos: a verificação do Makefile não é atômica. `npm run
build` e `npm run verify` não usam essa proteção do Make: reutilizam uma saída
equivalente ou recusam uma divergência, preservando a pasta anterior. Após
verificar o pacote, `verify` cria uma cópia marcada em diretório exclusivo em
`.agent-tests/release/` ou em `RUNNER_TEMP`, quando definido; revise cópias e
resíduos antes de removê-los.

No Windows, use Docker Desktop configurado para containers Linux; essa
configuração ainda precisa ser verificada nesse sistema. O `.dockerignore`
limita futuros contextos de build e não filtra o conteúdo de uma montagem bind
do Compose; padrões amplos como `tmp`, `temp` e diretórios `playwright*` também
excluem código com esses nomes no contexto.

## Onde trabalhar

| Pasta | Conteúdo |
| --- | --- |
| [`src/`](../../../src/README.pt-BR.md) | Código da CLI e do instalador. |
| [`bin/`](../../../bin/README.pt-BR.md) | Executável do pacote. |
| [`tests/`][tests] | Testes do produto. |
| [`scripts/`][scripts] | Verificação, build e publicação. |
| [`examples/`][examples] | Exemplos para estudar o resultado. |
| [`.pbai4devs/`](../../../.pbai4devs/README.md) | Recursos compartilhados dos agentes. |
| [`docs/`](../README.md) | Guias, decisões e especificações. |

O executável em `bin/` verifica o runtime antes de carregar a entrada em
`src/cli.mjs`. A CLI aplica a barreira de recuperação antes de despachar
as operações. `src/install.mjs` expõe o planejamento e a aplicação usados
pela CLI e pelos testes. Veja a [arquitetura dos módulos][architecture].

Ao mudar um comando, confira argumentos, ajuda, saída JSON e idiomas.
Ao mudar um utilitário de propriedade, publicação ou recuperação em
`.pbai4devs/scripts/lib/`, confira o fluxo da CLI e o
[sincronizador instalado][sync].

## Escolha a próxima ação

| Objetivo | Comando |
| --- | --- |
| Conhecer os comandos da CLI local | `npm run cli -- --help` |
| Executar um comando com o código local | `npm run cli -- <comando>` ou `node bin/agentdevkit.mjs <comando>` |
| Rodar o código local em outro projeto | `node bin/agentdevkit.mjs next --intent run --target "../Meu projeto"` |
| Testar o menu de agentes no checkout | `npm run cli -- init` ou `npm run cli -- agents --select` |
| Gerar exemplos a partir das fontes publicáveis | `npm run examples` |
| Executar os oito cenários de exemplo | `npm run test:examples` |
| Conferir recursos e documentação | `npm run check` |
| Testar o produto | `npm test` |
| Provar as CLIs do catálogo Vercel já instaladas | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_VERCEL.mjs` |
| Provar o desktop (sessão gráfica e Chrome) | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_DESKTOP.mjs` |
| Verificar tudo e o pacote real | `npm run verify` |
| Gerar somente o tarball, preservando uma release existente | `make build` |

`generate` é um alias para gerar os exemplos. `agents:sync` sincroniza uma
configuração local de agentes do próprio checkout, quando adotada de forma
explícita. Os comandos npm de exemplos usam as fontes publicáveis do hub.
Para avaliar a seleção de um projeto, execute o [script de maturidade][maturity]
instalado nele.

Edite fontes e templates, não os arquivos gerados. Testes e fixtures entram
no Git; relatórios e caches ficam locais. Os exemplos gerados vão para uma pasta
temporária fora de Git. Antes de
enviar uma alteração, siga [contribuição](../CONTRIBUTING.md) e a
[revisão de entrega][review]. A [publicação](maintenance.md) reaproveita o
artefato aprovado pelo CI.

[Wiki](../README.md) · [Exemplos][examples]

[review]: ../../../.pbai4devs/commands/review-delivery/COMMAND.md
[architecture]: ../../../src/README.pt-BR.md
[sync]: ../../../.pbai4devs/scripts/sync-agents/README.md
[maturity]: ../../../.pbai4devs/scripts/test-maturity/README.md
[tests]: https://github.com/pathbit/AgentDevKit/tree/main/tests
[scripts]: https://github.com/pathbit/AgentDevKit/tree/main/scripts
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-en]: ../../maintainers/development.md
[reading-pt]: development.md
[reading-es]: ../../es/maintainers/development.md
