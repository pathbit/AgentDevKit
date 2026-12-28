---
description: Fuente compartida y sincronización de servidores MCP por harness.
status: draft
---

# Sincronización MCP por harness

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Declarar los servidores MCP del proyecto en `.pbai4devs/mcp/servers.json` y
mantener las configuraciones nativas de los harnesses seleccionados en cada
instalación, actualización o sincronización. Un proyecto con configuración
existente conserva sus entradas propias y las decisiones de confianza de cada
cliente.

## Requisitos funcionales

- El manifiesto del proyecto tiene versión de esquema, IDs estables,
  transportes HTTP y stdio, selección opcional por cliente y referencias a
  variables de entorno. `update` preserva el manifiesto del proyecto. En las
  instalaciones antiguas, un manifiesto ausente equivale a cero servidores
  declarados.
- El catálogo empieza vacío. El equipo puede editar el JSON directamente o usar
  `mcp list`, `mcp add`, `mcp set` y `mcp remove`. La sincronización aplica los
  servidores declarados a los clientes seleccionados.
- `init`, `update`, `sync`, el cambio de selección con `agents` y el
  sincronizador directo usan la misma planificación MCP. `doctor`,
  `sync --check` y las simulaciones muestran los destinos, pendientes y
  conflictos aplicables. La selección `none` no genera configuración nativa.
- Una entrada equivalente preexistente satisface la configuración sin ser
  adoptada. Eliminar un servidor o un cliente retira solo la contribución
  intacta del kit. Los IDs en colisión y las entradas modificadas por el
  proyecto se preservan, incluso con `--force`.

## Destinos de proyecto

| Cliente | Archivo y estructura |
| --- | --- |
| [Claude Code][claude] | `.mcp.json` en la raíz, `mcpServers`. |
| [Codex][codex] | `.codex/config.toml`, `[mcp_servers.<id>]`. |
| [Cursor][cursor] | `.cursor/mcp.json`, `mcpServers`. |
| [Copilot CLI][copilot] | `.mcp.json` cuando existe, si no `.github/mcp.json`, `mcpServers`. |
| [VS Code][vscode] | `.vscode/mcp.json`, `servers`, en la selección Copilot. |
| [OpenCode 2][opencode] | `opencode.json(c)` en la raíz o en `.opencode/`, `mcp.servers`. |
| [Antigravity][antigravity] | `.agents/mcp_config.json`, `mcpServers`. |
| [ZCode][zcode] | `.zcode/config.json`, `mcp.servers`. |
| [Kimi Code][kimi] | `.kimi-code/mcp.json`, `mcpServers`. |
| [MiniMax Code][minimax] | `.mcp.json` en la raíz, `mcpServers`. |
| [MiMo Code][mimo] | `.mimocode/mimocode.json(c)`, `mcp`. |
| [DeepSeek Harness][deepseek] | Depende del plugin de MCP instalado. La CLI informa de la limitación cuando no hay un formato nativo comprobado. |

Claude Code y MiniMax leen el mismo archivo. La proyección reúne las
contribuciones compatibles sin duplicar IDs; las herramientas instaladas pueden
descubrir ese archivo aunque el kit no las haya seleccionado. Un formato o
transporte sin equivalencia comprobada genera un diagnóstico por cliente y por
ID.

[OpenCode][opencode-config] carga las dos capas. La configuración de
`.opencode/` puede sobrescribir la de la raíz. El sync verifica la entrada
efectiva antes de declarar la convergencia e informa de las colisiones entre
las capas.
Copilot usa el filtro de herramientas declarado para el servidor y preserva el
filtro de las entradas nativas existentes. El descubrimiento de proyecto de
`.kimi-code/mcp.json` es específico de Kimi Code.

## Preservación y seguridad

- La raíz es el directorio de ejecución o el definido en `--target`, sea cual
  sea el origen del ejecutable. Al aplicar, la CLI de Claude Code usa
  `mcp add-json --scope project` y la de OpenCode 2 usa `mcp add` en
  directorios temporales con perfiles aislados. El kit comprueba la entrada
  nativa y publica la fusión en la raíz elegida. Los destinos sin un comando de
  proyecto comprobado usan el archivo del proyecto. La simulación y la
  verificación solo calculan el plan.

- El sync preserva los archivos personales de los harnesses, las decisiones de
  confianza, las entradas nativas propias, los comentarios, los permisos y el
  índice Git. Un archivo rastreado que exigiría escritura sigue la protección
  actual del kit.
  Las entradas equivalentes siguen aceptándose como configuración propia.
- El kit escribe referencias a las credenciales donde el formato nativo lo
  permite. El kit nunca lee los valores de las credenciales para proyectar la
  configuración, ni modifica el entorno global, instala dependencias
  automáticamente o inicia servidores durante la planificación, el diagnóstico
  y la sincronización.
