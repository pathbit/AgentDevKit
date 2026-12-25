---
description: "Comandos, opciones y respuestas de AgentDevKit."
language: es
---

# Referencia de CLI

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Ejecute el paquete del npm público por `npx`, sin iniciar sesión:

```console
npx @pathbit/agentdevkit --help
```

En las tablas, `agentdevkit` representa `npx @pathbit/agentdevkit`. Ejecuta los
ejemplos en la carpeta del proyecto o indica `--target <carpeta>`.

## Comandos

| Comando | Resultado |
| --- | --- |
| `init [pasta]` | Instala el kit en el proyecto o reaplica la instalación. |
| `update` | Actualiza la fuente usando la versión del paquete ejecutado. |
| `sync` | Actualiza catálogos y apuntamientos a partir de la fuente local. |
| `sync --check` | Confiere sincronización sin cambiar el proyecto. |
| `doctor` | Diagnostica el kit e indica divergencias. |
| `recovery` | Consulta el diario y la copia de la operación pendiente. |
| `recovery resolve <geração> <id>` | Encerra la espera revisada. |
| `next` | Muestra la siguiente etapa, sin iniciarla. |
| `next --intent run` | Orienta la preparación de un proyecto existente. |
| `next --integrations` | Indica dónde consultar artefactos de otros métodos. |
| `document` | Inventaría un sistema existente a partir de archivos locales. |
| `lang [idioma]` | Consulta o cambia el idioma: pt, en o es. |
| `agents` | Muestra los clientes disponibles y la selección guardada. |
| `agents --select` | Abre el menú de la selección en un terminal interactivo. |
| `agents codex,claude` | Reemplaza la selección y sincroniza los apuntes. |
| `agents add <ids>`, `agents remove <ids>` | Altearon los IDs indicados. |
| `agents all` | Selecciona todos los clientes compatibles. |
| `agents none` | Mantiene el hub sin cliente específico. |
| `plugins list`, `plugins info <id>` | Consulta complementos y sus orígenes. |
| `plugins install <id>`, `plugins check <id>` | Prepara o verifica plugins. |
| `tools <ação>` | Consulta, instala, actualiza o ejecuta herramientas. |
| `mcp list` | Lista los servidores MCP declarados en el proyecto. |
| `mcp add <id>` | Declara un servidor con `--url`, `--from` o `-- <comando> [args]`. |
| `mcp set <id>` | Crea o sustituye la declaración, con las mismas opciones. |
| `mcp remove <id>` | Retira la declaración del servidor. |
| `--help`/`-h`, `--version`/`-v` | Ayuda o versión del paquete. |

Sin mando, a CLI ejecuta `init`, que puede crear archivos. `language` es alias
de `lang`; `clients`, de `agents`. El idioma no traduce documentos existentes.

