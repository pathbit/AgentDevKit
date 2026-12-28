---
description: Origem e uso local do Markdown lint.
language: pt-BR
---

# Markdownlint-cli2

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origem: [repositório oficial](https://github.com/DavidAnson/markdownlint-cli2).
O [TOOL.json](../../../../../.pbai4devs/tools/markdownlint-cli2/TOOL.json) define o pacote npm, canal `latest` e um probe de lint.

```console
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs install
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs update
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs run README.md
```

Exige Node 24+/npm para o preparo; usa JavaScript, sem binário nativo próprio.
`check` executa lint numa entrada válida. A aplicação dos padrões do projeto
fica em `check-resources`; relatórios locais ficam em `.agent-tests/`.

[reading-en]: ../../../../../.pbai4devs/tools/markdownlint-cli2/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/markdownlint-cli2/README.md
