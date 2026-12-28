---
description: "De la preparación del kit a la implementación y la revisión de una entrega."
language: es
---

# Flujo de trabajo

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Instalar AgentDevKit prepara las instrucciones y las plantillas. El flujo de
trabajo parte de tu objetivo y de las decisiones que el proyecto ya registró.

## 1. Identificar la situación

Elige los clientes que usas durante la [instalación](installation.md). En el
chat de un agente de escritorio, indica qué clientes quieres preparar. En la
raíz del proyecto instalado con Git, comprueba el kit y consulta la siguiente
etapa:

```console
npx @pathbit/agentdevkit doctor
npx @pathbit/agentdevkit sync --check
npx @pathbit/agentdevkit next
```

`next` usa el estado encontrado para sugerir una acción. En el cliente de IA,
pide al agente que lea `AGENTS.md` y siga la skill indicada para tu objetivo. El
inventario muestra los archivos y los estados declarados. La aprobación depende
de las decisiones y de las evidencias correspondientes.
[Referencia de la CLI](cli.md)

Sin `--intent`, `next` consulta el estado para elegir el flujo; para una nueva
funcionalidad, usa `next --intent product`. Después de producto y diseño, usa
las rutas de roadmap y specs registradas en el estado y solo orienta una spec
cuando hay una única referencia abierta `[ ]` o en curso `[-]` en el roadmap.
Con más de una spec, entrega cerrada, vínculo ausente o lectura ambigua, orienta
la revisión del roadmap. Un estado declarado no prueba la aprobación: la skill
comprueba decisiones y evidencias, e `implement-spec` verifica el plan antes
de pasar a la configuración técnica. Con inventario truncado o avisos en el
inventario documental (rutas no válidas, errores de lectura, enlaces simbólicos
no seguidos), `next` orienta una inspección manual, sin elegir una fase ni
suponer que el proyecto está vacío. Las carpetas más allá del sexto nivel no
truncan el inventario: `next` elige la etapa y cita la primera carpeta que quedó
sin leer.

| Situación | Comando o recurso inicial |
| --- | --- |
| Solo preparar los agentes | `init --purpose agents`. |
| Proyecto nuevo, aún sin decisiones | `next --intent product` · [configure-project][configurar]. |
| Aplicación existente que hay que ejecutar | `next --intent run` · [prepare-dev][preparar]. |
| Sistema en uso que hay que documentar | `next --intent document` · [document-legacy][legado]. |
| Hacer evolucionar un proyecto | `next --intent product` con los documentos ya adoptados. |
| Inventariar el entorno y el proyecto antes de ejecutar | Comando [diagnose][diagnose]. |
| Entregar un incremento con comandos | [plan-delivery][plan] → [implement-delivery][implement] → [validate-delivery][validar] → [review-delivery][revisao]. |
| Auditar la seguridad | [audit-security][audit] recoge el informe local; el auditor lo interpreta con [review-security][security]. |
| Hacer evolucionar el propio kit | [Guía de recursos](resources.md), después [sync][sync-command] y [check-agents][verify-agents]. |

Los comandos de la tabla usan el prefijo `npx @pathbit/agentdevkit`. Para
inventariar antes de instalar, usa `npx @pathbit/agentdevkit document`. La
[guía de documentación][inventario] muestra cómo comprobar comportamientos en el
código y en las pruebas y completar los documentos existentes.

## 2. Reunir las preguntas al principio

Antes de crear documentos, [inventaría y lee lo que existe](documentation.md).
Reutiliza las rutas y completa las lagunas, sin sustituir por la plantilla.
Reúne las dudas que cambian el objetivo, el alcance, las dependencias o los
criterios. Usa las respuestas ya registradas por el usuario o por el proyecto.
Elige los documentos y las herramientas según el objetivo de la petición.

```text
Usa configure-project. Primero lee el repositorio y reúne las dudas.
Por ahora solo quiero preparar los agentes; no crees producto ni aplicación.
```

Cuando empiece el producto, acuerda las rutas de los documentos en el estado de
configuración. No supongas que todos los proyectos usan las mismas carpetas de
documentos. El registro es `.pbai4devs/state/configuration/STATE.md`.

## 3. Definir producto y experiencia

[create-prd][prd] define el problema, el público, el alcance, los límites y el
éxito esperado. [create-ux-ui][ux] define los recorridos y la interfaz. Cuando
UX/UI no se aplique, registra la justificación y su aprobación; la ausencia de
un archivo no significa aprobación. Las plantillas se rellenan con respuestas
reales.

Cada documento empieza como borrador. Un cambio sustancial exige revisar su
aprobación y el impacto en los documentos dependientes.

## 4. Aprobar el diseño técnico

[create-design-doc][design] usa el producto aprobado para definir la
arquitectura, la tecnología, las integraciones, los riesgos y las alternativas.
Esta etapa registra decisiones; no debe iniciar la aplicación antes de que se
apruebe el trabajo necesario.

[manage-roadmap][roadmap] organiza incrementos, dependencias y releases. No
inventes fechas ni funcionalidades futuras para rellenar la planificación.

## 5. Crear una spec ejecutable

