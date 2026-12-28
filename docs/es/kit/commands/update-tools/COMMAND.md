---
description: Actualiza las herramientas locales de los agentes para la plataforma actual.
language: es
---

# Actualizar herramientas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: `base`, `all`, un grupo o un nombre del
[índice de herramientas](../../tools/README.md); por defecto: `base`.
Requisitos previos: Node.js 24+ con npm y acceso al registro oficial.

Sigue [prepare-tools](../../skills/project/prepare-tools/SKILL.md).
Usa el [gestor del hub](../../scripts/prepare-tools/README.md) con
`update <selección>`; después, comprueba la misma selección con `check`. Para
una sola herramienta, también puedes llamar a
`node <carpeta-de-la-herramienta>/SCRIPT.mjs` con `update` y `check`.

Salida: versiones, plataforma, cambios y fallos. Las instalaciones quedan solo
en `.pbai4devs/tools/<nombre>/.local/`; conserva la versión anterior si algo
falla.

[reading-en]: ../../../../../.pbai4devs/commands/update-tools/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/update-tools/COMMAND.md
[reading-es]: COMMAND.md
