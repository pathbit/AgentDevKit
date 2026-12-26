---
description: "Comandos, opciones y respuestas de AgentDevKit."
language: es
---

# Referencia de la CLI

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Ejecuta el paquete del npm público con `npx`, sin iniciar sesión:

```console
npx @pathbit/agentdevkit --help
```

En las tablas, `agentdevkit` representa `npx @pathbit/agentdevkit`. Ejecuta los
ejemplos en la carpeta del proyecto o indica `--target <directorio>`.

## Comandos

| Comando | Resultado |
| --- | --- |
| `init [directorio]` | Instala el kit en el proyecto o vuelve a aplicar la instalación. |
| `update` | Actualiza la fuente con la versión del paquete ejecutado. |
| `sync` | Actualiza catálogos y referencias a partir de la fuente local. |
| `sync --check` | Comprueba la sincronización sin modificar el proyecto. |
| `doctor` | Diagnostica el kit e indica divergencias. |
| `recovery` | Consulta el diario y la copia de la operación pendiente. |
| `recovery resolve <generación> <id>` | Cierra la operación pendiente ya revisada. |
| `next` | Muestra la siguiente etapa, sin iniciarla. |
| `next --intent run` | Orienta la preparación de un proyecto existente. |
| `next --integrations` | Indica dónde consultar artefactos de otros métodos. |
| `document` | Inventaría un sistema existente mediante una lectura local. |
| `lang [idioma]` | Consulta o cambia el idioma: pt, en o es. |
| `agents` | Muestra los clientes disponibles y la selección guardada. |
| `agents --select` | Abre el menú de selección en una terminal interactiva. |
| `agents codex,claude` | Sustituye la selección y sincroniza las referencias. |
| `agents add <ids>`, `agents remove <ids>` | Cambian los IDs indicados; no aceptan `all` ni `none`. |
| `agents all` | Selecciona todos los clientes compatibles. |
| `agents none` | Mantiene el hub sin ningún cliente específico. |
| `plugins list`, `plugins info <id>` | Consulta los plugins y sus orígenes. |
| `plugins install <id>`, `plugins check <id>` | Prepara o verifica plugins. |
| `tools <acción>` | Consulta, instala, actualiza o ejecuta herramientas. |
| `mcp list` | Lista los servidores MCP declarados en el proyecto. |
| `mcp add <id>` | Declara un servidor con `--url`, `--from` o `-- <comando> [args]`. |
| `mcp set <id>` | Crea o sustituye la declaración, con las mismas opciones. |
| `mcp remove <id>` | Retira la declaración del servidor. |
| `--help`/`-h`, `--version`/`-v` | Ayuda o versión del paquete. |

Sin comando, la CLI ejecuta `init`, que puede crear archivos. `language` es
alias de `lang`; `clients`, de `agents`. El idioma no traduce los documentos
existentes.

