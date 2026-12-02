---
description: Fuente compartida y sincronización de servidores MCP por harness.
status: rascunho
language: es
---

# Sincronización MCP por harness

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

## Objetivo

Declarar los servidores MCP del proyecto en `.pbai4devs/mcp/servers.json` y
mantener la configuración nativa de los harnesses seleccionados en cada
instalación, actualización o sincronización. Los proyectos que ya tienen una
configuración conservan sus entradas propias y las decisiones de confianza
de cada cliente.

## Requisitos funcionales

- El manifiesto del proyecto incluye una versión de esquema, IDs estables,
  transportes HTTP y stdio, selección opcional por cliente y referencias a
  variables de entorno. `update` conserva el manifiesto del proyecto. En
  instalaciones anteriores, la ausencia del manifiesto equivale a tener
  cero servidores declarados.
- El catálogo comienza vacío. El equipo puede editar el JSON o usar
  `mcp list`, `mcp add`, `mcp set` y `mcp remove`. La sincronización
  aplica los servidores declarados a los clientes seleccionados.
- `init`, `update`, `sync`, los cambios de selección mediante `agents` y el
  sincronizador directo usan la misma planificación MCP. `doctor`,
  `sync --check` y las simulaciones muestran los destinos, los pendientes y
  los conflictos aplicables. La selección `none` no genera configuración nativa.
- Una entrada equivalente que ya existe satisface la configuración y sigue
  siendo propiedad del proyecto. Al quitar un servidor o un cliente, solo se
  retira la contribución intacta del kit. Se conservan los IDs en conflicto y
  las entradas que el proyecto haya modificado, incluso con `--force`.

## Destinos del proyecto

| Cliente | Archivo y estructura |
| --- | --- |
| [Claude Code][claude] | `.mcp.json` en la raíz, `mcpServers`. |
| [Codex][codex] | `.codex/config.toml`, `[mcp_servers.<id>]`. |
| [Cursor][cursor] | `.cursor/mcp.json`, `mcpServers`. |
| [Copilot CLI][copilot] | `.mcp.json` si existe, en otros casos `.github/mcp.json`, `mcpServers`. |
| [VS Code][vscode] | `.vscode/mcp.json`, `servers`, con Copilot seleccionado. |
| [OpenCode 2][opencode] | `opencode.json(c)` en la raíz o en `.opencode/`, `mcp.servers`. |
| [Antigravity][antigravity] | `.agents/mcp_config.json`, `mcpServers`. |
| [ZCode][zcode] | `.zcode/config.json`, `mcp.servers`. |
| [Kimi Code][kimi] | `.kimi-code/mcp.json`, `mcpServers`. |
| [MiniMax Code][minimax] | `.mcp.json` en la raíz, `mcpServers`. |
| [MiMo Code][mimo] | `.mimocode/mimocode.json(c)`, `mcp`. |
| [DeepSeek Harness][deepseek] | Depende del plugin MCP instalado. La CLI informa de la limitación cuando no hay un formato nativo comprobado. |

Claude Code y MiniMax leen el mismo archivo. La proyección reúne las
contribuciones compatibles sin duplicar IDs. Las herramientas instaladas
pueden detectar ese archivo aunque el kit no las haya seleccionado. Si no
se ha comprobado la equivalencia de un formato o transporte, se emite un
diagnóstico por cliente y por ID.

[OpenCode][opencode-config] carga las dos capas. La configuración en
`.opencode/` puede prevalecer sobre la de la raíz. La sincronización
comprueba la entrada efectiva antes de declarar la convergencia e informa
de conflictos entre capas. Copilot usa el filtro de herramientas declarado
para el servidor y conserva los filtros de las entradas nativas existentes.
La detección de `.kimi-code/mcp.json` en el proyecto es propia de Kimi Code.

## Preservación y seguridad

- La raíz es el directorio de trabajo o la ruta indicada con `--target`,
  cualquiera sea el origen del ejecutable. Al aplicar, Claude Code usa
  `mcp add-json --scope project` y OpenCode 2 usa `mcp add` de proyecto
  en directorios temporales con perfiles aislados. El kit verifica la
  entrada nativa y publica la combinación en la raíz elegida. Los clientes
  sin un comando de proyecto comprobado usan su archivo de proyecto. La
  simulación y la verificación solo calculan el plan.

- La sincronización conserva los archivos personales de los harnesses, las
  decisiones de confianza, las entradas nativas propias, los comentarios,
  los permisos y el índice de Git. Si es necesario escribir en un archivo
  que Git ya rastrea, se aplica la protección vigente del kit. Las entradas
  equivalentes siguen siendo válidas como configuración del proyecto.
- El kit guarda referencias a credenciales cuando el formato nativo lo
  permite. Durante la planificación, el diagnóstico y la sincronización,
  el kit se limita a proyectar la configuración y deja la lectura de
  credenciales, los cambios en el entorno global, la instalación de
  dependencias y el arranque de servidores fuera de ese flujo.
