---
description: Preservación del alcance de las reglas generadas para Claude Code.
status: draft
---

# Alcance de las reglas en Claude Code

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Evitar que las reglas condicionales del hub se carguen globalmente en Claude y
mantener intactas las reglas humanas, el índice Git y las configuraciones
existentes.

## Requisitos funcionales

- `always_on` puede generarse en `.claude/rules` como regla global.
- `glob` exige un ámbito Claude `paths` explícito y con sintaxis admitida para
  generar una regla por rutas. Sin ese metadato, mantén la lectura explícita.
  Incluso con él, no presupongas que el glob equivale entre clientes.
- `manual` y `model_decision` no tienen un equivalente automático comprobado en
  Claude. Mantén el acceso explícito sin crearlas como reglas globales.
- La misma decisión vale para las generaciones automáticas y las entradas
  nativas explícitas. Los metadatos no válidos o ambiguos no deben dar como
  resultado una regla global.
- Preserva las reglas humanas y el frontmatter incompatible o ambiguo, incluso
  con `--force`. La identidad de contenido no demuestra propiedad.
- Al migrar una referencia antigua, preserva las rutas sin propiedad o
  integridad comprobadas y bloquea la eliminación de contenido rastreado o
  staged.
  El hash de bytes, por sí solo, no demuestra la propiedad ni la preservación
  de los metadatos: los sustitutos idénticos y los cambios de modo o de
  atributos pueden ser humanos. Sin pruebas suficientes, preserva y pide
  revisión.
  Una referencia antigua humana, modificada o sin propiedad que todavía pueda
  cargarse globalmente debe generar un conflicto: `--check` y JSON no deben
  indicar éxito, ni la operación aplicar cambios parciales inseguros.
  Al desmarcar Claude, se pueden conservar esas reglas y completar la
  selección, siempre que se avise de que aún pueden estar activas y que los
  diagnósticos de verificación sigan sin aprobar hasta que se resuelva la
  situación.
- `init`, `update`, la selección de agentes, `sync` y `--check` deben aplicar
  el mismo contrato, sin modificar la configuración de Git, el índice ni los
  ignores del proyecto. Eso incluye la ejecución directa del script de
  sincronización: un `--check` no debe declarar éxito si las reglas Claude
  conservadas aún pueden estar activas.
  También debe señalarse una frontera que impida inspeccionar `.claude/rules`
  cuando el catálogo contenga solo reglas globales.
  La inspección debe tener en cuenta las subcarpetas que Claude carga aunque
  sus nombres normalmente indiquen caché; no descartes registros de reglas
  heredadas sin resolver su preservación y su posible carga.

## Requisitos no funcionales

Mantén las referencias pequeñas y sin enlaces simbólicos. `--check` es de solo
lectura. Los errores deben identificar la ruta y la acción necesaria, sin
exponer contenido privado. Las pruebas y las fixtures se versionan; sus salidas
no.

## Alcance y límites

El cambio cubre el destino, el frontmatter, el manifiesto, el estado, el
catálogo y la migración de las reglas Claude. La política de Copilot debe
preservarse y probarse. No presupone que los globs de Claude y Antigravity
sean equivalentes ni que un enlace Markdown se cargue automáticamente. No
promete atomicidad ante ediciones concurrentes: esa limitación se trata en la
[recuperación conservadora](../conservative-recovery/SPEC.md).

## Restricciones técnicas

Claude interpreta `paths` y puede cargar una regla sin ámbito cuando el YAML no
es válido. Usa una serialización validada y falla antes de modificar el destino
en los casos no admitidos. El planificador de
`.pbai4devs/scripts/lib/claude-rule-scope.mjs` acepta un subconjunto de YAML y
está integrado en el sync local. La implementación y su migración todavía
dependen de las verificaciones pendientes que figuran abajo, incluidas la
concurrencia y Windows.

## Criterios de aceptación y verificación

Las evidencias propuestas quedan en `.agent-tests/claude-rule-scope/`; todos
los criterios están pendientes y exigen ejecución y revisión independientes.

