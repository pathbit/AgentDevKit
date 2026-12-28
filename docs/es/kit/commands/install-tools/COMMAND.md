---
description: Prepara el runtime cuando hace falta e instala las herramientas locales seleccionadas.
language: es
---

# Instalar herramientas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: `base`, `all`, un grupo o un nombre del [índice](../../tools/README.md).
Elige la selección según la solicitud y los requisitos del flujo. El gestor usa
`all` cuando se omite la selección. Para los plugins del flujo de trabajo, elige
`workflow` o el ID de una herramienta.

Sin Node, instala Node y npm con el mecanismo del sistema operativo. Con Node
18+ disponible y un runtime incompatible, sigue el
[bootstrap de JavaScript](../../scripts/prepare-tools/BOOTSTRAP.md) con la
selección de herramientas. Para preparar solo el runtime, usa `--runtime-only`.

Sigue [prepare-tools](../../skills/project/prepare-tools/SKILL.md).
Con Node y npm listos, usa `setup <selección>` en el
[gestor del hub](../../scripts/prepare-tools/README.md).
El flujo instala lo que falta y verifica cada CLI, conservando las
instalaciones sanas. Se necesita acceso a la red cuando hay algo que instalar.

Salida: versiones, plataforma, resultados y elementos no aplicables o fallidos.
Los paquetes quedan ignorados en `.local/`; las dependencias de UI dependen de
la tarea.
Para obtener versiones más recientes, usa
[actualizar](../update-tools/COMMAND.md).

[reading-en]: ../../../../../.pbai4devs/commands/install-tools/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/install-tools/COMMAND.md
[reading-es]: COMMAND.md
