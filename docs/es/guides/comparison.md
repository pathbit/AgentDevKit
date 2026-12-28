---
description: "Compara enfoques de planificación, entrega y contexto para agentes de código."
language: es
---

# Comparar herramientas para desarrollo con agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Compara las funciones que tu equipo necesita para planificar, implementar,
verificar y mantener el contexto del proyecto. Cada herramienta tiene su propio
flujo, y puedes combinar opciones que cumplen papeles diferentes en el mismo
repositorio.

## Matriz de funcionalidades

**✓** Función documentada · **✓\*** Función documentada con configuración
adicional · **—** Equivalente sin confirmación en las fuentes consultadas.

Las marcas comparan capacidades. El alcance, los comandos y las garantías de
cada implementación están en las notas situadas debajo de las tablas.

### Planificar y entregar

<!-- markdownlint-disable MD013 -->

| Funcionalidad | AgentDevKit | BMad Method | OpenSpec | GitHub Spec Kit | `tlc-spec-lean` | `tlc-spec-driven` | dotcontext |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Adopción en un repositorio existente | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Especificación o plan con criterios de aceptación | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓\* |
| Tareas o historias en un artefacto propio | ✓ | ✓ | ✓ | ✓ | — | ✓ | ✓\* |
| Implementación guiada por el plan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓\* |
| Verificación de la implementación frente a lo planificado | ✓ | ✓ | ✓\* | ✓ | ✓ | ✓ | ✓\* |
| Criterios y evidencias registrados en la verificación | ✓ | ✓ | ✓\* | ✓ | ✓ | ✓ | ✓\* |
| Revisión de la entrega en otra sesión o por otro agente | ✓ | ✓ | — | — | ✓ | ✓ | — |
| Comprobación del contenido revisado frente al diff de un commit o de un merge fast-forward | ✓ | — | — | — | — | — | — |
| PRD y diseño técnico en etapas propias | ✓ | ✓ | — | — | — | — | — |
| Relevamiento del código para documentar un sistema existente | ✓ | ✓ | — | — | — | — | ✓\* |
| Orientación en la terminal para la siguiente acción o artefacto | ✓ | ✓ | ✓ | ✓\* | — | — | ✓ |
| Actualización de las specs vigentes al archivar cambios por deltas | ✓\* | — | ✓ | — | — | — | — |
| Inicio o avance del flujo mediante un servidor MCP | ✓\* | — | — | — | — | — | ✓ |

<!-- markdownlint-enable MD013 -->

AgentDevKit registra el dictamen independiente, el resultado por criterio y las
referencias a las pruebas. El comando `review-delivery` puede sellar el
contenido revisado y comprobar el diff del commit o de un merge fast-forward.
BMad orienta la revisión en una sesión nueva. `tlc-spec-lean` organiza las
porciones en el plan y `tlc-spec-driven` prevé un archivo de tareas en el flujo
formal. [Revisión en AgentDevKit][revisao] · [Revisión en BMad][bmad-review] ·
[Lean][tlc-lean] · [Spec Driven][tlc-driven]

OpenSpec 2 ofrece `openspec-verify-change` en el perfil personalizado. En GitHub
Spec Kit, `speckit-converge` compara evidencias y artefactos. Instala el
workflow `speckit` para seguir su ejecución desde la CLI.
[Skills de OpenSpec][openspec-skills] · [Convergencia][speckit-verify] ·
[Workflows de Spec Kit][speckit-workflows]

AgentDevKit ofrece las dos funciones mediante plugins opcionales. El plugin
`openspec` usa el motor de OpenSpec para aplicar deltas y archivar el cambio en
`openspec/`. El plugin `dotcontext-mcp` usa el servidor de dotcontext para
iniciar o hacer avanzar el PREVC. Cada motor aplica sus propios criterios. Usa
`next --integrations` para localizar los artefactos reconocidos en el proyecto.
[Plugins](plugins.md) · [Archivado en OpenSpec][openspec-cli] ·
[Evidencias en dotcontext][dotcontext-evidence]

### Configurar y mantener el proyecto

<!-- markdownlint-disable MD013 -->

