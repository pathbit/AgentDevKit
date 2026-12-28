---
description: Orden de trabajo y reglas que valen en toda tarea.
language: es
---

# Cómo trabajar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Parte del resultado que se pide y abre solo el archivo de la fila
correspondiente. El comando da la secuencia, la skill las decisiones, el perfil
la responsabilidad y el script la ejecución. Si el cliente no tiene atajo, abre
el archivo por su ruta.

| Petición | Abre |
| --- | --- |
| Saber cuál es el próximo paso | [next-steps](commands/next-steps/COMMAND.md) |
| Revisar el entorno o poner en marcha un proyecto existente | [diagnose](commands/diagnose/COMMAND.md) o [prepare-dev](commands/prepare-dev/COMMAND.md) |
| Entender y documentar un sistema existente | [document-legacy](commands/document-legacy/COMMAND.md) |
| Definir un incremento o ejecutar una entrega aprobada | [plan-delivery](commands/plan-delivery/COMMAND.md) o [implement-delivery](commands/implement-delivery/COMMAND.md) |
| Probar el cambio o revisar la entrega final | [validate-delivery](commands/validate-delivery/COMMAND.md) o [review-delivery][revision] |
| Revisar riesgos de seguridad | [audit-security](commands/audit-security/COMMAND.md) |
| Consultar el avance | [roadmap-status](commands/roadmap-status/COMMAND.md) |
| Instalar herramientas o ejecutar un script del kit | [install-tools](commands/install-tools/COMMAND.md) o [run-script](skills/project/run-script/SKILL.md) |
| Crear o modificar una skill, un comando, una regla o un perfil | [create-resource](skills/project/create-resource/SKILL.md) → [sync](commands/sync/COMMAND.md) → [check-agents](commands/check-agents/COMMAND.md) |
| Cualquier otra petición | [skills](skills/README.md), [comandos](commands/README.md), [reglas](rules/README.md), [perfiles](agents/README.md), [skills externas](external-skills/README.md) |

## Según la situación

| Cuándo | Qué hacer |
| --- | --- |
| Antes de tocar la documentación | Usa `update-documentation` para inventariar y leer lo que existe. Conserva rutas y contenido, completa los vacíos, organiza con índices y nunca sustituyas un documento por una plantilla. |
| Proyecto existente | Conserva los documentos y las decisiones comprobados; para ejecutarlo, usa `prepare-dev`. La mejora estructural y el cambio funcional tienen alcances separados. |
| Hay que probar un cambio | Sigue `verify-work`; un cambio web exige una prueba en el navegador. La validación y la revisión cubren fallos y escenarios adversos, no solo el camino de éxito. |
| Cambiaron accesos, datos, entradas o dependencias | Usa `review-security`. |
| Después de cualquier implementación | Completa [review-delivery][revision]: documentación afectada, prueba de cada criterio y un [reviewer](agents/reviewer/AGENT.md) independiente. El informe queda en `.agent-tests/`; antes de escribirlo, confirma con `git check-ignore .agent-tests/x` que la carpeta está ignorada. Un hallazgo o una prueba pendiente impide dar el trabajo por terminado. |
| Al cerrar una etapa | Explica la siguiente y reúne sus preguntas con `next-steps`, en el idioma del proyecto que indica esa skill. Actualiza los datos y enlaces afectados; si no hay nada afectado, registra la justificación. |
| Solo se está configurando el kit | Mantén solo las plantillas. Los documentos reales nacen de preguntas y respuestas cuando empieza el proyecto, y evolucionan, junto con el README, mediante las [plantillas de cada fase](templates/README.md). |
| Hay tareas independientes | Usa subagentes disponibles y autorizados: da a cada uno contexto, dependencias, archivos de escritura exclusivos y la prueba esperada; integra y verifica en el agente principal. Elige los [perfiles](agents/README.md) según la necesidad, sin imponer una tecnología. |
| Antes de indicar la siguiente acción | Comprueba la etapa pendiente y sus evidencias con `next-steps`; si no puedes verificar, informa de la laguna e inspecciona. |
| No hay subagentes | Trabaja en secuencia, declara la limitación y no presentes tu propia revisión como independiente. |
| Antes de recrear un procedimiento | Consulta las skills externas y activa solo lo que pida la tarea, dentro del stack elegido. Instala solo las herramientas que requiera la petición. |
| Antes de ejecutar un `.mjs` | Comprueba que haya Node.js 24+ con npm. Con Node 18+, ejecuta `node .pbai4devs/scripts/prepare-tools/BOOTSTRAP.mjs --runtime-only`; sin Node/npm, instálalos mediante el sistema operativo. |
| Antes de `git add` | Los archivos generados por el kit pueden aparecer en Git: revisa `git status` y decide las reglas con las [plantillas de ignore](templates/gitignore/TEMPLATE.md). |
| Se creó, modificó, renombró o eliminó un recurso del kit | Ejecuta `sync-agents` y verifica con `--check`; no edites a mano los archivos JSON generados. |
| Instalar o reconfigurar el kit | Si la petición y el estado no dicen qué clientes usar, pregunta; sin respuesta, mantén la elección guardada o `none`. Usa los ID de [compatibilidad](COMPATIBILITY.md), sin deducirlos de la aplicación, el SO o las carpetas, y regístralos mediante la CLI: `--agents codex,claude`, `agents`, `agents add <id>`, `agents remove <id>`. Con un `.pbai4devs/project.json` versionado, sigue el [README](README.md). |
| Primer uso del kit | `init` muestra el próximo paso; `--purpose` (`agents`, `product`, `run` o `document`) es opcional y solo cambia esa sugerencia. `agentdevkit document` muestra el inventario antes de instalar. |

## Producto nuevo

Sigue el orden. En una funcionalidad nueva, no ofrezcas saltarse la aprobación
de la spec ni del plan.

| Paso | Skill | Resultado |
| --- | --- | --- |
| 1 | `configure-project` | Trabajo preparado sin código; destinos de los documentos acordados y registrados en `.pbai4devs/state/configuration/STATE.md`. |
| 2 | `create-prd` y `create-ux-ui` | Producto y experiencia definidos; UX/UI puede ser no aplicable con una justificación aprobada. |
| 3 | `create-design-doc` | Arquitectura y tecnología aprobadas. |
| 4 | `manage-roadmap` | Entregas y dependencias planificadas. |
| 5 | `create-spec` | Spec aprobada; exige que los documentos anteriores estén aprobados. |
| 6 | `implement-spec` | Dudas aclaradas, plan aprobado, entorno configurado y verificado con la [plantilla](templates/local-environment/TEMPLATE.md), código implementado y criterios de aceptación probados. |

Una instalación actualizada desde una versión anterior sigue usando
`.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo existe; nunca
crees los dos archivos.

[revision]: commands/review-delivery/COMMAND.md

[reading-en]: ../../../.pbai4devs/INSTRUCTIONS.md
[reading-pt]: ../../pt-BR/kit/INSTRUCTIONS.md
[reading-es]: INSTRUCTIONS.md