Si el diario indica una operación pendiente, consulte [procedimiento de
recuperación](troubleshooting.md#retomar-despu%C3%A9s-de-una-interrupci%C3%B3n)
antes de ejecutar
`recovery resolve`.

`mcp` guarda las declaraciones en `.pbai4devs/mcp/servers.json`. Ejecuta `sync`
para aplicarlas a los clientes y `sync --check` para comprobar. Consulta [MCP en
el proyecto](../../../.pbai4devs/mcp/README.md) (en portugués).

## Opciones

| Opción | Uso |
| --- | --- |
| `--target <pasta>` | Proyecto objetivo; no combine con la carpeta de `init`. |
| `--lang <idioma>` | Idioma de esta ejecución. |
| `--agents <lista>` | IDs separados por coma, `all` o `none`. |
| `--clients <lista>` | Alias de `--agents`. |
| `--yes`, `-y` | Evita preguntas iniciales; no fuerza conflictos. |
| `--dry-run` | Exhibe el plan sin aplicar cambios. |
| `--local` | Em `init`, mantiene los nuevos archivos de hub en el checkout local. |
| `--check` | Em `sync`, confiere el proyecto sin aplicar la sincronización. |
| `--force` | Solicita reparaciones administrativas permitidas, con copia de seguridad. |
| `--json` | Produce una respuesta JSON para automatización. |
| `--intent <objetivo>` | En `next`: `product`, `run` o `document`. |
| `--purpose` | Objetivo que orienta el siguiente paso en `init`. |
| `--markdown` | Em `document`, emite el inventario en Markdown. |
| `--integrations` | Em `next`: consulta de referencias externas en el proyecto. |
| `--url <url>` | En `mcp add` y `mcp set`: dirección de un servidor MCP HTTP. |
| `--from <archivo>` | En `mcp add` y `mcp set`: archivo JSON con la definición del servidor. |

Los IDs de los clientes y sus dependencias están en la
[lista de compatibilidad](../../../.pbai4devs/COMPATIBILIDADE.md) (en
portugués). La [instalación](installation.md#opciones-y-verificación) explica el
menú y qué vale sin terminal interactiva.

`agents --json` informa:

- `kitInstalled`: si el kit está instalado en el proyecto.
- `clients` y `configuredClients`: la selección. Con `none`, `clients` contiene
  `["none"]` y `configuredClients` queda vacío.
- `clientRoots`: las carpetas de los clientes, incluidas las rutas compartidas
  que usa el cliente seleccionado.
- `statePath`, cuando existe el estado local, y `projectConfigPath`, cuando la
  selección viene de `.pbai4devs/project.json`.

Use `init --purpose agents|product|run|document` Para indicar si quiere preparar
a los agentes, planificar producto, girar la aplicación o documentar lo que
existe. El objetivo orienta la siguiente acción de la CLI.

`init --local` está descrito en
[usar hub solo en el checkout local](installation.md#usar-hub-solo-en-el-checkout-local).

## Actualización y previa

`update` usa la versión ejecutada; para elegir otra, la fije en el nombre del
paquete. `sync` usa lo que ya está en `.pbai4devs`: no baja otra versión. Ambos
conciliam recursos y eliminan apuntamientos obsoletos cuando la propiedad del
kit está comprobada. Recursos y configuraciones propios permanecen en el
proyecto. De los antiguos datos sin comprobación de propiedad pueden permanecer
vacíos. Al cambiar la selección, las carpetas compartidas continúan cuando otro
cliente necesita de ellas; los archivos adicionales del equipo deben ser
preservados.

Antes de aplicar en proyecto existente, consulte el plan con la versión que
pretende usar. O [guía de actualización][update] muestra la secuencia completa.

```console
npx @pathbit/agentdevkit update --dry-run --json
```

Use `init --dry-run --json`, `sync --dry-run --json` o `agents codex,claude
--dry-run --json` Para otras operaciones. Examine `plan`, `conflicts`,
`preserved`, `untrackedPaths` e `localIgnore` antes de aplicar. Conflictos sin
solución interrumpen la operación; no presuma que una colisión de nombres hace
que un archivo propiedad del kit. Al actualizar una instalación antigua con
reglas Claude, la CLI puede preservar las reglas y rechazar la operación por
alcance o metadados no verificados, incluso con `--force`. Revise los archivos
indicados y sus fuentes y dependencias; no apague las reglas para eludir la
negativa. Un hash registrado no comprueba los metadatos actuales ni la
activación efectiva en el cliente. La salida humana muestra hasta cinco caminos
en conflicto; use `--json` para la lista completa y los motivos disponibles en
`preserved`. En la migración de 0.0.21, el kit actualiza referencias Claude
globales con origen comprobado. La referencia Git antigua sólo se retira cuando
el contenido exacto es comprobado y el camino está fuera del índice. Una
referencia Markdown existente, integralmente idéntica a la generada y sin
registro anterior, es preservada y puede satisfacer el descubrimiento sin ser
adoptada.
Los registros históricos de eliminación siguen la política anterior y requieren
revisión. Las verificaciones no son atómicas con otros cambios en el sistema de
archivos: evite editar los archivos involucrados mientras la operación esté en
marcha.

## Diagnóstico y sincronización

Use `doctor` para verificar la instalación y `sync --check` Para detectar
divergencias con respecto a las fuentes instaladas. Los dos comandos solo
consultan el proyecto. Si hay cambios propuestos, examine `sync --dry-run
--json` antes de ejecutar `sync`. Sin Git, a CLI puede indicar la pendencia de
Git en `sync --check`.

## Herramientas

Para preparar un elemento del catálogo, usa `plugins list`, `plugins info <id>`
y `plugins install <id>`. `list` e `info` funcionan antes de `init`; `install` y
`check` usan el kit instalado en el proyecto. Consulta orígenes, licencias y
requisitos en la [guía de plugins](plugins.md).

Las acciones son `list`, `setup`, `install`, `update`, `check`, `info`, `run` e
`unlock`. Consultar o ejecutar no instala silenciosamente. `setup` prepara las
herramientas compatibles; otras órdenes pueden recibir un nombre o grupo.
Consulte [herramientas y pruebas](tools-and-testing.md).

Em `tools`, use `--` antes de los argumentos que pertenecen a la herramienta:

```console
npx @pathbit/agentdevkit tools run agent-browser -- --json --help
```

Nesse exemplo, `--json` pertenece al agent-browser. Opciones del kit se quedan
antes del separador. `--help` e `--version` El kit no requiere un proyecto
instalado.

## JSON y retorno

Lee los campos estructurados; no dependas de la traducción del mensaje.

| Campo | Contenido |
| --- | --- |
| `ok`, `command`, `version`, `language`, `target`, `next` | Presentes en toda respuesta. |
| `plan`, `conflicts`, `backup`, `error` | Según la operación: plan, conflictos, copia y error. |
| `preserved` | Rutas mantenidas por el proyecto y el motivo. |
| `untrackedPaths`, `localIgnore` | Estado de las reglas de ignore. `localIgnore.legacyMigration` muestra la migración del bloque antiguo de `.git/info/exclude` y dónde quedó la copia original. |
| `stage`, `maturity` | En `next --intent product`, tras una inspección completa: etapa sugerida y madurez detectada. No son aprobaciones. Sin kit instalado o con inventario incompleto, `maturity` no se informa. |
| `next[0].references` | En `next --intent run`: archivos, relativos al proyecto objetivo, que orientan la ejecución. |
| `integrations` | En `next --integrations`, añadido a la respuesta normal: `id`, `name`, `url`, `paths` relativos a la raíz e `instruction` por método; `plugin` indica el ID para `plugins info`. |

`next --integrations` funciona antes de la instalación. Indica solo rutas
estándar reconocidas y no abre documentos externos, descarga paquetes ni ejecuta
herramientas. Si la planificación, la aplicación o `tools` falla después de un
posible cambio, `next` en esa respuesta orienta a conservar archivos y revisar
el estado antes de retomar; el aviso no crea una pendencia persistente ni impide
otra llamada. Si la propia salida falla, el JSON puede estar incompleto y no se
recupera automáticamente.

| Código | Significado |
| --- | --- |
| `0` | Operación terminada; examine también el tipo de respuesta. |
| `1` | Fallo, conflicto o diagnóstico con pendencias. |
| `2` | Argumentos no válidos; herramientas pueden propagar otros códigos. |
| `130` | Selección interactiva cancelada (`E_CANCELLED`); no se cambió nada. |

`doctor` verifica el kit, no el producto entero. `next` puede terminar con éxito
mientras orienta una etapa aún pendiente. Después de `init` o `update`, sigue el
comando copiado de la salida hacia `doctor`, luego `sync --check` y `next`; con
divergencias, revisa `sync --dry-run --json`. El
[flujo de trabajo](workflow.md#1-identificar-la-situación) explica cómo `next`
elige la etapa.

## Inventario de un sistema existente

`document` funciona antes de la instalación. En la carpeta del proyecto,
`npx @pathbit/agentdevkit document` muestra el inventario local: manifiestos,
nombres de scripts, infraestructura, muestras de archivos, pruebas, documentos y
lagunas. `--json` sirve a la automatización y `--markdown` emite un
levantamiento con `status: rascunho`, con los comportamientos pendientes hasta
leer las fuentes. `next --intent document` indica `document` y, con el kit
instalado, la skill `documentar-legado`. Consulta la
[guía de documentación](documentation.md#documentar-un-sistema-en-uso).

[Wiki](../README.md) · [Solución de problemas](troubleshooting.md)

[update]: installation.md#actualizar-y-elegir-agentes

[reading-pt]: ../../guides/cli.md
[reading-en]: ../../en/guides/cli.md
[reading-es]: cli.md