- La planificación y las protecciones existentes gestionan configuraciones
  inválidas, duplicados, rutas fuera del proyecto, enlaces y cambios
  concurrentes. Los diagnósticos identifican rutas e IDs sin revelar su
  contenido.
- El estado local registra pruebas de propiedad por destino e ID y excluye
  los valores de configuración. Las proyecciones y el estado forman parte
  de la misma transacción de recuperación. Toda eliminación exige esa prueba.

## Plan de implementación propuesto

1. Registrar el esquema, el catálogo y los adaptadores en `.pbai4devs`.
   Confirmar los formatos y los límites de cada cliente, incluidas las
   variantes JSONC y las tablas TOML. Incluir el recurso en la distribución
   y en las reglas de compilación y exclusión.
2. Implementar un planificador MCP compartido con edición localizada de
   JSON, JSONC y TOML. Integrar la validación y las proyecciones en la
   instalación y en la sincronización directa. Volver a validar las
   entradas dentro de la transacción existente.
3. Añadir las órdenes y los diagnósticos a la CLI. Validar la selección y
   la sincronización en Codex, Claude Code y los demás destinos.
4. Actualizar el catálogo, la documentación y la [guía MCP][mcp-guide].
   Ejecutar las pruebas, la revisión
   independiente y la sincronización final con `--check`.

## Criterios de aceptación

Las pruebas se registran en `.agent-tests/mcp-harness-sync/<execucao>/`.

| ID | Prueba | Resultado esperado | Evidencia |
| --- | --- | --- | --- |
| AC-001 | Instalar en un proyecto nuevo y actualizar un clon preparado con 0.0.45. | El manifiesto pertenece al proyecto y el kit converge en los destinos de los clientes seleccionados. | `cli-lifecycle.log` |
| AC-002 | Comparar los flujos de la CLI y del sincronizador directo y repetir con `--check`. | Los bytes y los diagnósticos coinciden. La segunda ejecución no tiene escrituras pendientes. | `sync-parity.log` |
| AC-003 | Añadir y quitar clientes y servidores con casos de prueba en JSON, JSONC y TOML. | Solo cambian las contribuciones comprobadas. Se conservan las entradas del proyecto, los comentarios, el índice y los permisos. | `mcp-preservation.log` |
| AC-004 | Probar configuraciones inválidas y fallos antes y durante la aplicación. | Se diagnostican colisiones, enlaces, duplicados y cambios concurrentes. La recuperación mantiene la coherencia entre el estado y los archivos. | `mcp-recovery.log` |
| AC-005 | Verificar el manifiesto, las proyecciones y la detección nativa del perfil inicial. | Codex y Claude Code leen la configuración del proyecto. Los demás destinos y formatos se validan según la matriz. | `mcp-harnesses.json` |
| AC-006 | Empaquetar con la compilación oficial e instalar desde el tarball. | El paquete incluye el esquema, el catálogo y el código. La instalación converge y los archivos privados quedan fuera de la distribución. | `mcp-distribution.log` |

## Dependencias, documentación y aprobación

La propuesta reutiliza el [PRD](../../product/prd.md), la
[UX de la CLI](../../product/ux-ui.md), el [diseño](../../product/design.md),
la [hoja de ruta](../../product/roadmap.md) y los contratos de
[sincronización](../safe-synchronization/SPEC.md),
[recuperación](../recuperacao-conservadora/SPEC.md) y
[preservación TOML](../toml-preservacao/SPEC.md).
La [guía MCP][mcp-guide] documenta el registro y la comprobación.
El usuario definió el JSON editable, las órdenes de registro y las proyecciones
nativas como alcance. La versión y la publicación se decidirán más adelante.

[reading-pt]: ../../../specs/mcp-harness-sync/SPEC.md
[reading-en]: ../../../en/specs/mcp-harness-sync/SPEC.md
[reading-es]: SPEC.md

[antigravity]: https://antigravity.google/docs/mcp
[claude]: https://code.claude.com/docs/en/mcp
[codex]: https://learn.chatgpt.com/docs/config-file/config-basic
[copilot]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-mcp-servers
[cursor]: https://cursor.com/docs/mcp
[deepseek]: https://github.com/deepseek-ai/deepseek-harness/discussions/13149
[kimi]: https://moonshotai.github.io/kimi-code/en/customization/mcp.html
[mimo]: https://github.com/XiaomiMiMo/MiMo-Code
[mcp-guide]: ../../kit/mcp/README.md
[minimax]: https://github.com/MiniMax-AI/minimax-code/blob/main/docs/examples.md
[opencode]: https://opencode.ai/docs/mcp-servers/
[opencode-config]: https://opencode.ai/docs/config/
[vscode]: https://code.visualstudio.com/docs/agents/reference/mcp-configuration
[zcode]: https://zcode.z.ai/en/docs/mcp-services
