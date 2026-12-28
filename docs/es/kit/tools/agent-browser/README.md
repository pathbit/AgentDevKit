---
description: Origen y uso local de agent-browser.
language: es
---

# Agent-browser

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [instalación oficial](https://agent-browser.dev/installation).
[TOOL.json](../../../../../.pbai4devs/tools/agent-browser/TOOL.json) define el
paquete npm, el canal `latest`, las plataformas y el probe. El campo
`executables` declara los binarios que reciben permiso de ejecución durante la
preparación POSIX, sin habilitar los scripts de instalación del paquete.

```console
node .pbai4devs/tools/agent-browser/SCRIPT.mjs install
node .pbai4devs/tools/agent-browser/SCRIPT.mjs update
node .pbai4devs/tools/agent-browser/SCRIPT.mjs run --version
```

Usa `check` para comprobar la instalación e `info` para ver su configuración.
La preparación requiere Node 24+/npm. Usa un Chrome/Chromium existente mediante
`run --executable-path <ruta> ...`; el script no descarga un navegador.
El lanzador publicado para Windows ARM64 puede usar el binario x64 en
emulación.
Antes de automatizar, lee `run skills get core` de la versión instalada.
Los paquetes y los registros de instalación quedan en `.local/`; el estado
propio de la CLI puede usar `~/.agent-browser`, según la
[configuración oficial](https://agent-browser.dev/configuration). El script no
cambia `HOME`. Las pruebas usan su propia sesión y la cierran al terminar.

Si el navegador rechaza el nombre de la sesión por la longitud del socket Unix,
define `AGENT_BROWSER_SOCKET_DIR` con un directorio privado de ruta corta. Esto
puede hacer falta al ejecutar pruebas en una carpeta temporal muy anidada en
macOS.

[reading-en]: ../../../../../.pbai4devs/tools/agent-browser/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/agent-browser/README.md
[reading-es]: README.md
