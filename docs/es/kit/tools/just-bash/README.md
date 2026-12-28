---
description: Ejecución local de Bash en un entorno virtual.
language: es
---

# Just Bash

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [Vercel Labs][source]. Apache-2.0; Node 24+.
Configuración y canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/just-bash/TOOL.json).

```console
node .pbai4devs/tools/just-bash/SCRIPT.mjs install
node .pbai4devs/tools/just-bash/SCRIPT.mjs run -c 'printf "ok\n"' --json
```

`--root <carpeta>` lee los archivos del disco y bloquea las escrituras de forma
predeterminada.
`--allow-write` habilita las escrituras en un OverlayFS en memoria, que se
descartan al terminar; los archivos del host se conservan.
Usa esta CLI para tareas de shell compatibles; verifica las aplicaciones con sus
pruebas y runtimes reales. Los paquetes quedan en `.local/`.

[Operaciones comunes y plataformas](../README.md).

[source]: https://github.com/vercel-labs/just-bash/tree/main/packages/just-bash

[reading-en]: ../../../../../.pbai4devs/tools/just-bash/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/just-bash/README.md
[reading-es]: README.md
