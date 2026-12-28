---
description: Validación de guiones de grabación y grabaciones locales del navegador.
language: es
---

# Webreel

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [documentación oficial](https://webreel.dev). Apache-2.0; Node 24+.
Configuración y canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/webreel/TOOL.json).

```console
node .pbai4devs/tools/webreel/SCRIPT.mjs install
node .pbai4devs/tools/webreel/SCRIPT.mjs run validate -c script.json
node .pbai4devs/tools/webreel/SCRIPT.mjs run record --dry-run -c script.json
```

Para grabar, apunta `CHROME_HEADLESS_PATH`, `CHROME_PATH` y `FFMPEG_PATH` a
ejecutables existentes; sin esos overrides, la CLI descarga en `~/.webreel`.
`validate`, `record --dry-run` y los probes no necesitan esas descargas.
Guarda los videos, fotogramas y capturas en `.agent-tests/`; versiona los
guiones de grabación.

Adaptador: macOS x64/ARM64, Linux x64 y Windows x64. Otras arquitecturas
requieren ejecutables compatibles mediante override y validación antes de
ampliar [TOOL.json](../../../../../.pbai4devs/tools/webreel/TOOL.json).
[Operaciones comunes](../README.md).

[reading-en]: ../../../../../.pbai4devs/tools/webreel/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/webreel/README.md
[reading-es]: README.md
