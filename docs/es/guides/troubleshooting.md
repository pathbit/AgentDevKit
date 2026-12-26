---
description: "Diagnóstico, conflictos, respaldos y recuperación de AgentDevKit."
language: es
---

# Solución de problemas

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Empieza por el comando, el error y la carpeta del proyecto. Los ejemplos de
diagnóstico siguientes usan el npm público. En las demás secciones, sustituye
`agentdevkit` por `npx @pathbit/agentdevkit`. Para probar con el checkout local,
consulta la [guía de desarrollo](../../maintainers/development.md) (en
portugués).

## Diagnóstico rápido

```console
npx @pathbit/agentdevkit --version
npx @pathbit/agentdevkit doctor --target "./mi proyecto" --json
npx @pathbit/agentdevkit sync --check --target "./mi proyecto" --json
```

`doctor` verifica la instalación del kit. Para las herramientas, usa
`agentdevkit plugins check <id>` o `agentdevkit tools check <nombre>`; para la
aplicación, usa las pruebas del propio proyecto. Antes de compartir una salida,
elimina los datos privados y las rutas personales.

Si `doctor` indica `client-selection-retired`, sigue la
[migración de clientes][retired-clients] para elegir un destino y revisar el
plan de actualización.

En OpenCode 2, una consulta aislada de `skill.list` justo después de iniciar
puede venir vacía aunque los archivos estén presentes; eso no prueba que falten.
Repítela en el servidor ya inicializado y compara con `.opencode/skills/`. El
modo `--standalone` usa un servidor privado para la ejecución; consulta la
[documentación del cliente][opencode-cli].

Si faltan recursos, comprueba la selección con `agentdevkit agents`. Para
incluir un cliente, simula `agentdevkit agents add cursor --dry-run` con el ID
deseado. Después de revisar, ejecuta el mismo comando sin `--dry-run`. La
selección `none` mantiene los recursos compartidos y `AGENTS.md`. Vuelve a abrir
la sesión del cliente si exige recargar las skills. Las carpetas de clientes
pueden permanecer porque contienen archivos propios o recursos usados por otro
cliente. [Selección de clientes][clients]

| Síntoma o código | Siguiente acción |
| --- | --- |
| `node` o `npx` no encontrado | Sigue los [requisitos previos][runtime]. |
| `E401` o `E403` en el registry | En npm, comprueba el destino; en GitHub, comprueba [token y login][github-install] (en portugués). |
| `E404` al descargar el paquete | Comprueba registry, versión y permiso. |
| `E_ARGS` | Comprueba el comando y las comillas con `agentdevkit --help`. |
| `E_MISSING` | Confirma `--target`; inicializa el proyecto correcto. |
| `E_CLIENTS_RETIRED` | Simula `update --agents <id> --dry-run`. |
| `E_UPGRADE` | Simula `update --dry-run` y comprueba los scripts locales. |
| `E_TARGET`, `E_SYMLINK` | Usa la carpeta real, fuera de los directorios reservados. |
| `E_CONFLICT` o lista `conflicts` | Revisa el plan y los archivos afectados. |
| `E_STATE`, `E_BLOCK`, `E_TEMPLATE` | Restaura el archivo; no inventes hashes. |
| `E_MANAGED_BLOCK` | Revisa los marcadores o el formato; conserva tus instrucciones. |
| `E_CHANGED` | Un archivo cambió durante la operación; genera otro plan. |
| `E_RECOVERY_PENDING` | Consulta con `agentdevkit recovery --json`. |
| `E_RECOVERY_STORE` | Conserva el diario y comprueba la ubicación y los permisos. Si la carpeta del proyecto se movió con una operación pendiente, devuélvela a la ruta anterior y ejecuta `recovery`. |
| `E_RECOVERY_STATE` | Comprueba la generación y el ID de la operación pendiente actual. |
| `plan-inspection-failed` | Revisa el fallo de la planificación. |
| `xattr-present`, `xattr-unverified` (macOS, en `--dry-run --json`) | Comprueba la ruta indicada y lista los atributos con `xattr "<ruta>"`. |
| `E_MIGRATION_REVIEW` | Conserva el estado anterior y revisa la reactivación. |
| `E_PLUGIN` | Comprueba el ID y el origen con `plugins info <id>`. |
| `E_TTY` | Abre una terminal interactiva o indica los IDs en `agents <ids>`. |
| `E_CANCELLED` (salida 130) | Selección cancelada; no se cambió nada. |
| `E_PROJECT_CONFIG` | Cambia clientes e idioma en `.pbai4devs/project.json` y ejecuta `sync`. |
| `E_SOURCE_LOCK` | Revisa orígenes y hashes en `.pbai4devs/source-lock.json`. |
| `E_PATH` | Comprueba la ruta indicada en el error: no es válida o está obstruida. |
| `E_GIT` | No se pudo verificar el índice Git y no se cambió nada; comprueba el repositorio. |
| `E_GIT_ENV` | Quita `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` y `GIT_INDEX_FILE` de la sesión. |
| `E_NESTED_GIT` | Una ruta o el respaldo atraviesa otro repositorio Git; comprueba los submódulos. |
| `E_STAGED` | Hay cambios preparados distintos de los archivos locales; revisa el índice. |
| `E_BACKUP` | No se confirmó que la carpeta de respaldo sea privada: comprueba los permisos, la ACL (macOS) y que Git ignore la carpeta local del kit. |
| `E_PROTECTED_METADATA`, `E_METADATA_UNSUPPORTED` | Consulta `error.path` y `metadataReason`; en macOS, lista con `xattr "<ruta>"`. |
| `E_RECOVERY_UNCERTAIN` | Consulta `agentdevkit recovery --json` antes de repetir. |
| `E_RECOVERY_BUSY` | Otra operación escribió en el diario; espera y consulta `recovery --json`. |
| `E_RECOVERY_LIMIT` | El diario está lleno; conserva el historial y los respaldos y [abre una issue][issues]. |
| `E_MCP_CONFIG` | Revisa el JSON y los campos del manifiesto MCP o del archivo de `--from`. |
| `E_MCP_EXISTS` | El ID ya existe; usa `mcp set <id>` para sustituirlo. |
| `E_MCP_MISSING` | Comprueba el ID con `mcp list`. |
| `E_MCP_STATE` | Revisa `.pbai4devs/mcp/managed.local.json`; el registro local no es válido. |
| `E_CONFIG_PARSE`, `E_LEGACY_PATH` | Corrige la configuración anterior indicada antes de `update`. |
| `E_OPERATION` | Fallo sin código propio; consulta `recovery --json` y `doctor`. |