| Funcionalidad | AgentDevKit | BMad Method | OpenSpec | GitHub Spec Kit | `tlc-spec-lean` | `tlc-spec-driven` | dotcontext |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Instalación o integración con múltiples clientes de IA | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Estructura compartida sin instalar archivos para clientes individuales | ✓ | — | ✓ | ✓ | — | — | — |
| Selección de clientes o destinos ajustable después de la instalación | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Sincronización de instrucciones propias del proyecto entre clientes de IA | ✓ | — | — | — | — | — | ✓ |
| Vista previa sin escritura para la actualización o la configuración de clientes | ✓ | — | ✓ | — | — | — | ✓ |
| Diagnóstico de los archivos administrados y de la configuración instalada | ✓ | ✓ | — | ✓ | — | — | ✓ |
| Protección de los cambios locales en archivos administrados durante la actualización | ✓ | — | — | ✓ | — | — | — |
| Preservación del índice Git al configurar y sincronizar | ✓ | — | — | — | — | — | — |
| Recuperación de problemas en el ciclo de instalación o actualización | ✓ | — | — | ✓ | — | — | — |
| Consulta de un catálogo de módulos, extensiones o skills opcionales | ✓ | ✓ | — | ✓ | ✓ | ✓ | — |
| Instalación selectiva de módulos, extensiones o skills opcionales | ✓ | ✓ | — | ✓ | ✓ | ✓ | — |
| Verificación de herramientas locales desde la terminal | ✓ | — | — | ✓ | — | — | — |

<!-- markdownlint-enable MD013 -->

- **Configuración y control de versiones.** AgentDevKit guarda la selección en
  `.pbai4devs/state/agentdevkit.json` y la usa en `sync`. Usa `agents add <ids>`
  y `agents remove <ids>` para cambiar los clientes uno a uno. La selección
  `none` conserva `.pbai4devs` y `AGENTS.md` sin configurar ningún cliente
  específico. Versiona las fuentes compartidas y trata las referencias generadas
  según la guía de instalación. OpenSpec ofrece `init --tools none` y permite
  repetir `init` para añadir clientes. Spec Kit registra las integraciones
  instaladas y ofrece `--integration none`. [CLI de AgentDevKit][cli] ·
  [Instalación y Git][instalacao] · [Configuración de OpenSpec][openspec-setup]
  · [Integraciones de Spec Kit][speckit-integrations] ·
  [Modo `none` de Spec Kit][speckit-none]
- **Selección y diagnóstico.** AgentDevKit usa `--dry-run` para la vista previa,
  `doctor` para el diagnóstico y `sync --check` para comprobar la sincronización
  sin escribir. OpenSpec también ofrece `update --dry-run`. La guía de BMad
  documenta `bmad status` en la versión preliminar de la v7 y la selección de
  clientes en la instalación de módulos. Tech Leads Club configura los destinos
  al instalar skills individuales. dotcontext usa presets por exportación, tiene
  vista previa de la configuración MCP y ofrece diagnóstico de los hooks de
  Codex. Cada verificación tiene el alcance de la operación que describe la
  herramienta. [CLI de AgentDevKit][cli] · [CLI de OpenSpec][openspec-cli] ·
  [Instalación de BMad][bmad-install] · [Catálogo de TLC][tlc-catalog] ·
  [CLI de dotcontext][dotcontext-cli]
- **Preservación y recuperación.** AgentDevKit preserva el índice Git, señala
  los conflictos con contenido propio y permite consultar el diario y la copia
  de una operación pendiente con `recovery`. Revisa el estado y la copia antes
  de usar `recovery resolve`. Spec Kit usa manifiestos para detectar cambios,
  bloquear sin `--force` las actualizaciones de integraciones modificadas y
  revertir los fallos de la propia operación, con snapshots en ciertos
  conflictos. OpenSpec 2 conserva en la migración los cambios hechos en las
  rutas antiguas y avisa de que la actualización sustituye las ediciones
  directas de skills en `.agents/skills`. La recuperación de sesiones de
  dotcontext pertenece al flujo de trabajo.
  [Preservación y recuperación en AgentDevKit][instalacao] ·
  [Ciclo de integraciones de Spec Kit][speckit-integrations] ·
  [Migración de OpenSpec 2][openspec-upgrade] ·
  [Runtime de dotcontext][dotcontext-runtime]
- **Opcionales.** `plugins list` y `plugins info` consultan las herramientas y
  skills externas reconocidas por AgentDevKit. `plugins install` y
  `plugins check` actúan sobre los elementos seleccionados, con los gestores
  correspondientes. `tools check` verifica herramientas auxiliares, mientras que
  `specify check` verifica los ejecutables que exigen las integraciones de Spec
  Kit. El catálogo de BMad ofrece módulos como Test Architect. Spec Kit ofrece
  extensiones con búsqueda e instalación, y Tech Leads Club usa un catálogo
  común a las dos skills de la tabla. `dotcontext admin skill list` lista las
  skills del contexto, que `admin skill export` exporta a los clientes.
  [CLI de AgentDevKit][cli] · [Módulos de BMad][bmad-modules] ·
  [Extensiones de Spec Kit][speckit-extensions] ·
  [CLI de Spec Kit][speckit-core] · [Catálogo de TLC][tlc-catalog] ·
  [CLI de dotcontext][dotcontext-cli]

