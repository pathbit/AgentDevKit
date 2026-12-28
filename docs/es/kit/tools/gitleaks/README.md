---
description: Instalación local revisada de gitleaks.
language: es
---

# gitleaks

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Busca secretos en los archivos y en el historial de Git.

Versión revisada: **8.30.1**. Licencia: [MIT](https://github.com/gitleaks/gitleaks/blob/v8.30.1/LICENSE).
Las descargas proceden del [release oficial](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1);
cada plataforma tiene un SHA-256 fijado en `TOOL.json`.

`SCRIPT.mjs install` descarga y verifica el ejecutable. `update` aplica la
versión revisada del catálogo; no selecciona `latest` sin revisión. `check`
verifica la integridad y la versión sin red; `run` conserva los argumentos y el
código de salida.
Usa `node .pbai4devs/tools/gitleaks/SCRIPT.mjs <acción>`.

Usa los comandos de seguridad del kit para obtener una salida censurada. Los
resultados requieren triaje; revocar las credenciales reales sigue siendo
necesario.

Los binarios, las cachés y los resultados quedan en local e ignorados. La CLI no
requiere cuenta ni pago. Consulta el [gestor](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/gitleaks/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/gitleaks/README.md
[reading-es]: README.md
