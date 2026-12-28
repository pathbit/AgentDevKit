---
name: prepare-dev
description: Pone en marcha en la máquina un proyecto existente o repara su entorno, siguiendo el stack y los comandos actuales.
language: es
---

# Preparar el desarrollo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Inspecciona solo este repositorio. Reutiliza el resultado actual de
[diagnose](../../../commands/diagnose/COMMAND.md) o ejecuta la comprobación.
Revisa el README, los archivos ocultos, los manifests, lockfiles, Makefile,
Compose, Dockerfiles, ejemplos de configuración, CI y conectores. Identifica el
comando real y lo que exige el flujo. Si falla la consulta a Docker, informa
**no verificado**. Si no se permite el acceso a la red y no está probado que
algún contexto de Docker sea local, ejecuta el script de diagnóstico con
`--no-docker-probe`, como en el comando anterior. El bootstrap ejecuta su propio
diagnóstico antes de ceder el control.

Ocúpate de la selección de clientes solo si la solicitud implica instalar o
configurar el kit. Reúne preguntas sobre el error, el objetivo, los servicios,
las credenciales, las versiones, el puerto y los datos que hay que conservar.
Usa la [plantilla de entorno](../../../templates/local-environment/TEMPLATE.md)
para las lagunas.

Haz en el entorno las reparaciones autorizadas. Conserva el producto, el stack y
los documentos. Los cambios de funcionalidad, arquitectura, versiones del stack
o datos requieren su propia decisión.
Para las herramientas del kit que la tarea necesite, usa `setup <selección>`,
como se describe en la
[preparación de herramientas](../../../commands/install-tools/COMMAND.md).
Sigue los lockfiles y los comandos del stack para preparar los servicios. Si el
proyecto ya usa Compose, sigue la
[regla de entorno](../../../rules/local-environment/RULE.md).
Adapta las plantillas cuando la reparación autorizada lo requiera, y conserva
las bases de datos, los volúmenes y los secretos.

Valida la configuración, la compilación, la salud, las migraciones acordadas y
las pruebas relevantes. Usa `verify-work` para el flujo real cuando haya una
aplicación. Informa los comandos para arrancar y detener, la URL o el puerto,
las evidencias y los pendientes.
Guarda los resultados en `.agent-tests/`. Actualiza la documentación afectada y
sincroniza si cambian los recursos de los agentes. Las funcionalidades nuevas
siguen el flujo de specs.

[reading-en]: ../../../../../../.pbai4devs/skills/project/prepare-dev/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/prepare-dev/SKILL.md
[reading-es]: SKILL.md
