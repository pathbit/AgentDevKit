---
description: Casos de uso que activan skills, scripts y herramientas compartidos.
language: es
---

# Comandos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

En la [guía de uso](../INSTRUCTIONS.md), elige el primer comando según el
resultado que quieras. Cada caso de uso indica qué pasos vienen después y qué
hay que traspasar.

Cada `<nombre>/COMMAND.md` es el punto de entrada de un caso de uso: indica
entrada, requisitos previos, ejecución y salida. La skill orienta las
decisiones; el script ejecuta la automatización; la herramienta aporta la
capacidad. Referéncialos sin copiar sus instrucciones ni su implementación. Las
carpetas muestran dónde leer o guardar archivos.

- [diagnose](diagnose/COMMAND.md): identificar el entorno y el proyecto.
- [prepare-dev](prepare-dev/COMMAND.md): preparar o reparar la máquina.
- [install-tools](install-tools/COMMAND.md): comprobar Node/npm,
  instalar y validar las herramientas en un solo flujo.
- [update-tools](update-tools/COMMAND.md): actualizar las herramientas.
- [sync](sync/COMMAND.md): mantener las referencias de los agentes.
- [check-agents](check-agents/COMMAND.md): comprobar recursos y pruebas.
- [review-delivery](review-delivery/COMMAND.md): cerrar la documentación y las
  evidencias.
- [test-browser](test-browser/COMMAND.md): demostrar un flujo web real.
- [roadmap-status](roadmap-status/COMMAND.md): consultar el avance.
- [next-steps](next-steps/COMMAND.md): orientar la próxima acción útil.

## Flujos de entrega y seguridad

- [plan-delivery](plan-delivery/COMMAND.md): reunir las preguntas y planificar.
- [implement-delivery](implement-delivery/COMMAND.md): ejecutar el plan aprobado.
- [validate-delivery](validate-delivery/COMMAND.md): producir pruebas de cada
  criterio.
- [update-documentation](update-documentation/COMMAND.md): mantener las guías.
- [prepare-security](prepare-security/COMMAND.md): preparar escáneres y bases de
  datos.
- [audit-security](audit-security/COMMAND.md): ejecutar el análisis y hacer su
  triaje.
- [check-secrets](check-secrets/COMMAND.md): limitar la búsqueda a secretos.
- [check-dependencies](check-dependencies/COMMAND.md): comprobar paquetes.

Usa `create-command` y la [plantilla](../templates/command/TEMPLATE.md) para
nuevos casos de uso. Para las automatizaciones, usa
[run-script](../skills/project/run-script/SKILL.md) con el nombre del script y
sus argumentos, siguiendo la [guía](../scripts/README.md). Los argumentos vienen
del usuario; `$ARGUMENTS` solo existe cuando la herramienta lo ofrece.

El Markdown orienta al agente; no ejecuta scripts por sí solo. Pide al agente
que lo lea por su ruta, o usa el atajo nativo cuando la herramienta lo haya
descubierto. Cada comando tiene una entrada y una salida; no necesita una skill
nueva que le corresponda. Un flujo puede combinar varios perfiles y
procedimientos sin duplicar contenido.

[reading-en]: ../../../../.pbai4devs/commands/README.md
[reading-pt]: ../../../pt-BR/kit/commands/README.md
[reading-es]: README.md
