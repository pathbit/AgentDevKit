---
description: Entregas publicadas, especificaciones y siguientes pasos de AgentDevKit.
status: current
---

# Roadmap

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

AgentDevKit comparte recursos entre agentes y los instala en proyectos nuevos o
existentes, preservando los archivos del equipo. El trabajo sigue producto,
experiencia, diseño, arquitectura, roadmap, spec, implementación y revisión.
El [PRD](prd.md), la [UX de la CLI](ux-ui.md) y el
[diseño técnico](design.md) constan como aprobados; eso no sustituye las
pruebas de cada entrega.

Este roadmap organiza lo ya especificado y lo que falta por verificar.
`[x]` identifica una **release publicada**; no significa que todos los
criterios de las specs se hayan vuelto a auditar. `[-]` indica trabajo en
curso; `[ ]`, trabajo pendiente. Los resultados dependen de las evidencias y
del entorno indicado, no solo de una marca en este documento.

## Entregas publicadas

Las releases de `v0.0.1` a `v0.0.45` constan en [GitHub][releases]. El
[changelog][changelog] detalla cada versión; la tabla agrupa las entregas para
facilitar la lectura. Las versiones registran el comportamiento histórico y no
sustituyen las decisiones más recientes del proyecto.

| Estado | Versiones | Entrega | Especificaciones relacionadas |
| --- | --- | --- | --- |
| [x] | 0.0.1–0.0.3 | Distribución, selección de clientes y fuentes compartidas. | [0.0.1][v1], [0.0.2][v2], [0.0.3][v3] |
| [x] | 0.0.4–0.0.6 | Estructura del proyecto, ejemplos, registries, licencia y presentación. | [GitHub Packages][packages], [0.0.4][v4], [0.0.5][v5], [0.0.6][v6] |
| [x] | 0.0.7–0.0.10 | Proyectos existentes, preservación, coexistencia y dos registries. | [0.0.7][v7], [0.0.8][v8], [0.0.9][v9], [dos registries][dual], [0.0.10][v10] |
| [x] | 0.0.11–0.0.13 | Seguridad local, integración aditiva y pruebas en proyectos reales. | [seguridad][security], [integración][additive], [proyectos reales][real] |
| [x] | 0.0.14–0.0.16 | Preservación del ignore de la raíz, especialistas y CI portable. | [ignore del proyecto][project-ignore], [desarrollo][development], [CI][ci] |
| [x] | 0.0.17–0.0.21 | Migración del estado, sincronización, ignore local histórico y tags. | [estado][state], [sincronización][sync], [ignore de clientes][client-ignore], [herramienta][tool], [tags][tags] |
| [x] | 0.0.22–0.0.23 | Descubrimiento, preservación, destinos y orden de implementación. | [descubrimiento][discovery], [destinos][targets], [orden][order] |
| [x] | 0.0.24–0.0.27 | Protección del contenido humano, revisión, índice y límites de las consultas Git. | [descubrimiento][discovery], [sincronización][sync] |
| [x] | 0.0.28–0.0.30 | Preparación y ejecución de scripts, bootstrap y matriz de proyectos. | [desarrollo][development], [descubrimiento][discovery] |
| [x] | 0.0.31–0.0.33 | Diario de recuperación, revisión por criterios y migración de adaptadores. | [recuperación][recovery], [diario][journal], [alcance Claude][claude-scope] |
| [x] | 0.0.34 | Recorrido guiado y referencias a métodos ya presentes en el proyecto. | [experiencia guiada][guided] |
| [x] | 0.0.35 | Inventario y recorrido de documentación de sistemas existentes. | [documentación de sistemas heredados][legacy-doc] |
| [x] | 0.0.36–0.0.38 | Selección de clientes guardada por proyecto, retirada de Gemini CLI, subagentes nativos de ZCode y vista previa de bloqueos de metadatos en macOS. | [changelog][changelog] |
| [x] | 0.0.39–0.0.42 | Lista de agentes marcables, `init --local`, integración y publicación por `main`, npm 12 y procedencia de macOS. | [changelog][changelog] |
| [x] | 0.0.43–0.0.45 | Selección versionada en `project.json`, diarios y respaldos en `.pbai4devs/.local/`, comandos de Copilot como skills y diagnóstico de ignore por worktree. | [changelog][changelog] |

La [spec inicial][v1] organiza la primera entrega; las demás están en el
[índice de specs][specs]. Una spec aprobada registra un alcance; no demuestra
por sí sola que sus criterios se sigan cumpliendo en todas las versiones o
clientes.
El [control de specs](spec-audit.md) reúne el estado de la auditoría de cada
una.

## Prioridades y pendientes

