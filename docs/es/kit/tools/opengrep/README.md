---
description: Instalación local revisada de opengrep.
language: es
---

# opengrep

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Ejecuta reglas SAST almacenadas en el proyecto.

Versión revisada: **1.33.1**. Licencia: [LGPL-2.1](https://github.com/opengrep/opengrep/blob/v1.33.1/LICENSE).
Las descargas proceden del [release oficial](https://github.com/opengrep/opengrep/releases/tag/v1.33.1);
cada plataforma tiene un SHA-256 fijado en `TOOL.json`.

`SCRIPT.mjs install` descarga y verifica el ejecutable. `update` aplica la
versión revisada del catálogo; no selecciona `latest` sin revisión. `check`
verifica la integridad y la versión sin red; `run` conserva los argumentos y el
código de salida.
Usa `node .pbai4devs/tools/opengrep/SCRIPT.mjs <acción>`.

Usa `--config` con reglas locales y `--disable-version-check`. En modo local no
uses `auto` ni URL de reglas.

Los binarios, las cachés y los resultados quedan en local e ignorados. La CLI no
requiere cuenta ni pago. Consulta el [gestor](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/opengrep/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/opengrep/README.md
[reading-es]: README.md
