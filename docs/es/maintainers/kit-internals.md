---
description: Notas de implementación de los scripts y las herramientas del kit, para quien mantiene AgentDevKit.
---

# Notas de implementación del kit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Texto de mantenimiento que salió de las guías instaladas en los proyectos. El
uso de cada script sigue en el README de su carpeta, en `.pbai4devs/scripts/`.

## Utilidades de `scripts/lib`

`runtime.mjs` centraliza el requisito de Node.js 24+, la raíz del repositorio y
la identificación del archivo ejecutado. No instala runtimes ni configura la
máquina.
También busca ejecutables opcionales en el PATH sin iniciar un shell.

`managed-content.mjs` delimita los bloques Markdown que el kit puede
administrar.
`managed-toml.mjs` lee bloques de instalaciones antiguas de Gemini CLI para
validar y retirar las referencias cuya propiedad quedó registrada.
`managed-toml-parser.mjs` usa `smol-toml.cjs` para validar el documento antes
de localizar el prompt y reconocer su bloque administrado. El bundle es
[smol-toml 1.9.1](https://github.com/squirrelchat/smol-toml),
distribuido con `smol-toml.LICENSE` (BSD-3-Clause), sin dependencia del
proyecto de destino. Retirar un bloque puede volver a serializar el valor del
prompt TOML.

`gitignore.mjs` detecta reglas en conflicto y coordina la migración local.
`legacy-exclude.mjs` reconoce el bloque exacto de la versión 0.0.21 con una
sola worktree. `legacy-exclude-write.mjs` escribe una copia privada del
original antes de publicar las reglas conservadas. Los conflictos quedan
pendientes de revisión.

`collectErrorDiagnostics`, en `error-reporting.mjs`, recopila datos propios sin
ejecutar getters ni traps de proxies; los datos inseguros o que superan el
límite se señalan como truncados. Otros accesos a errores no están cubiertos.

`recovery-effects.mjs` clasifica las opciones analizadas para que la CLI
aplique la barrera de recuperación antes de despachar. `plugins list` y
`plugins info` son consultas. `tools` y las acciones `plugins install` y
`plugins check` son opacas. La planificación puede usar un área de preparación
privada.

`project-recovery.mjs` inspecciona, inicia, concluye y resuelve operaciones en
el diario que comparten la CLI y el sync directo. Los módulos
`recovery-store.mjs`, `recovery-records.mjs` y `recovery-backup.mjs` se ocupan
del almacenamiento, de los registros y de la verificación de los respaldos.

`adapters.mjs` lee la política de clientes y genera `mirrors.conf`.
`adapter-manifest.mjs` proporciona la cabecera canónica que el inspector
también usa para reconocer la selección sin clientes.

`claude-legacy-exact.mjs` reconoce solo un formato heredado exacto de
referencia de Claude. El reconocimiento no atribuye propiedad ni demuestra que
la regla esté activada.

`catalog.mjs` identifica por la ruta los errores de sintaxis de JSON externo,
sin incluir fragmentos del contenido. No abarca otros diagnósticos.
Ante errores de sintaxis, los lectores JSON locales de `prepare-tools` y
`manage-external-skills` informan del tipo de archivo sin copiar su contenido
ni su ruta. Los errores de lectura mantienen su código y mensaje; no abarca
otros parsers.

`xattr-probe.mjs` consulta atributos y ACL específicos en macOS y detecta
atributos listables en Linux. Los resultados no concluyentes no prueban su
ausencia.
`native-metadata.mjs` se ocupa de la preparación, la verificación y la
publicación de sustituciones con metadatos, incluidas las DACL y los flujos
alternativos en NTFS.

`file-owner.mjs` identifica los archivos POSIX cuyo propietario cambiaría o
cuya lectura por el propietario no se puede dar por supuesta. Los grupos, las
ACL y los cambios concurrentes exigen verificaciones adicionales.

`state-path.mjs` identifica el estado actual o el heredado sin dividir datos;
dos carpetas simultáneas o enlaces simbólicos exigen resolver el conflicto
antes del uso.

## Módulos del sincronizador

- [SCRIPT.mjs][SCRIPT.mjs] proporciona la CLI, las exportaciones públicas y la
  entrada al área de preparación privada.
  [private-stage.mjs][private-stage.mjs] comprueba la identidad de esa área
  antes de permitir operaciones en ese modo.
  [synchronize.mjs][synchronize.mjs] arma el plan, verifica las precondiciones
  y produce el informe de `--check`.
- [manifest.mjs][manifest.mjs] resuelve la selección de clientes y los
  destinos. [references.mjs][references.mjs] trata los formatos de las
  referencias. [projections.mjs][projections.mjs] deriva los catálogos y las
  entradas de la raíz, incluida la retirada de archivos con propiedad
  comprobada.
- [workspace.mjs][workspace.mjs] comprueba los límites y la identidad de las
  rutas. [operations.mjs][operations.mjs] ordena las escrituras y
  eliminaciones, captura los bytes esperados y usa
  [git-safety.mjs][git-safety.mjs] en las consultas Git.
  [derived-state.mjs][derived-state.mjs] conserva los registros de propiedad.
- [metadata.mjs][metadata.mjs] concentra las verificaciones de metadatos.
  [apply.mjs][apply.mjs] aplica el plan y registra la recuperación.
  [backup.mjs][backup.mjs] verifica las copias adicionales que pide `--force`.

## Herramientas candidatas

Otras candidatas quedan supeditadas a la necesidad y se adoptan después de
definir el producto y la arquitectura; esta configuración no añade dependencias
a la aplicación.

| Candidata | Cuándo considerarla |
| --- | --- |
| [emulate][emulate] | Emular servicios usados por las integraciones y el CI. |
| [agent-eval][eval] | Comparar agentes con credenciales e infraestructura. |
| [issue-graph][issues] | Consultar issues vía `gh` o Linear autenticado. |
| [konsistent][consistency] | Aplicar patrones estructurales en un proyecto TS. |
| [phase][performance] | Analizar el rendimiento de un frontend existente. |
| [dev3000][debug] | Depurar servidor o navegador con runtime y proxy preparados. |
| [bash-tool][sdk], [AI SDK][ai] | Implementar agentes en el stack aprobado. |

`next-browser` está archivado. `before-and-after` es una skill en el código
actual; la antigua CLI de npm no representa ese formato. Las colecciones
`agent-skills` son fuentes de skills, no CLIs adicionales. Importa recursos
mediante el flujo del proyecto.

[Volver a mantenimiento](README.md)

[SCRIPT.mjs]: ../../../.pbai4devs/scripts/sync-agents/SCRIPT.mjs
[private-stage.mjs]: ../../../.pbai4devs/scripts/sync-agents/private-stage.mjs
[synchronize.mjs]: ../../../.pbai4devs/scripts/sync-agents/synchronize.mjs
[manifest.mjs]: ../../../.pbai4devs/scripts/sync-agents/manifest.mjs
[references.mjs]: ../../../.pbai4devs/scripts/sync-agents/references.mjs
[projections.mjs]: ../../../.pbai4devs/scripts/sync-agents/projections.mjs
[workspace.mjs]: ../../../.pbai4devs/scripts/sync-agents/workspace.mjs
[operations.mjs]: ../../../.pbai4devs/scripts/sync-agents/operations.mjs
[git-safety.mjs]: ../../../.pbai4devs/scripts/sync-agents/git-safety.mjs
[derived-state.mjs]: ../../../.pbai4devs/scripts/sync-agents/derived-state.mjs
[metadata.mjs]: ../../../.pbai4devs/scripts/sync-agents/metadata.mjs
[apply.mjs]: ../../../.pbai4devs/scripts/sync-agents/apply.mjs
[backup.mjs]: ../../../.pbai4devs/scripts/sync-agents/backup.mjs
[emulate]: https://github.com/vercel-labs/emulate
[eval]: https://github.com/vercel-labs/agent-eval
[issues]: https://github.com/vercel-labs/issue-graph
[consistency]: https://github.com/vercel-labs/konsistent
[performance]: https://github.com/vercel-labs/phase
[debug]: https://github.com/vercel-labs/dev3000
[sdk]: https://github.com/vercel-labs/bash-tool
[ai]: https://github.com/vercel/ai

[reading-en]: ../../maintainers/kit-internals.md
[reading-pt]: ../../pt-BR/maintainers/kit-internals.md
[reading-es]: kit-internals.md