| Frente | Próxima verificación |
| --- | --- |
| Preservación y recuperación | Revalidar los criterios de las specs de recuperación con las pruebas de Git, metadatos y concurrencia para cada plataforma. [Control de specs](spec-audit.md) |
| Clientes, comandos y recursos | Comprobar los cambios de descubrimiento, metadatos y compatibilidad en el cliente afectado y probar la preservación al actualizar instalaciones existentes. [Compatibilidad](../../../.pbai4devs/COMPATIBILITY.md) |
| Sincronización MCP | Aprobar la propuesta de fuente compartida y sincronización para los harnesses seleccionados. [Spec MCP](../specs/mcp-harness-sync/SPEC.md) |
| Documentación de sistemas existentes | Verificar la relación entre el inventario, el comportamiento del código y las pruebas por flujo. [Guía](../guides/documentation.md) |
| Pipeline y distribución | Ejecutar las pruebas del commit candidato y comparar el artefacto aprobado en los dos registries cuando haya una versión nueva. [Mantenimiento](../maintainers/maintenance.md) |

## Dependencias para una próxima publicación

1. Completar los ajustes y resolver los criterios pendientes de las specs
   afectadas.
2. Probar el estado final y registrar evidencias, limitaciones y revisión
   independiente.
3. Aprobar la matriz de CI y verificar el artefacto candidato antes de
   publicar.
4. Definir la próxima versión y publicar la release y los paquetes asociados a
   su tag; comparar los artefactos publicados y probar su instalación en los
   dos registries.

No se presupone ninguna versión ni fecha futura. La aprobación de una spec o la
existencia de un tag no sustituyen las pruebas del cambio en curso.

## Evolución continua

El registro de validaciones de candidatas anteriores salió de este archivo;
consulta `git log -p -- docs/product/roadmap.md`.

- [ ] Revisar las specs y los criterios afectados por la política actual de
  Git, manteniendo el historial de las releases y sin dar por aprobados por
  equivalencia los criterios antiguos. Registrar decisiones y dependencias
  antes de nuevos incrementos.
- [ ] Hacer evolucionar skills, perfiles y pruebas de arquitectura, backend,
  frontend, QA, seguridad, revisión y rendimiento según necesidades
  comprobadas. Usar los subagentes disponibles y revisión adversarial cuando el
  alcance lo permita.
- [ ] Perfeccionar el flujo de configuración, producto, UX, diseño,
  arquitectura y specs: reunir las dudas al principio, respetar las
  dependencias y validar criterios antes de implementar. Las plantillas deben
  apoyar las decisiones sin inventar producto.
- [ ] Validar la selección y la sincronización de los clientes admitidos en las
  interfaces disponibles, incluidos Copilot y Antigravity. Las fuentes
  compartidas siguen en el hub; se conservan los recursos y las configuraciones
  preexistentes del usuario.
- [ ] Verificar la detección y la instalación de Node.js cuando falte, según el
  sistema, y la instalación, actualización y diagnóstico de las herramientas
  mediante comandos reproducibles. Orientar pruebas reales de navegador y
  escritorio cuando corresponda; versionar el código de las pruebas y mantener
  fuera de Git los resultados y proyectos temporales.
- [ ] Mantener la instalación, los requisitos previos, los comandos, la
  solución de problemas y la publicación coherentes con el comportamiento
  efectivo. Las [issues][issues] y las [contribuciones][contributing] pueden
  proponer mejoras; cada entrega exige un alcance y una validación propios.
- [-] Seguir verificando el CI en Linux, macOS y Windows y el flujo de tag,
  release y publicación en los dos registries con el mismo artefacto aprobado.
  El build local conserva una salida anterior divergente y la verificación
  prepara una copia aparte. Las suites de release pasaron en macOS y Linux;
  `full` se simuló. Windows, Actions real y la publicación del estado actual
  están pendientes.

### Elementos abiertos del registro anterior

Enunciados de los elementos que estaban pendientes o en curso en el registro de
candidatas anteriores, en el orden original. Los límites y las evidencias de
cada uno están en el historial de Git indicado arriba; usa los frentes de
prioridades y las evidencias de la versión correspondiente para decidir lo que
aún hay que verificar.

Preservación y fiabilidad:

- [-] Validar y entregar la corrección local de la divergencia entre el sync de
  la CLI y el sincronizador directo.
- [-] Verificar la integración de los
  [registros de recuperación](../specs/recovery-records/SPEC.md), del
  [diario en disco](../specs/disk-journal/SPEC.md) y del
  [respaldo y manifiesto](../specs/recovery-manifest/SPEC.md) en el instalador
  y en el sync.
- [-] Corregir la creación de temporales para no ampliar el modo de los
  archivos existentes; la [spec](../specs/sync-permissions/SPEC.md) registra
  pruebas y límites.
- [-] Completar y revisar los cambios locales de `init`, `update`, `sync`,
  diagnóstico y auditoría.
- [-] Validar la
  [recuperación conservadora](../specs/conservative-recovery/SPEC.md)
  implementada en el instalador y en la sincronización.
- [-] Garantizar la protección y el diagnóstico de los respaldos que pueden
  contener datos privados.
- [-] Verificar la preservación de los metadatos nativos de los archivos
  existentes en las plataformas admitidas.
- [-] Diagnosticar registros derivados divergentes sin sustituir TOML humano.
- [-] Aplicar la decisión actual: las operaciones nuevas no deben modificar la
  configuración de Git, editar `.git/info/exclude` ni crear o modificar ignores
  en la raíz o en los clientes.
