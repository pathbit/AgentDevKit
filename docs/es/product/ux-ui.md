---
description: Recorridos y comunicación de la interfaz de línea de comandos.
status: approved
---

# UX de la CLI

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El producto usa una CLI; en esta entrega no hay interfaz web ni de escritorio.
La experiencia prioriza comandos cortos, resultados legibles y continuidad.

| Recorrido | Respuesta esperada |
| --- | --- |
| Primer uso | Idioma y clientes, con resumen y siguiente etapa. |
| Proyecto existente | Cambios propuestos y preservación de los archivos propios. |
| Actualización | Qué cambió, conflictos y respaldos, y cómo verificar el resultado. |
| Plugins | Catálogo y origen antes de decidir qué preparar. |
| Diagnóstico | Pendientes observados y siguientes comandos o skills. |
| Automatización | Un único JSON y un código de salida, sin depender del texto traducido. |

Las instalaciones nuevas usan inglés por defecto; un proyecto instalado por una
versión anterior sigue en portugués. El idioma cambia la interfaz y los
siguientes pasos, no los nombres de comandos ni las rutas. El idioma guardado se
reutiliza en las siguientes ejecuciones. Los mensajes distinguen confirmación,
aviso y fallo sin dar por hechas pruebas no realizadas.

El asistente del primer uso pregunta el idioma y los agentes. `--purpose` es
opcional y solo cambia el siguiente paso indicado.
Los agentes en aplicaciones pueden reunir las elecciones por el chat y usar
`--json` para obtener la siguiente acción. La simulación lista los cambios y
conflictos en el plan.

`doctor` responde sobre la instalación del kit. `next` orienta el trabajo del
proyecto, incluida la etapa de documentación con `next --intent document`.
`document` reúne el inventario en Markdown o JSON. Los conflictos piden
comparar archivos antes de una sustitución. Consulta la
[CLI](../guides/cli.md) y la
[recuperación](../guides/troubleshooting.md) para el comportamiento observable.

El comando `agents` consulta la selección sin escribir archivos. Al cambiarla,
se puede simular el plan antes de eliminar las referencias generadas.
`agents add` y `agents remove` cambian solo los IDs indicados. `none` es la
opción inicial sin una elección explícita o guardada y mantiene los recursos
compartidos. Las carpetas con archivos propios siguen en el proyecto.
[Selección de clientes][clients]

El usuario puede consultar `plugins list` y `plugins info <id>` antes de la
instalación. Después del `init`, `plugins install <id>` y `plugins check <id>`
preparan y comprueban solo el elemento elegido. [Guía de plugins][plugins]

Alcance autorizado junto con el [PRD](prd.md). Las pruebas verifican los
recorridos reales; la aprobación del diseño no sustituye las evidencias de
funcionamiento.

[Wiki](../README.md) · [Flujo de uso](../guides/workflow.md)

[clients]: ../guides/installation.md#actualizar-y-elegir-agentes
[plugins]: ../guides/plugins.md

[reading-en]: ../../product/ux-ui.md
[reading-pt]: ../../pt-BR/product/ux-ui.md
[reading-es]: ux-ui.md
