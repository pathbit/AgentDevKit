---
description: Código fuente de dependencias con una caché local aislada.
language: es
---

# Opensrc

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [Vercel Labs][source]. Apache-2.0; Node 24+ y Git para obtener el
código fuente.
Configuración y canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/opensrc/TOOL.json).

```console
node .pbai4devs/tools/opensrc/SCRIPT.mjs install
node .pbai4devs/tools/opensrc/SCRIPT.mjs run list --json
node .pbai4devs/tools/opensrc/SCRIPT.mjs run path --help
```

El instalador usa `--ignore-scripts`: el paquete incluye los binarios nativos, y
su `postinstall` puede cambiar lanzadores globales. `OPENSRC_HOME` dirige el
código fuente y el índice a `.local/cache/`. `path package@version` descarga el
código fuente que falte en la caché; `list --json` consulta el índice. Las
descargas de código fuente responden a las necesidades de la tarea; las
dependencias de la aplicación se deciden después de los documentos de producto.

Admite macOS/Linux x64 y ARM64, Linux musl y Windows x64. El release actual no
incluye un binario para Windows ARM64.
[Operaciones comunes](../README.md).

[source]: https://github.com/vercel-labs/opensrc/tree/main/packages/opensrc

[reading-en]: ../../../../../.pbai4devs/tools/opensrc/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/opensrc/README.md
[reading-es]: README.md