- [-] Validar los ajustes de las reglas de Copilot y la preservación de reglas
  y metadatos humanos.
- [-] Corregir el
  [alcance de las reglas Claude](../specs/claude-rule-scope/SPEC.md) y migrar
  las referencias sin ampliar la activación ni borrar contenido humano.
- [-] Validar la skill de implementación en clientes reales.
- [-] Comprobar la creación y el uso de skills en sesiones distintas.
- [-] Verificar el uso compartido entre clientes.
- [-] Al crear un agente con YAML nativos, usar el `sync` de la CLI para
  recomponer el manifiesto y verificar el frontmatter generado.
- [ ] Revisar conflictos y referencias desactualizadas en la sincronización del
  checkout de desarrollo, sin borrar contenido ni exclusiones de Git
  existentes. La situación depende de los archivos y configuraciones locales de
  cada entorno.
- [ ] Ejecutar la suite completa del estado final, incluido el paquete
  instalado, y seguir la matriz real en Linux, Windows y macOS. Los casos NTFS,
  los skips, los volúmenes sin hardlinks y los límites de concurrencia deben
  tener un resultado explícito.
- [-] Verificar los respaldos, la operación pendiente y la revisión del estado
  parcial en la candidata de recuperación conservadora.
- [ ] Actualizar la documentación y registrar evidencias y una revisión
  independiente del diff final antes de crear un commit o un tag o de publicar
  una versión nueva.

Pruebas en proyectos y clientes:

- [-] Ampliar las pruebas en proyectos vacíos y existentes, incluidos archivos
  de agentes propios, staged, colisiones, selección de clientes y operaciones
  repetidas.
- [ ] Repetir las pruebas en proyectos públicos reales, con revisiones fijas y
  el paquete candidato. El comando `test:oss` está separado de `npm test`;
  registrar proyectos, versiones, resultados y bloqueos sin incluir clones ni
  informes en Git.
- [ ] Cotejar el inventario de los catálogos con las fuentes reales antes de
  medir la cobertura; reconstruir índices en copias de prueba, preservando el
  checkout.
- [ ] Mantener una matriz por proyecto, cliente y skill o perfil aplicable, con
  versión, recurso cargado, resultado y evidencia. Distinguir estructura,
  descubrimiento y ejecución real; registrar bloqueos y casos no aplicables.
  Las combinaciones de selección no sustituyen las pruebas de ejecución en cada
  cliente.
- [ ] Mantener las evidencias de la instalación `0.0.21` en un proyecto de
  destino separadas de los cambios futuros del kit; antes de volver a
  aplicarla, comprobar de nuevo los archivos existentes, el índice y el
  `.gitignore` del proyecto. Localizar el informe de esa instalación y hacerlo
  consultable sin exponer datos privados.

[Wiki](../README.md) · [Producto](README.md) · [Specs][specs] ·
[Proceso de release](../maintainers/maintenance.md)

[releases]: https://github.com/pathbit/AgentDevKit/releases
[issues]: https://github.com/pathbit/AgentDevKit/issues
[contributing]: ../CONTRIBUTING.md
[changelog]: ../CHANGELOG.md
[specs]: ../specs/README.md
[v1]: ../specs/v0.0.1/SPEC.md
[v2]: ../specs/v0.0.2/SPEC.md
[v3]: ../specs/v0.0.3/SPEC.md
[packages]: ../specs/github-packages/SPEC.md
[v4]: ../specs/v0.0.4/SPEC.md
[v5]: ../specs/v0.0.5/SPEC.md
[v6]: ../specs/v0.0.6/SPEC.md
[v7]: ../specs/v0.0.7/SPEC.md
[v8]: ../specs/v0.0.8/SPEC.md
[v9]: ../specs/v0.0.9/SPEC.md
[dual]: ../specs/dual-registry/SPEC.md
[v10]: ../specs/v0.0.10/SPEC.md
[security]: ../specs/security-ecosystem/SPEC.md
[additive]: ../specs/additive-integration/SPEC.md
[real]: ../specs/real-projects/SPEC.md
[project-ignore]: ../specs/project-ignore/SPEC.md
[development]: ../specs/development-ecosystem/SPEC.md
[ci]: ../specs/ci-resilience/SPEC.md
[state]: ../specs/state-directory/SPEC.md
[sync]: ../specs/safe-synchronization/SPEC.md
[client-ignore]: ../specs/client-ignore/SPEC.md
[tool]: ../specs/tool-release/SPEC.md
[tags]: ../specs/automatic-release-tags/SPEC.md
[discovery]: ../specs/discovery-preservation/SPEC.md
[targets]: ../specs/target-paths/SPEC.md
[order]: ../specs/preimplementation-order/SPEC.md

[recovery]: ../specs/conservative-recovery/SPEC.md
[journal]: ../specs/disk-journal/SPEC.md
[claude-scope]: ../specs/claude-rule-scope/SPEC.md
[guided]: ../specs/guided-experience/SPEC.md
[legacy-doc]: ../specs/legacy-documentation/SPEC.md

[reading-en]: ../../product/roadmap.md
[reading-pt]: ../../pt-BR/product/roadmap.md
[reading-es]: roadmap.md
