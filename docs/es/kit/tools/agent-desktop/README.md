---
description: Origen y uso local opcional de agent-desktop.
language: es
---

# Agent-desktop

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [instalación oficial](https://agent-browser.dev/desktop/installation).
[TOOL.json](../../../../../.pbai4devs/tools/agent-desktop/TOOL.json) define el
paquete npm, el canal `latest`, las plataformas y el probe.

```console
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs install
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs update
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs run status
```

Usa `check` para comprobar la instalación y `run version` para ver la versión.
El script usa `AGENT_DESKTOP_HOME` en `.local/state`, sin cambiar `HOME`.
La preparación común requiere Node 24+/npm. La interacción depende del SO:
[macOS 13+ y permisos](https://agent-browser.dev/desktop/platforms/macos),
[Linux con glibc y una sesión AT-SPI](https://agent-browser.dev/desktop/platforms/linux),
o un Windows compatible. Instalar no concede permisos ni abre aplicaciones.
Antes de actuar, lee `run skills get desktop` y `run skills get platform`.

[reading-en]: ../../../../../.pbai4devs/tools/agent-desktop/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/agent-desktop/README.md
[reading-es]: README.md