- **AC-001 — pending:** Con Node 24+, ejecuta las pruebas del planificador y de
  integración. En reglas y YAML sintéticos, los disparadores y metadatos no
  válidos no amplían el alcance, incluidas las líneas `nativo` del manifiesto.
  Las referencias manuales, por decisión o sin `paths` no entran en
  `.claude/rules`.
  Evidencia: `planejamento.log`.
- **AC-002 — pending:** Con Git y fixtures con contenido humano y staged,
  ejecuta `init`, `update`, `agents` y `sync` y compara byte a byte los datos
  humanos, el índice, la configuración, `.git/info/exclude` y los ignores.
  Incluye contenido humano idéntico o fusionado, modificación y eliminación
  staged, enlaces y alias. Evidencia: `preservacao.log`.
- **AC-003 — pending:** En fixtures con referencias propias, humanas, editadas
  y staged, las pruebas de migración eliminan solo las referencias propias,
  intactas y sin rastrear, con propiedad y metadatos comprobados; los demás
  casos se preservan y se señalan, incluso después de desmarcar Claude. Incluye
  un sustituto de bytes idénticos y cambios de modo y de atributos. Comprueba
  destinos, estado, catálogo y manifiesto. Evidencia: `migracao.log`.
- **AC-004 — pending:** Con Claude disponible y una fixture aislada, registra
  `InstructionsLoaded` para una referencia generada por el instalador: se carga
  con el archivo correspondiente, sin cargarse al inicio ni fuera del alcance.
  Verifica por separado la lectura del origen. Evidencia: `claude.json`.
- **AC-005 — pending:** Con selecciones de Claude, Copilot y Antigravity, las
  pruebas de adaptadores y las fixtures mixtas no amplían el alcance ni
  declaran una equivalencia no comprobada. Evidencia: `clientes.log`.
- **AC-006 — pending:** En macOS, Linux y Windows, ejecuta las pruebas de
  fallos y concurrencia aplicables y registra las limitaciones de plataforma.
  Aserción: ningún pendiente cuenta como aprobado. Evidencia:
  `plataformas.log`.

Las pruebas `tests/claude-rule-scope.test.mjs` y
`tests/claude-rule-scope-integration.test.mjs` cubren el planificador y el sync
directo; `tests/claude-rule-cli.test.mjs` cubre las entradas de la CLI. Con
Claude Code 2.1.322, una regla `glob` generada por el sync integrado se cargó
solo para el archivo correspondiente; la lectura explícita del origen se
verificó en una sesión aparte. Eso no demuestra la lectura automática del
origen, la generación por el instalador, los demás criterios ni la equivalencia
con Antigravity.
En otra fixture, `InstructionsLoaded` registró al inicio tanto una referencia
heredada `always_on` como una `model_decision`, ambas sin `paths`. Los eventos
de lectura de las fuentes aparecieron solo cuando se pidieron en una sesión
aparte; la ausencia de `Read` no descarta un acceso interno. La prueba usó un
sandbox en macOS, con una sesión por condición, y no demuestra obediencia ni
determinismo.

## Impacto en la documentación

Actualizar la compatibilidad, las guías de recursos y de la CLI, los índices y
las indicaciones de migración según el comportamiento final. Explicar las
referencias de lectura explícita y los pendientes de los archivos antiguos sin
propiedad comprobada.

## Dependencias de otras specs

Comprobar la [sincronización segura](../safe-synchronization/SPEC.md), el
[descubrimiento y la preservación](../discovery-preservation/SPEC.md) y la
[recuperación conservadora](../conservative-recovery/SPEC.md).

## Referencias y aprobación

[PRD](../../product/prd.md), [UX/UI](../../product/ux-ui.md),
[diseño](../../product/design.md), [roadmap](../../product/roadmap.md) y
el estado local en `.pbai4devs/state/configuration/STATE.md`.

Fuentes primarias: [reglas de Claude](https://code.claude.com/docs/en/memory) y
[reglas de Antigravity](https://antigravity.google/docs/rules/).
El usuario autorizó las mejoras; la revisión técnica, el destino exacto del
fallback y los detalles de la migración todavía deben cerrarse antes de la
entrega.

[reading-en]: ../../../specs/claude-rule-scope/SPEC.md
[reading-pt]: ../../../pt-BR/specs/claude-rule-scope/SPEC.md
[reading-es]: SPEC.md
