---
trigger: always_on
description: Estructura mínima y entorno local de los proyectos con Docker Compose.
language: es
---

# Entorno local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

En la configuración técnica de proyectos nuevos, mantén `.pbai4devs/` y genera
solo los clientes seleccionados. Configura `.vscode/` cuando se adopte ese
editor.
Para la aplicación, crea `src/`, `tests/` y
`infra/compose/compose.local.yml`. Estos archivos son obligatorios:
`.gitignore`, `.gitattributes`, `.editorconfig`, `.dockerignore`, `Makefile` y
`README.md`; `scripts/` es opcional, para automatizaciones de la aplicación. En
proyectos existentes, conserva la organización hasta que se autorice una
estandarización, y sigue los comandos del stack en uso.

Usa Docker Compose en proyectos nuevos y en los existentes que ya lo usen.
Aclara servicios y versiones,
bases de datos, caché, colas, integraciones, recursos, secretos, puertos y datos
existentes. Pregunta por el puerto de entrada; si el usuario no lo sabe, elige
uno libre y regístralo. Publica solo lo necesario en localhost, con healthchecks
y persistencia explícita. Conserva los volúmenes; no ejecutes `down -v` de forma
rutinaria.

Traefik es opcional, para compartir el puerto de entrada entre aplicaciones con
hosts distintos. Usa configuración por archivo o un proxy restringido para el
descubrimiento; no expongas el dashboard ni el acceso sin restricciones al
socket de Docker.

Cuando el Makefile forme parte de la configuración técnica, debe ofrecer
`help`, `doctor`, `setup`, `up`, `down`, `logs`,
`test`, `lint` y `build`, con los comandos reales del stack. Las etapas aún sin
definir deben fallar con un mensaje útil; no simules éxito. Documenta los
comandos, las dependencias y la URL/puerto en el README; valida la salud y la
configuración de Compose cuando corresponda.
Antes de que exista una aplicación, valida el runtime, Compose y los servicios
de infraestructura necesarios. La compilación, la salud y los flujos de una
aplicación que todavía no existe quedan pendientes; no escribas código de
negocio para simular esas pruebas. Si una dependencia obligatoria no está
disponible, mantén la configuración pendiente y registra el impedimento. Tras la
implementación, prueba la aplicación.

Usa la [plantilla de entorno](../../templates/local-environment/TEMPLATE.md) para
las preguntas y los archivos base. Las versiones de la aplicación siguen las
decisiones del proyecto; actualizar las herramientas locales no actualiza las
bases de datos ni las dependencias del stack.

[reading-en]: ../../../../../.pbai4devs/rules/local-environment/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/local-environment/RULE.md
[reading-es]: RULE.md