## Cuándo considerar cada opción

| Enfoque | Cuándo considerarlo | Aspectos destacados |
| --- | --- | --- |
| **AgentDevKit** | Compartir instrucciones entre clientes de agentes y orientar la adopción en proyectos nuevos o existentes. | Fuente común en `.pbai4devs`, configuración selectiva, relevamiento local y revisión de la entrega por criterios y pruebas. [CLI][cli] · [Flujo de trabajo][fluxo] |
| **BMad Method** | Explorar ideas y organizar el descubrimiento, la planificación y el desarrollo. | Skills con puntos de entrada propios para cada actividad. [Documentación oficial][bmad] |
| **OpenSpec** | Organizar el trabajo por cambio y mantener las specs vigentes. | Propuestas, specs, diseño y tareas organizados desde la propuesta hasta el archivado. [Visión general][openspec] |
| **GitHub Spec Kit** | Especificar, planificar y descomponer el trabajo por funcionalidad. | Comandos para pasar de la especificación a la implementación y una guía de adopción que parte de la arquitectura y de las pruebas de un proyecto existente. [Proyecto][speckit] · [Proyectos existentes][speckit-existing] |
| **Tech Leads Club `tlc-spec-lean`** | Usar un plan corto con criterios verificables. | Plan revisado por una persona, verificaciones vinculadas a los criterios y revisión por otro agente. [Skill oficial][tlc-lean] |
| **Tech Leads Club `tlc-spec-driven`** | Detallar tareas, dependencias y puntos de verificación. | Especificación, diseño y tareas según el alcance, con etapas de ejecución y verificación. [Skill oficial][tlc-driven] |
| **dotcontext**, de Vinicius Lana (Vini Lana) | Mantener un contexto persistente y seguir la ejecución entre agentes. | Contexto en `.context/`, flujo PREVC, servidor MCP y hooks opcionales para clientes compatibles. El proyecto se publicó anteriormente como `@ai-coders/context`. [README del proyecto][dotcontext] |

## Cómo comprobarlo en tu proyecto

En el cliente de IA, usa la sintaxis disponible para la integración instalada.

- **AgentDevKit**. Compara la orientación de `npx @pathbit/agentdevkit next` con
  el inventario de `npx @pathbit/agentdevkit document --markdown`. En un
  proyecto con el kit instalado, `sync --check` comprueba la sincronización.
  [CLI][cli] · [Documentación de sistemas existentes][legado] ·
  [Clientes compatibles][compatibilidade]
- **BMad Method**. Usa `bmad` en el cliente de IA para consultar la siguiente
  etapa. Si usas el árbol de tickets, `tickets.py next` muestra la cola de
  trabajo en la terminal. Para investigar código existente, consulta
  `bmad-deep-recon`. [Proyecto existente][bmad-existing] ·
  [Planificación][bmad-plan] · [Árbol de tickets][bmad-tickets]
- **OpenSpec**. Después de crear un cambio con la skill `openspec-propose`,
  consulta `openspec status --change <id>` en la terminal. Compara los archivos
  del cambio con las specs vigentes para ver qué incorpora el archivado.
  [CLI][openspec-cli] · [Estructura y deltas][openspec-concepts]
- **GitHub Spec Kit**. Sigue el flujo de `/speckit-specify` a
  `/speckit-implement` y comprueba `spec.md`, `plan.md` y `tasks.md`. Usa
  `/speckit-converge` para buscar diferencias entre el código y esos artefactos.
  Para un workflow iniciado desde la CLI, consulta
  `specify workflow status <run_id>`. [Guía rápida][speckit-quickstart] ·
  [Workflows][speckit-workflows]
- **Tech Leads Club**. Comprueba cómo `tlc-spec-lean` organiza las porciones y
  los criterios en `plan.md` y activa una revisión por otro agente. En
  `tlc-spec-driven`, mira el `tasks.md` del flujo formal y la asociación entre
  criterios, verificaciones y pruebas. [Lean][tlc-lean] ·
  [Spec Driven][tlc-driven] · [Clientes compatibles][tlc-catalog]
