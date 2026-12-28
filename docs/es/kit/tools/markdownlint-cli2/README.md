---
description: Origen y uso local del linter de Markdown.
language: es
---

# Markdownlint-cli2

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [repositorio oficial](https://github.com/DavidAnson/markdownlint-cli2).
[TOOL.json](../../../../../.pbai4devs/tools/markdownlint-cli2/TOOL.json) define
el paquete npm, el canal `latest` y un probe de lint.

```console
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs install
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs update
node .pbai4devs/tools/markdownlint-cli2/SCRIPT.mjs run README.md
```

La preparación requiere Node 24+/npm; usa JavaScript, sin binario nativo
propio. `check` ejecuta el lint sobre una entrada válida. Los estándares del
proyecto se aplican en `check-resources`; los informes locales quedan en
`.agent-tests/`.

[reading-en]: ../../../../../.pbai4devs/tools/markdownlint-cli2/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/markdownlint-cli2/README.md
[reading-es]: README.md
