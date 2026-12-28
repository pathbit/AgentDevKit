---
description: Como desenvolver, verificar e documentar o AgentDevKit.
---

# Contribuir

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Use [issues][issues] para bugs e propostas. Descreva o contexto, a versão e
os passos necessários, removendo segredos e dados privados.

## Preparar o checkout

Instale [Git][git-download] e [Node.js 24+ com npm][runtime]. Na raiz
do checkout, use o `package-lock.json` do repositório com `npm ci`.

```console
git clone https://github.com/pathbit/AgentDevKit.git
cd AgentDevKit
npm ci --ignore-scripts
npm run check
```

O checkout contém fontes. Execute `npm run examples` para explorar os agentes
em uma pasta temporária fora de Git, informada pelo comando.
Para escolher um destino local ignorado, consulte o guia em
[`examples/`](https://github.com/pathbit/AgentDevKit/blob/main/examples/README.pt-BR.md).

A branch `main` recebe as mudanças e é a origem das releases. Abra pull
requests do seu fork para `main`. O [guia de manutenção][release] explica a
publicação.

## Escolher a origem da mudança

| Mudança | Origem |
| --- | --- |
| CLI e instalação | `src/` e `bin/` |
| Layout dos clientes | `.pbai4devs/templates/clients/` |
| Skills, regras e comandos | Respectivas pastas em `.pbai4devs/` |
| Automação compartilhada | `.pbai4devs/scripts/` |
| CI e publicação | `scripts/release/` e workflows do GitHub |
| Testes do produto | `tests/` |
| Exemplos de uso | `examples/` e gerador compartilhado |
| Ajuda e exemplos | `docs/` e README do recurso |

Leia o [guia do código-fonte][source] e o [design](product/design.md).
Modifique fontes e templates, não catálogos, estado ou arquivos dos clientes.

Todo documento, inclusive os do kit, existe em inglês, português e espanhol;
veja [idiomas](maintainers/languages.md). Para melhorar um guia, localize as três
versões pelo seletor de idiomas.
Documente o que instalar, onde baixar, em qual pasta executar o comando e
qual resultado esperar. Rode o exemplo em uma pasta de teste. Mantenha os
mesmos pré-requisitos, comandos e resultados em PT-BR, inglês e espanhol.

## Verificar e enviar

Para mudanças só em Markdown, comece com `npm run check`. Ele confere a
estrutura do kit, os links e o
[idioma dos arquivos](maintainers/languages.md). Para mudanças no código, siga
também a rotina de testes abaixo.

```console
npm test
npm run test:infra
npm run check
```

Escolha verificações adicionais pelo impacto da mudança. Instalação exige
projetos novos e existentes; Git exige preservação do índice e dos arquivos;
distribuição exige o pacote real. Consulte [testes][tests].
O [guia de desenvolvimento][source] explica como incluir o lint Markdown.

Mantenha testes e fixtures versionados. Relatórios, capturas, downloads,
apontamentos e preferências locais ficam ignorados. Revise o diff antes de
enviar e confirme que ele contém somente fontes e mudanças intencionais.

Atualize a documentação e use a [revisão de entrega][review] para reunir
critérios, evidências e revisão independente. O PR deve explicar problema,
solução e validação. Siga as [regras Git][git]. A [publicação][release] reutiliza
o artifact aprovado do CI da `main`. O mesmo tarball segue para o
[npm público e o GitHub Packages][package], com autenticação do workflow.
Mantenha tokens fora do código e do `.npmrc` versionado.

[Wiki](README.md) · [Licença MIT](../../LICENSE)

[runtime]: guides/prerequisites.md
[git-download]: https://git-scm.com/install/
[issues]: https://github.com/pathbit/AgentDevKit/issues
[source]: maintainers/development.md
[tests]: guides/tools-and-testing.md
[review]: ../../.pbai4devs/commands/review-delivery/COMMAND.md
[git]: ../../.pbai4devs/rules/git/RULE.md
[release]: maintainers/maintenance.md
[package]: maintainers/packages.md

[reading-en]: ../../CONTRIBUTING.md
[reading-pt]: CONTRIBUTING.md
[reading-es]: ../es/CONTRIBUTING.md