## Aviso de migración de Copilot en VS Code

Las versiones antiguas de AgentDevKit generaban los comandos como archivos
`.prompt.md` en `.github/prompts/`. El modo Copilot de VS Code ofrece migrar
esos archivos a skills. Actualiza el kit en la raíz del proyecto para recrear
los comandos en `.github/skills/<nombre>/SKILL.md`, en el propio workspace.

```console
npx @pathbit/agentdevkit@latest update --dry-run
npx @pathbit/agentdevkit@latest update
npx @pathbit/agentdevkit@latest sync --check
```

La actualización elimina los prompts anteriores con propiedad verificada y
conserva los propios o editados. Si el diagnóstico lista
`legacy-copilot-prompt-preserved`, revisa las rutas indicadas antes de mover
esos archivos. Vuelve a abrir la sesión de Copilot y prueba `/diagnosticar` u
otro comando instalado. Para mantener los espejos fuera de Git, usa las
[reglas de exclusión de Copilot][copilot-ignore] en el `.gitignore` del
proyecto. Guarda el respaldo de cualquier intento anterior de VS Code.
[Guía de migración de VS Code](https://code.visualstudio.com/docs/agent-customization/migrate-customizations#convert-prompt-files-to-skills)

## Retomar después de una interrupción

Consulta el diario del proyecto y comprueba la generación, el ID, la fase y la
ruta esperada del respaldo. Puede existir un `claim` antes de que el respaldo
esté completo.

```console
agentdevkit recovery --target "./mi proyecto" --json
```

Mientras el diario esté pendiente o no sea válido, el kit bloquea la
instalación, la actualización, la sincronización, el cambio de configuración y
la ejecución de herramientas. `doctor` informa de la limitación del diagnóstico.
`next`, `agents` y `lang` pueden consultar la información legible. Un
`--dry-run` o un `sync --check` inconcluso devuelve el código de salida 1 y
`planStatus: "inconclusive"`.

1. Detén los procesos que escriben en el proyecto. Conserva una copia o un
   checkpoint de los archivos actuales, incluidos el estado y los archivos ya
   preparados en Git.
2. Compara el manifiesto y las copias disponibles con las creaciones, las
   eliminaciones, los archivos y las migraciones observados en el proyecto.
   Decide qué cambios conservar y comprueba los permisos relevantes.
3. Consulta el diario otra vez. Si la operación está pendiente y la revisión
   está concluida, sustituye los marcadores siguientes por la generación y el ID
   informados en esa consulta y registra la decisión.

   ```text
   agentdevkit recovery resolve <generación> <id> --target "./mi proyecto" --json
   ```

4. Ejecuta `doctor` y comprueba un nuevo plan con `--dry-run` antes de aplicar
   cambios. La resolución registra la decisión en el diario y conserva los
   archivos públicos y los respaldos. Un diario no válido exige revisar sus
   evidencias y bloquea esa resolución.

El campo `recovery.backup` indica la carpeta del snapshot de la operación
pendiente: `manifest.json` relaciona rutas y acciones planificadas con las
copias numeradas en `blobs/`. La carpeta puede no existir aún; comprueba el
material disponible antes de comparar. La estructura del diario, sus límites y
lo que cada plataforma confirma están en
[garantías y límites](../../maintainers/limits.md) (en portugués).

## Conflictos y respaldos

Simula antes de sustituir un cambio propio:

```console
agentdevkit update --target "./mi proyecto" --dry-run --json
```

Compara cada entrada de `conflicts` con lo que quieres mantener. Edita el origen
en `.pbai4devs/`, no las referencias generadas, cuando personalices un recurso.
Usa `sync` para actualizar sus derivaciones. `update` vuelve a aplicar los
recursos del paquete invocado y puede entrar en conflicto con esa
personalización.

El campo `preserved` detalla el motivo observado. `claude-metadata-unverified`
pide revisar la referencia y sus metadatos; no prueba la propiedad ni que la
regla esté activa. Puede aparecer al reactivar Claude: las reglas conservadas
al desmarcarlo se reconocen si siguen iguales, pero se informan las editadas o
las que dejó una versión anterior a la 0.0.46. Compruébalo con
`agents add claude --dry-run --json` y compara con las fuentes del hub; una
referencia movida fuera de `.claude/rules/` se vuelve a crear.
`existing-reference-satisfied` indica una referencia idéntica que el kit sigue
sin adoptar. Para reglas anteriores en `.claude/rules/`, compara el contenido y
el alcance de activación con el origen indicado y mira si el archivo tiene
contenido preparado en el índice antes de decidir.
[Alcance de reglas Claude](resources.md#sincronizar-y-comprobar)

```console
git ls-files --stage -- ".claude/rules/ruta/RULE.md"
git --no-optional-locks diff --cached -- ".claude/rules/ruta/RULE.md"
git --no-optional-locks diff -- ".claude/rules/ruta/RULE.md"
```

Sustituye la ruta por la del conflicto informado; las consultas no cambian el
índice. No quites ni edites la referencia basándote solo en el hash: decide con
los responsables del proyecto y repite `update --dry-run --json`.

`--force` no sustituye archivos propios ni bloques modificados. Resuelve el
conflicto conservando el contenido que quieres mantener y comprueba de nuevo el
plan. El instalador también puede crear una copia de los archivos preexistentes
con sus rutas originales. Cuando está presente en la respuesta de éxito, el
campo `backup` informa de la ubicación de esa copia relativa al proyecto. Por
ejemplo,

```text
.pbai4devs/.local/agentdevkit/backups/<identificador>/
```

La estructura interna repite las rutas originales. Para recuperar:

1. Detén las ediciones y haz una copia del proyecto o un checkpoint en Git.
2. Compara los archivos del respaldo con los actuales en el editor.
3. Restaura solo los archivos deseados, conservando las ediciones posteriores;
   comprueba también los permisos y las ACL aplicables.
4. Ejecuta `doctor` y revisa el nuevo plan antes de aplicar cualquier
   corrección.

No existe un comando `undo`. Copiar el respaldo entero no quita los archivos que
la operación creó; un rollback completo exige comprobar el plan y el diff de
Git. Tras un fallo, compara antes de restaurar: las rutas informadas pueden
traer una copia parcial. Los respaldos son locales, pueden contener datos
privados y pueden aparecer en Git; comprueba los ignores antes de usar
`git add`. No sustituyen al control de versiones.

No dejes que otro proceso escriba en la carpeta de respaldo durante `init`,
`update` o `sync`: hay un
[fallo conocido, aún sin corrección completa](../../maintainers/limits.md#falha-pendente-escritor-concorrente-na-pasta-de-backup)
(en portugués).

Lo que cada sistema conserva de ACL y atributos extendidos, y cuándo se bloquea
un cambio, está en
[garantías y límites](../../maintainers/limits.md#acls-e-atributos-estendidos)
(en portugués).

Si la planificación, la aplicación o una herramienta falla después de un posible
cambio, interrumpe las demás operaciones y conserva los archivos y los respaldos
hasta revisar el estado. Consulta `recovery` para saber si una operación reservó
el diario. La operación pendiente persiste entre llamadas de la CLI. Los fallos
de planificación o de herramientas también pueden exigir revisión cuando no hubo
reserva.

Un fallo puede dejar un archivo temporal en el área temporal de la operación o
una carpeta en el directorio temporal del sistema, con copias de archivos del
proyecto. Comprueba la ruta informada y su contenido antes de eliminarla. Evita
editar las mismas rutas durante la instalación o la sincronización y revisa el
resultado antes de retomar el trabajo.

## Estado o referencias inconsistentes

Si la instalación todavía usa `.pbai4devs/estado`, ejecuta `agentdevkit update`
para migrar los datos y actualizar los scripts a la vez. Si `estado` y `state`
coexisten, compara y conserva las dos carpetas antes de resolver el conflicto;
el kit no elige ni sobrescribe ninguna de ellas automáticamente. Si la
configuración apunta a rutas dentro de la carpeta antigua, cambia esas rutas a
`.pbai4devs/state` antes de volver a intentarlo. El kit no reescribe las
decisiones del proyecto.

`missing`, `modified` y `outdated` en `issues` indican un archivo ausente, un
contenido modificado o una derivación pendiente. Usa `sync --check` para
inspeccionar; si los cambios del origen son intencionados, ejecuta `sync` y
comprueba de nuevo.

`removed-file-unverified` en `doctor` o `sync --check` indica un registro de
eliminación en `derived.json` sin entrada en el estado instalado; puede ser
historial legítimo. Conserva el estado y el archivo indicado y revisa el origen
antes de actualizar; no ajustes hashes para ocultar el aviso.
`E_MIGRATION_REVIEW` interrumpe la planificación cuando un registro de
eliminación coincide con el estado instalado, el destino falta y se recrearía en
la migración: conserva el estado y el destino, si existe, y revisa ambos; no
borres el registro para esquivar el error.

Si `.pbai4devs/state/agentdevkit.json` no es válido, recupera un respaldo local
coherente con los archivos correspondientes. El estado personal no se versiona.
No inventes hashes ni borres el estado para ocultar conflictos; pide al agente
que compare las fuentes y planifique la reparación con `init`/`sync`.

Las entradas humanas reciben un bloque delimitado del kit. Edita fuera de los
marcadores `BEGIN AGENTDEVKIT` y `END AGENTDEVKIT` y no cambies hashes del
estado; un bloque modificado necesita revisión, incluso con `--force`. Los
enlaces humanos preexistentes se mantienen sin atravesarlos, y `preserved` en el
JSON lista las rutas mantenidas bajo control del proyecto. No conviertas el hub
ni rutas ya administradas en enlaces. En el script `sincronizar-agentes`,
`--force` repara conflictos administrados con respaldo; la CLI bloquea
conflictos de propiedad incluso con `--force`. Para mantener la instalación y su
selección de clientes, prefiere la CLI.

## Fallos de descarga, plataforma o herramienta

Comprueba el destino predeterminado y un posible mapeo del ámbito:

```console
npm config get registry
npm config get @pathbit:registry
```

Un valor de `@pathbit:registry` prevalece sobre `npx --registry=...`. Si ese
mapeo se creó solo para una instalación antigua, elimina **solo esa clave** del
archivo que la definió. En el archivo del usuario:

```console
npm config delete @pathbit:registry --location=user
```

Si la clave está en el `.npmrc` del proyecto o en variables de entorno, revísala
en ese lugar; el comando anterior no cambia esas configuraciones. Conserva los
mapeos que exigen otras dependencias y nunca borres el `.npmrc` entero. Sin
mapeo del ámbito, elige el registry en cada ejecución, por ejemplo
`npx --registry=https://registry.npmjs.org @pathbit/agentdevkit init`.

El npm público no exige iniciar sesión para descargar el kit. En GitHub
Packages, usa un token clásico con `read:packages` y el
[login específico][github-install] (en portugués). Publicar versiones exige
permisos adicionales; el login en GitHub CLI (`gh`) no configura automáticamente
la autenticación de npm.

Comprueba el acceso a GitHub, al registro npm y a `nodejs.org`, según la etapa.
Mantén la verificación de certificados y hashes, resuelve proxy, red o
dependencias del SO y repite; no cambies por un binario de otra arquitectura. La
regla de Node.js está en los [requisitos previos](prerequisites.md).
`tools setup` reutiliza las instalaciones sanas; “no aplicable” en una selección
general no significa “instalado”, y la preparación no descarga navegadores, no
concede permisos de escritorio ni inicia aplicaciones. Consulta
[herramientas][tools].

Un lock indica una instalación en curso o interrumpida. Espera a que termine la
operación activa. Si el proceso terminó, prueba
`agentdevkit tools unlock <nombre>`; solo se elimina un lock local cuyo PID esté
muerto de forma comprobada. No borres locks activos o indeterminados para forzar
dos instalaciones al mismo tiempo.

## Proceso externo en ejecución

AgentDevKit no programa sesiones, no abre la calculadora ni inicia bucles por
cuenta propia. Una ejecución explícita de una herramienta puede abrir la
aplicación solicitada. Si algo sigue ejecutándose, identifica la sesión, la
tarea del editor, la extensión o el proceso que lo inició y detenlo desde la
interfaz responsable. Borrar solo los logs no interrumpe un proceso que sigue
escribiendo.

## Archivos del kit que aparecen en Git

Las carpetas de clientes y las salidas como `.opencode/opencode-loop`,
`.playwright*`, cachés e informes no deben versionarse. Verifica con
`git status` y `git check-ignore -v <ruta>`. Si un archivo ya estaba rastreado,
añadir un ignore no lo retira automáticamente de Git; revisa la eliminación del
índice sin borrar datos.

El `.gitignore` del hub no controla carpetas hermanas: comprueba la visibilidad
con `git check-ignore -v` y ajusta las reglas del proyecto.
`shared-ignore-legacy` indica una marca antigua en `info/exclude`; si
`update --dry-run --json` planifica la migración, ejecuta `update`, y el
resultado informa de dónde quedó la copia original. Si el bloque es compartido o
incierto, comprueba las reglas en cada worktree antes de ajustar.
`artifact-coverage-unverified` y `artifact-unprotected` son avisos: indican
cobertura no comprobada o artefactos visibles y no bloquean el check por sí
solos. El diagnóstico de excepciones sigue la worktree consultada; una worktree
registrada dentro de otra se comprueba al ejecutar el comando en ella.

Para investigar sin cambiar las reglas, consulta las rutas y, en cada worktree,
un archivo elegido para verificar:

```bash
git -C "<proyecto>" rev-parse --git-path info/exclude
git -C "<proyecto>" worktree list --porcelain
git -C "<worktree>" check-ignore -v --no-index -- "<ruta>"
```

Una regla que empieza por `!` es una excepción. Sin coincidencia, `check-ignore`
devuelve 1; los errores operativos deben investigarse por separado. La opción
`--no-index` consulta las reglas incluso para archivos rastreados y no informa
de si el archivo está en el índice. Revisa el contenido y los efectos antes de
decidir cualquier cambio manual.

Con `E_GIT_ENV`, hay una variable de entorno que redirige el repositorio o el
índice Git. Revisa `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` y
`GIT_INDEX_FILE` en la sesión y ejecuta de nuevo sin las redirecciones. Si sync
no logra consultar un Git ancestro, comprueba la raíz que Git descubre con
`git -C "<proyecto>" rev-parse --show-toplevel`: un montaje en otro sistema de
archivos puede interrumpir ese descubrimiento. Confirma qué repositorio e índice
pertenecen al proyecto antes de cambiar el entorno Git.

`E_NESTED_GIT` indica que una ruta que se va a cambiar o el área de respaldo
atraviesa otro repositorio Git; un submódulo aún no inicializado también puede
bloquear la operación por el índice externo. Comprueba el proyecto, el submódulo
y sus índices antes de elegir otro destino; un submódulo independiente fuera de
las rutas afectadas no necesita quitarse. En Windows, `E_STAGED` puede aparecer
para archivos aparentemente independientes: revisa el índice antes de intentarlo
de nuevo. Los límites de estas verificaciones están en
[garantías y límites](../../maintainers/limits.md#fronteiras-git) (en
portugués).

Para pedir ayuda, incluye SO/arquitectura, versiones de Node/npm/AgentDevKit, el
comando ejecutado, el código de salida y el fragmento relevante del JSON, sin
secretos. Usa las [issues del proyecto][issues] o vuelve al
[índice](../README.md).

[clients]: installation.md#actualizar-y-elegir-agentes
[retired-clients]: ../../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[runtime]: installation.md#requisitos-previos
[tools]: ../../../.pbai4devs/scripts/preparar-ferramentas/README.md
[issues]: https://github.com/pathbit/AgentDevKit/issues
[github-install]: ../../maintainers/packages.md#instalar-pelo-github-packages
[opencode-cli]: https://opencode.ai/docs/cli/

[reading-pt]: ../../guides/troubleshooting.md
[reading-en]: ../../en/guides/troubleshooting.md
[reading-es]: troubleshooting.md
[copilot-ignore]: ../../../.pbai4devs/COMPATIBILIDADE.md#copilot-e-git
