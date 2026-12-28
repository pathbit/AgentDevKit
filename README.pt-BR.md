# PathBit AI - AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]
· [Pacote no npmjs][npm-package] · [Versões no GitHub][github-releases]

[![npm][npm-badge]][npm-package] [![MIT][license-badge]](LICENSE)

O AgentDevKit instala em `.pbai4devs` um conjunto único de instruções,
skills e comandos para agentes de código e gera os apontamentos para os
clientes que você usa:
[Codex, Claude, Cursor, Copilot, OpenCode e outros][clients].

## Começo rápido

Requer [Node.js 24+ com npm][prerequisites]. Na pasta do projeto:

```console
npx --yes @pathbit/agentdevkit@latest init --lang pt
```

Marque os agentes com **Espaço** e confirme com **Enter**. O kit cria
`.pbai4devs/` e `AGENTS.md` na raiz e as pastas dos clientes escolhidos.
Sem menu (automação ou terminal simples), informe os IDs:

```console
npx @pathbit/agentdevkit init --lang pt --agents codex,claude --dry-run
npx @pathbit/agentdevkit init --lang pt --agents codex,claude
```

Abra o projeto no seu agente de código e peça:

> Leia o AGENTS.md e o README. Mostre os comandos do projeto e proponha um
> primeiro passo. Por enquanto, só leia os arquivos.

[Outras formas de instalar][install]: pnpm, Yarn, versão fixa e GitHub.

## Depois de instalar

| Quero… | Rode no terminal |
| --- | --- |
| Conferir a instalação | `npx @pathbit/agentdevkit doctor` |
| Trocar os agentes | `npx @pathbit/agentdevkit agents --select` |
| Saber o próximo passo | `npx @pathbit/agentdevkit next` |
| Rodar uma aplicação existente | `npx @pathbit/agentdevkit next --intent run` |
| Documentar o sistema | `npx @pathbit/agentdevkit document` |
| Simular a atualização do kit | `npx @pathbit/agentdevkit@latest update --dry-run` |

## Documentação

- [Instalação e atualização][install] · [Pré-requisitos][prerequisites]
- [Fluxo de trabalho][workflow] · [Referência da CLI][cli]
- [Solução de problemas][help] · [Clientes compatíveis][clients]
- [Todos os guias](docs/pt-BR/README.md) · [Changelog](docs/pt-BR/CHANGELOG.md)

## Desenvolver este repositório

```console
npm ci --ignore-scripts
npm run check
npm test
```

Veja [Contribuir](docs/pt-BR/CONTRIBUTING.md) e o
[guia de desenvolvimento](docs/pt-BR/maintainers/development.md).

---

## Contribuição e proteção de branches

Envie o pull request do seu fork para `main`. Consulte o
[guia de contribuição](docs/pt-BR/CONTRIBUTING.md) para rodar as
verificações antes de enviar.

Encontrou um problema ou tem uma ideia? [Abra uma issue][issues] pelos
[formulários de contribuição](docs/pt-BR/maintainers/community.md).

---

## 📄 Licença

Distribuído sob a [licença MIT](LICENSE).
A instalação inclui a licença do kit em `.pbai4devs/LICENSE` e preserva
a licença e os arquivos próprios do seu projeto.

[cli]: docs/pt-BR/guides/cli.md
[help]: docs/pt-BR/guides/troubleshooting.md
[install]: docs/pt-BR/guides/installation.md
[prerequisites]: docs/pt-BR/guides/prerequisites.md
[clients]: .pbai4devs/COMPATIBILITY.md
[workflow]: docs/pt-BR/guides/workflow.md
[issues]: https://github.com/pathbit/AgentDevKit/issues/new/choose
[github-releases]: https://github.com/pathbit/AgentDevKit/releases
[npm-package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[npm-badge]: https://img.shields.io/npm/v/%40pathbit%2Fagentdevkit
[license-badge]: https://img.shields.io/badge/license-MIT-blue

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md

---

Developed with ❤️ by [PathBit](https://www.pathbit.com.br/)
