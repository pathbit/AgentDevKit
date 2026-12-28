---
name: prepare-tools
description: Instala, actualiza o comprueba herramientas locales del hub, por nombre o grupo, según se pida.
language: es
---

# Preparar herramientas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Identifica la operación y la selección en el
[catálogo de herramientas][catalog].
Reutiliza Node.js 24+ y comprueba npm. Sin un runtime compatible, sigue el
[bootstrap][bootstrap]. El bootstrap de `install-tools` llama a
`setup` una vez. Para consultar o ejecutar una herramienta, prepara solo el
runtime cuando haga falta y reanuda la operación original.

En el [gestor][script], usa `setup <selección>` para preparar y verificar,
`install <nombre>` o `update <nombre>` para cambiar una instalación, e
`info`, `check` o `run <nombre> [argumentos]` para usar lo que ya existe.
Consulta el [comando de instalación][install] para elegir la selección inicial.

Comprueba las plataformas en `TOOL.json`. Las actualizaciones por npm usan el
registro oficial. Los escáneres nativos siguen los pins revisados del catálogo.
Para seguridad, usa [prepare-security][security] para distinguir la CLI, la base
de datos y la ejecución sin conexión. Para el trabajo con navegador, escritorio,
proxy o grabación, lee la guía de la herramienta y contrasta las dependencias y
los permisos con el flujo real.

Informa versiones, resultados y elementos que no aplican. Las instalaciones
anteriores sanas se reutilizan, o se conservan ante fallos. Un probe solo
demuestra que el ejecutable responde al probe. Usa [verify-work][verify] para
demostrar que funciona en el caso de uso.

[catalog]: ../../../tools/README.md
[bootstrap]: ../../../scripts/prepare-tools/BOOTSTRAP.md
[script]: ../../../scripts/prepare-tools/README.md
[install]: ../../../commands/install-tools/COMMAND.md
[security]: ../../../commands/prepare-security/COMMAND.md
[verify]: ../verify-work/SKILL.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/prepare-tools/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/prepare-tools/SKILL.md
[reading-es]: SKILL.md
