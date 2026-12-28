---
description: Validação de roteiros e gravações locais de navegador.
language: pt-BR
---

# Webreel

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origem: [documentação oficial](https://webreel.dev). Apache-2.0; Node 24+.
Configuração e canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/webreel/TOOL.json).

```console
node .pbai4devs/tools/webreel/SCRIPT.mjs install
node .pbai4devs/tools/webreel/SCRIPT.mjs run validate -c roteiro.json
node .pbai4devs/tools/webreel/SCRIPT.mjs run record --dry-run -c roteiro.json
```

Para gravar, informe os executáveis existentes em `CHROME_HEADLESS_PATH`,
`CHROME_PATH` e `FFMPEG_PATH`; sem os overrides o CLI baixa em `~/.webreel`.
`validate`, `record --dry-run` e os probes dispensam esses downloads.
Salve vídeos, frames e capturas em `.agent-tests/`; versione os roteiros.

Adaptador: macOS x64/ARM64, Linux x64 e Windows x64. Outras arquiteturas
exigem executáveis compatíveis por override e validação antes de ampliar o
[TOOL.json](../../../../../.pbai4devs/tools/webreel/TOOL.json). [Operações comuns](../README.md).

[reading-en]: ../../../../../.pbai4devs/tools/webreel/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/webreel/README.md