[create-spec][spec] exige PRD/diseño aprobados y UX/UI aprobado o justificado. La
spec delimita un incremento y vincula sus criterios, como `AC-001`, a las
pruebas planificadas: método, requisito previo, aserción y evidencia local.

```text
Usa create-spec para este incremento. Reúne las dudas antes de escribir. Vincula
los documentos existentes y define cómo probar cada criterio de aceptación.
```

## 6. Aprobar el plan antes de implementar

[implement-spec][implementar] empieza por la lectura y la planificación:
examina la spec, el código, las dependencias y las dudas restantes. Presenta
tareas, decisiones, riesgos y verificación, y espera la aprobación necesaria del
plan.

Con el plan aprobado, completa la configuración técnica que falte usando las
decisiones ya aprobadas. Marca la configuración como concluida solo con una
prueba. Implementa el alcance de la spec; no anticipes recursos de ciclos
futuros.

## 7. Probar y revisar la entrega

Usa [verify-work][verificar] para ejecutar las pruebas relevantes. El
código y las fixtures de prueba se versionan; los informes y las capturas quedan
en `.agent-tests/<referencia>/<ejecucion>/`. El kit no modifica el `.gitignore`
del proyecto: añade `/.agent-tests/` a las reglas de ignore antes del primer
commit y confirma con `git check-ignore -v .agent-tests/x`. El aviso
`artifact-unprotected` de `doctor` no bloquea y sigue en la lista mientras haya
otro artefacto, o una subcarpeta, sin regla.

[update-documentation][documentacao] mantiene coherentes los documentos
afectados. El [comando review-delivery][revisao] reúne criterios, evidencias y
revisión independiente. Su flujo es `prepare` → revisión → `seal` → `check`. Un
criterio sin prueba, un fallo o una revisión pendiente impiden concluir la
entrega.

## En un proyecto existente

En la carpeta donde está instalado el kit, pregunta por dónde empezar.

```console
npx @pathbit/agentdevkit next --intent run
```

En un monorepo con instalación compartida, empieza por la raíz e indica el
módulo al agente; si el módulo tiene su propio kit, indica su carpeta con
`--target`. La consulta solo lee archivos y muestra hasta seis rutas para
revisar, como READMEs, manifiestos, Compose, Dockerfiles y Makefiles. Un
proyecto con solo Compose o tareas declaradas ya puede recibir la skill
`prepare-dev`. Tú eliges y ejecutas el comando del proyecto.

Lee el README y los archivos indicados, como Compose o Makefile. Si el
proyecto usa una convención propia, confirma el comando de inicio con el equipo.
Pasa el módulo y esos archivos al agente junto con la petición.

```text
Quiero ejecutar el módulo de informes. Lee AGENTS.md y el README.
Muestra el comando de inicio y cómo verificar que arrancó.
```

Conserva los datos, los lockfiles, las configuraciones y los comandos reales.
Para un cambio funcional, define el alcance y los criterios de aceptación antes
de implementar.

**[ Próximo paso ]** Consulta `next` y usa la skill indicada, conservando las
decisiones existentes. Consulta [recursos](resources.md) si falta un flujo.

[configurar]: ../../../.pbai4devs/skills/project/configure-project/SKILL.md
[preparar]: ../../../.pbai4devs/skills/project/prepare-dev/SKILL.md
[prd]: ../../../.pbai4devs/skills/product/create-prd/SKILL.md
[ux]: ../../../.pbai4devs/skills/product/create-ux-ui/SKILL.md
[design]: ../../../.pbai4devs/skills/product/create-design-doc/SKILL.md
[roadmap]: ../../../.pbai4devs/skills/specs/manage-roadmap/SKILL.md
[spec]: ../../../.pbai4devs/skills/specs/create-spec/SKILL.md
[implementar]: ../../../.pbai4devs/skills/specs/implement-spec/SKILL.md
[verificar]: ../../../.pbai4devs/skills/project/verify-work/SKILL.md
[documentacao]: ../../../.pbai4devs/skills/project/update-documentation/SKILL.md
[inventario]: documentation.md#documentar-un-sistema-en-uso
[legado]: ../../../.pbai4devs/commands/document-legacy/COMMAND.md
[revisao]: ../../../.pbai4devs/commands/review-delivery/COMMAND.md

[diagnose]: ../../../.pbai4devs/commands/diagnose/COMMAND.md
[plan]: ../../../.pbai4devs/commands/plan-delivery/COMMAND.md
[implement]: ../../../.pbai4devs/commands/implement-delivery/COMMAND.md
[validar]: ../../../.pbai4devs/commands/validate-delivery/COMMAND.md
[audit]: ../../../.pbai4devs/commands/audit-security/COMMAND.md
[security]: ../../../.pbai4devs/skills/security/review-security/SKILL.md
[sync-command]: ../../../.pbai4devs/commands/sync/COMMAND.md
[verify-agents]: ../../../.pbai4devs/commands/check-agents/COMMAND.md

[reading-en]: ../../guides/workflow.md
[reading-pt]: ../../pt-BR/guides/workflow.md
[reading-es]: workflow.md