- **dotcontext**. Mira los planes y el contexto guardados en `.context/`. Con la
  CLI instalada, `dotcontext admin workflow guide` presenta la orientación del
  PREVC en la terminal. Consulta también la configuración de exportación de
  instrucciones y de integración MCP. [README del proyecto][dotcontext] ·
  [Notas de versión][dotcontext-releases]

## Adoptar solo lo que usas

Consulta los flujos reconocidos en el proyecto antes o después de instalar el
kit:

```console
npx @pathbit/agentdevkit next --integrations
```

La consulta usa archivos y carpetas locales para señalar referencias y
documentos que puedes aprovechar. Usa `--intent product` o `--intent run` para
indicar tu objetivo y `--json` para obtener una salida estructurada. Cuando
encuentra indicios en el proyecto, `next` sugiere esta consulta y mantiene la
orientación principal. Las aprobaciones del proyecto siguen siendo válidas.

Si el proyecto ya tiene specs o decisiones revisadas, empieza por ellas. Elige
una fuente para los criterios de aceptación de cada entrega y registra dónde
quedan las pruebas. Esto permite, por ejemplo, mantener las specs en OpenSpec y
usar AgentDevKit para la preparación local y las instrucciones compartidas.

En un proyecto existente, mira primero el plan con `init --dry-run` y limita las
referencias de AgentDevKit con `--agents`. Instala y configura cada herramienta
externa en una acción separada, siguiendo su documentación cuando use los mismos
clientes o rutas. [Instalación de AgentDevKit][instalacao]

[cli]: cli.md
[fluxo]: workflow.md
[instalacao]: installation.md
[legado]: documentation.md#documentar-un-sistema-en-uso
[compatibilidade]: ../../../.pbai4devs/COMPATIBILITY.md
[revisao]: ../../../.pbai4devs/commands/review-delivery/COMMAND.md
[bmad]: https://docs.bmad-method.org/
[bmad-existing]: https://docs.bmad-method.org/scenarios/change-an-existing-codebase/
[bmad-install]: https://docs.bmad-method.org/start/install-bmad/
[bmad-modules]: https://docs.bmad-method.org/customize/add-modules/
[bmad-plan]: https://docs.bmad-method.org/scenarios/plan-a-feature-as-a-team/
[bmad-review]: https://docs.bmad-method.org/build/review-a-change/
[bmad-tickets]: https://docs.bmad-method.org/reference/ticket-tree/#what-is-ready
[openspec]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/start/overview.md
[openspec-cli]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/reference/cli.md
[openspec-concepts]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/guides/concepts.md
[openspec-setup]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/start/setup.md
[openspec-skills]: https://github.com/Fission-AI/OpenSpec/blob/v2.0.0/docs-lab/reference/skills.md
[openspec-upgrade]: https://github.com/Fission-AI/OpenSpec/releases/tag/v2.0.0
[speckit]: https://github.com/github/spec-kit
[speckit-core]: https://github.github.com/spec-kit/overview/core.html#check-installed-tools
[speckit-existing]: https://github.github.com/spec-kit/how-to/existing-projects.html
[speckit-extensions]: https://github.github.com/spec-kit/extensions/cli.html
[speckit-integrations]: https://github.github.com/spec-kit/integrations/cli.html
[speckit-none]: https://github.github.com/spec-kit/integrations/none.html
[speckit-quickstart]: https://github.github.com/spec-kit/quickstart
[speckit-verify]: https://github.github.com/spec-kit/reference/agentic-sdd.html
[speckit-workflows]: https://github.github.com/spec-kit/workflows/overview.html
[tlc-lean]: https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28development%29/tlc-spec-lean/SKILL.md
[tlc-driven]: https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28development%29/tlc-spec-driven/SKILL.md
[tlc-catalog]: https://github.com/tech-leads-club/agent-skills#-supported-agents
[dotcontext]: https://github.com/vinilana/dotcontext#what-dotcontext-is
[dotcontext-cli]: https://github.com/vinilana/dotcontext#cli-reference
[dotcontext-evidence]: https://github.com/vinilana/dotcontext#executable-evidence
[dotcontext-releases]: https://github.com/vinilana/dotcontext/releases
[dotcontext-runtime]: https://github.com/vinilana/dotcontext#harness-runtime

[reading-en]: ../../guides/comparison.md
[reading-pt]: ../../pt-BR/guides/comparison.md
[reading-es]: comparison.md
