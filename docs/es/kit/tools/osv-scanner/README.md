---
description: Instalación local revisada de osv-scanner.
language: es
---

# osv-scanner

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Compara las dependencias con bases de datos de vulnerabilidades descargadas de
antemano.

Versión revisada: **2.7.1**. Licencia: [Apache-2.0](https://github.com/google/osv-scanner/blob/v2.7.1/LICENSE).
Las descargas proceden del [release oficial](https://github.com/google/osv-scanner/releases/tag/v2.7.1);
cada plataforma tiene un SHA-256 fijado en `TOOL.json`.

`SCRIPT.mjs install` descarga y verifica el ejecutable. `update` aplica la
versión revisada del catálogo; no selecciona `latest` sin revisión. `check`
verifica la integridad y la versión sin red; `run` conserva los argumentos y el
código de salida.
Usa `node .pbai4devs/tools/osv-scanner/SCRIPT.mjs <acción>`.

Usa `--offline` para impedir consultas durante el análisis. Actualizar las bases
de datos es una operación aparte; que falte una base de datos no significa que
no haya vulnerabilidades.

Los binarios, las cachés y los resultados quedan en local e ignorados. La CLI no
requiere cuenta ni pago. Consulta el [gestor](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/osv-scanner/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/osv-scanner/README.md
[reading-es]: README.md