- La configuración no válida, los duplicados, las rutas fuera del proyecto, los
  enlaces y los cambios concurrentes los tratan la planificación y las
  protecciones existentes. Los diagnósticos identifican rutas e IDs sin exponer
  contenidos.
- El estado local registra la prueba de propiedad por destino e ID, sin guardar
  valores de configuración. Las proyecciones y el estado forman parte de la
  misma transacción de recuperación. Cualquier eliminación depende de esa
  prueba.

## Plan de implementación propuesto

1. Registrar el esquema, el catálogo y los adaptadores en `.pbai4devs`.
   Confirmar los formatos y los límites de cada cliente, incluidas las
   variantes JSONC y las tablas TOML. Incluir el recurso en la distribución y
   en las reglas de build e ignore.
2. Implementar un planificador MCP compartido con edición localizada en JSON,
   JSONC y TOML. Integrar la validación y las proyecciones en la instalación y
   en el sync directo, junto con la revalidación de las entradas en la
   transacción existente.
3. Integrar los comandos y los resultados en la CLI. Validar la selección y la
   sincronización para Codex y Claude Code, además de los demás destinos.
4. Actualizar el catálogo, la compatibilidad y la [guía MCP][mcp-guide].
   Ejecutar las pruebas, la revisión independiente y el sync final con
   `--check`.

## Criterios de aceptación

Las pruebas quedan en `.agent-tests/mcp-harness-sync/<ejecución>/`.

| ID | Prueba | Resultado esperado | Evidencia |
| --- | --- | --- | --- |
| AC-001 | Instalar en un proyecto nuevo y actualizar un clon preparado con la 0.0.45. | El manifiesto pertenece al proyecto y el kit converge en los destinos de los clientes elegidos. | `cli-lifecycle.log` |
| AC-002 | Comparar las vías de la CLI y del sincronizador directo y repetir con `--check`. | Mismos bytes y diagnósticos. La segunda ejecución no tiene escrituras pendientes. | `sync-parity.log` |
| AC-003 | Añadir y eliminar clientes y servidores con fixtures JSON, JSONC y TOML. | Solo cambian las contribuciones comprobadas. Las entradas humanas, los comentarios, el índice y los permisos se siguen preservando. | `mcp-preservation.log` |
| AC-004 | Ejercitar una configuración no válida y fallos antes y durante la aplicación. | Las colisiones, los enlaces, los duplicados y los cambios concurrentes reciben diagnóstico; la recuperación mantiene coherentes el estado y los archivos. | `mcp-recovery.log` |
| AC-005 | Verificar el manifiesto, las proyecciones y el descubrimiento nativo del perfil inicial. | Codex y Claude Code leen la configuración de proyecto. Los demás destinos y formatos se validan según la matriz. | `mcp-harnesses.json` |
| AC-006 | Empaquetar con el build oficial e instalar desde el tarball. | El paquete incluye el esquema, el catálogo y el código; la instalación converge y deja los archivos privados fuera de la distribución. | `mcp-distribution.log` |

## Dependencias, documentación y aprobación

El incremento reutiliza el [PRD](../../product/prd.md), la
[UX de la CLI](../../product/ux-ui.md), el [diseño](../../product/design.md),
el [roadmap](../../product/roadmap.md) y los contratos de
[sync](../safe-synchronization/SPEC.md),
[recuperación](../conservative-recovery/SPEC.md) y
[preservación TOML](../toml-preservation/SPEC.md).
La [guía MCP][mcp-guide] documenta el registro y la verificación.
El usuario definió como alcance el JSON editable, los comandos de registro y
las proyecciones nativas. La versión y la publicación son decisiones
posteriores.

[antigravity]: https://antigravity.google/docs/mcp
[claude]: https://code.claude.com/docs/en/mcp
[codex]: https://learn.chatgpt.com/docs/config-file/config-basic
[copilot]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
[cursor]: https://cursor.com/docs/mcp
[deepseek]: https://github.com/deepseek-ai/deepseek-harness/discussions/13149
[kimi]: https://moonshotai.github.io/kimi-code/en/customization/mcp.html
[mimo]: https://github.com/XiaomiMiMo/MiMo-Code
[mcp-guide]: ../../../../.pbai4devs/mcp/README.md
[minimax]: https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md
[opencode]: https://opencode.ai/docs/mcp-servers/
[opencode-config]: https://opencode.ai/docs/config/
[vscode]: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
[zcode]: https://zcode.z.ai/en/docs/mcp-services

[reading-en]: ../../../specs/mcp-harness-sync/SPEC.md
[reading-pt]: ../../../pt-BR/specs/mcp-harness-sync/SPEC.md
[reading-es]: SPEC.md