Si el diario indica una operación pendiente, consulta el
[procedimiento de recuperación](troubleshooting.md#retomar-despu%C3%A9s-de-una-interrupci%C3%B3n)
antes de ejecutar `recovery resolve`.

`mcp` guarda las declaraciones en `.pbai4devs/mcp/servers.json`. Ejecuta `sync`
para aplicarlas a los clientes y `sync --check` para comprobarlas. Consulta
[MCP en el proyecto](../../../.pbai4devs/mcp/README.md) (en portugués).

## Opciones

| Opción | Uso |
| --- | --- |
| `--target <directorio>` | Proyecto de destino; no la combines con el `[directorio]` de `init`. |
| `--lang <idioma>` | Idioma de esta ejecución; `init`, `update`, `sync` y `agents` también lo guardan en el proyecto. |
| `--agents <lista>` | IDs separados por comas, `all` o `none`. |
| `--clients <lista>` | Alias de `--agents`. |
| `--yes`, `-y` | Evita las preguntas iniciales; no fuerza conflictos. |
| `--dry-run` | Muestra el plan sin aplicar cambios. |
| `--local` | En `init`, mantiene los archivos nuevos del hub en el checkout local. |
| `--check` | En `sync`, comprueba el proyecto sin aplicar la sincronización. |
| `--force` | Solicita las reparaciones administradas permitidas, con respaldo. |
| `--json` | Produce una respuesta JSON para automatización. |
| `--intent <objetivo>` | En `next`: `product`, `run` o `document`. |
| `--purpose <objetivo>` | En `init`: `agents`, `product`, `run` o `document`. |
| `--markdown` | En `document`, emite el inventario en Markdown. |
| `--integrations` | En `next`: consulta de referencias externas en el proyecto. |
| `--url <url>` | En `mcp add` y `mcp set`: dirección de un servidor MCP HTTP. |
| `--from <archivo>` | En `mcp add` y `mcp set`: archivo JSON con la definición del servidor. |

Los IDs de los clientes y sus dependencias están en la
[lista de compatibilidad](../../../.pbai4devs/COMPATIBILIDADE.md) (en
portugués). La [instalación](installation.md#opciones-y-verificación) explica el
menú y qué se aplica sin terminal interactiva.

`agents --json` informa:

- `kitInstalled`: si el kit está instalado en el proyecto.
- `clients` y `configuredClients`: la selección. Con `none`, `clients` contiene
  `["none"]` y `configuredClients` queda vacío.
- `clientRoots`: las carpetas de los clientes, incluidas las rutas compartidas
  que usa el cliente seleccionado.
- `statePath`, cuando existe el estado local, y `projectConfigPath`, cuando la
  selección viene de `.pbai4devs/project.json`.

`init --purpose agents|product|run|document` es opcional: indica si solo
quieres preparar los agentes, planificar el producto, ejecutar la aplicación o
documentar lo que existe, y cambia únicamente el siguiente paso que muestra la
CLI.

`init --local` está descrito en
[usar el hub solo en el checkout local](installation.md#usar-el-hub-solo-en-el-checkout-local).

## Actualización y vista previa

`update` usa la versión ejecutada; para elegir otra, fíjala en el nombre del
paquete. `sync` usa lo que ya está en `.pbai4devs`: no descarga otra versión.
Ambos concilian recursos y eliminan las referencias obsoletas cuando se
comprueba que pertenecen al kit. Los recursos y las configuraciones propios
permanecen en el proyecto. Los directorios antiguos cuya propiedad no se
comprueba pueden quedar vacíos. Al cambiar la selección, las carpetas
compartidas se mantienen cuando otro cliente las necesita; los archivos
adicionales del equipo deben conservarse.

Antes de aplicar en un proyecto existente, comprueba el plan con la versión que
piensas usar. La [guía de actualización][update] muestra la secuencia completa.

```console
npx @pathbit/agentdevkit update --dry-run --json
```

Usa `init --dry-run --json`, `sync --dry-run --json` o
`agents codex,claude --dry-run --json` para las demás operaciones. Examina
`plan`, `conflicts`, `preserved` y `localIgnore` antes de
aplicar; los conflictos sin solución interrumpen la operación. La salida humana
muestra hasta cinco rutas en conflicto; usa `--json` para la lista completa y
los motivos disponibles en `preserved`. Evita editar los archivos implicados
mientras la operación esté en curso.

## Diagnóstico y sincronización

Usa `doctor` para verificar la instalación y `sync --check` para detectar
divergencias respecto a las fuentes instaladas. Los dos comandos solo consultan
el proyecto. Si hay cambios propuestos, examina `sync --dry-run --json` antes de
ejecutar `sync`. Sin Git, los dos comandos terminan con un aviso: la
comprobación de los archivos visibles en Git queda para después de
inicializarlo.

## Herramientas

Para preparar un elemento del catálogo, usa `plugins list`, `plugins info <id>`
y `plugins install <id>`. `list` e `info` funcionan antes de `init`; `install` y
`check` usan el kit instalado en el proyecto. Consulta orígenes, licencias y
requisitos en la [guía de plugins](plugins.md).

Las acciones de `tools` son `list`, `setup`, `install`, `update`, `check`,
`info`, `run` y `unlock`. Consultar o ejecutar no instala nada en silencio.
`setup` prepara las herramientas compatibles; los demás comandos pueden recibir
un nombre o un grupo. Consulta [herramientas y pruebas](tools-and-testing.md).

En `tools`, usa `--` antes de los argumentos que pertenecen a la herramienta:

```console
npx @pathbit/agentdevkit tools run agent-browser -- --json --help
```

En ese ejemplo, `--json` pertenece a agent-browser. Las opciones del kit van
antes del separador. `--help` y `--version` del kit no requieren un proyecto
instalado.

## JSON y retorno

Lee los campos estructurados; no dependas de la traducción del mensaje.

| Campo | Contenido |
| --- | --- |
| `ok`, `command`, `version`, `language`, `target`, `next` | Presentes en toda respuesta. |
| `plan`, `conflicts`, `backup`, `error` | Según la operación: plan, conflictos, copia y error. |
| `preserved` | Rutas mantenidas por el proyecto y el motivo. |
| `localIgnore` | Estado de las reglas de ignore. `localIgnore.legacyMigration` muestra la migración del bloque antiguo de `.git/info/exclude` y dónde quedó la copia original. |
| `stage`, `maturity` | En `next --intent product`, tras una inspección concluida: etapa sugerida y madurez detectada. No son aprobaciones. Sin kit instalado o con inventario incompleto, `maturity` no se informa. |
| `next[0].references` | En `next --intent run`: archivos, relativos al proyecto de destino, que orientan la ejecución. |
| `integrations` | En `next --integrations`, añadido a la respuesta normal: `id`, `name`, `url`, `paths` relativos a la raíz e `instruction` por método; `plugin` indica el ID para `plugins info`. |

`next --integrations` funciona antes de la instalación. Indica solo rutas
estándar reconocidas y no abre documentos externos, descarga paquetes ni ejecuta
herramientas. Si la planificación, la aplicación o `tools` falla después de un
posible cambio, `next` en esa respuesta orienta a conservar los archivos y
revisar el estado antes de retomar; el aviso no crea una operación pendiente
persistente ni impide otra llamada. Si la propia salida falla, el JSON puede
estar incompleto y no se recupera automáticamente.

| Código | Significado |
| --- | --- |
| `0` | Operación concluida; examina también el tipo de respuesta. |
| `1` | Fallo, conflicto o diagnóstico con pendientes. |
| `2` | Argumentos inválidos; las herramientas pueden propagar otros códigos. |
| `130` | Selección interactiva cancelada (`E_CANCELLED`); no se cambió nada. |

`doctor` verifica el kit, no el producto entero. `next` puede terminar con éxito
mientras orienta una etapa aún pendiente. Después de `init` o `update`, sigue el
comando copiado de la salida para `doctor`, luego `sync --check` y `next`; si
hay divergencias, comprueba `sync --dry-run --json`. El
[flujo de trabajo](workflow.md#1-identificar-la-situación) explica cómo `next`
elige la etapa.

## Inventario de un sistema existente

`document` funciona antes de la instalación. En la carpeta del proyecto,
`npx @pathbit/agentdevkit document` muestra el inventario local: manifiestos,
nombres de scripts, infraestructura, muestras de archivos, pruebas, documentos y
lagunas. `--json` sirve para la automatización y `--markdown` emite un
relevamiento con `status: rascunho`, con los comportamientos pendientes hasta
que se lean las fuentes. `next --intent document` indica `document` y, con el
kit instalado, la skill `documentar-legado`. Consulta la
[guía de documentación](documentation.md#documentar-un-sistema-en-uso).

[Wiki](../README.md) · [Solución de problemas](troubleshooting.md)

[update]: installation.md#actualizar-y-elegir-agentes

[reading-pt]: ../../guides/cli.md
[reading-en]: ../../en/guides/cli.md
[reading-es]: cli.md
