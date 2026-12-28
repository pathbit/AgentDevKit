---
name: configure-project
description: Organiza la preparación del producto y, tras las aprobaciones, demuestra la configuración técnica.
language: es
---

# Configurar el proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Inspecciona solo este repositorio. Para ejecutar o reparar un proyecto
existente, usa `prepare-dev`. Si el objetivo es entender y documentar el sistema
en uso, usa [document-legacy](../document-legacy/SKILL.md).
Mientras el usuario solo esté configurando los agentes, mantén las plantillas en
`.pbai4devs/templates/`. Al configurar el kit, usa los clientes de la solicitud
o del estado. Si no hay selección, pregunta y aplica `--agents` o `agents` a
través de la CLI. Si no hay respuesta disponible, conserva la selección guardada
o `none`.
En el primer uso, `--purpose` es opcional y solo cambia el próximo paso que
sugiere la CLI.
Comprueba Node y npm, y prepara solo las herramientas que la tarea necesite.

## Preparar el producto

Haz el inventario con `update-documentation`. Cuando empiece el producto,
reutiliza decisiones y documentos. Crea o retoma
`.pbai4devs/state/configuration/STATE.md` a partir de la plantilla y acuerda
dónde viven el PRD, UX/UI, diseño, roadmap, releases, specs, tareas y
documentos de apoyo. Una instalación actualizada desde una versión anterior
sigue usando `.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo
existe, con los nombres de clave y los valores que ese archivo ya usa; nunca
crees los dos.
Desarrolla los README a partir de las
[plantillas de fase](../../../templates/README.md).
Registra la prueba de la preparación y deriva el primer paso pendiente con
`next-steps`. El stack se elige durante el diseño.

## Configurar la tecnología

Exige PRD, diseño, spec y plan aprobados. UX/UI requiere aprobación o una
justificación aprobada de que no aplica. Conserva las aprobaciones existentes y
sigue el plan. Las decisiones sustanciales que falten vuelven al diseño.

- Usa [diagnose](../../../commands/diagnose/COMMAND.md).
  Si falla la consulta a Docker, informa **no verificado**. Si no se permite el
  acceso a la red y no está probado que algún contexto de Docker sea local, usa
  `--no-docker-probe`.
  Cubre las lagunas con las preguntas de la [plantilla de entorno][environment].
- Usa `prepare-tools` para preparar herramientas compatibles con el SO y la
  arquitectura. Reutiliza instalaciones, stack y lockfiles. Aplica la
  [estructura obligatoria][structure] para Makefile, Compose, dockerignore,
  servicios, health checks, puertos y volúmenes.
  Conserva o configura el `.editorconfig` que exige la estructura.
  Configura VS Code cuando se adopte y completa el archivo ignore con los
  patrones del stack. Comprueba que las fuentes, los scripts, las pruebas y los
  fixtures se puedan versionar.
- Documenta las versiones, la estructura, los comandos y el origen de la
  plantilla o del init. Comprueba el runtime, Compose, la salud de la
  infraestructura y `inspect-project --check` con `verify-work`. Registra
  `technical_setup: done` solo con prueba de las dependencias y servicios
  obligatorios. Hasta entonces, deja el código de la aplicación fuera de este
  paso.
  Si ya hay una aplicación, demuestra el flujo real. Si aún no la hay, deja
  pendientes su compilación, salud y flujo.

Tras los cambios técnicos, completa `review-delivery`. Sincroniza y ejecuta
`--check` solo cuando cambien los recursos de los agentes.

[environment]: ../../../templates/local-environment/TEMPLATE.md
[structure]: ../../../rules/local-environment/RULE.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/configure-project/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/configure-project/SKILL.md
[reading-es]: SKILL.md
