---
description: "Diagnóstico, conflictos, copias de seguridad y recuperación de AgentDevKit."
language: es
---

# Solución de problemas

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Comience por la orden, el error y la carpeta del proyecto. Los ejemplos de
diagnóstico abajo usan el npm público. En las demás secciones, reemplace.
`agentdevkit` por `npx @pathbit/agentdevkit`. Para probar con el checkout local,
consulta la [guía de desarrollo](../../maintainers/development.md) (en
portugués).

## Diagnóstico rápido

```console
npx @pathbit/agentdevkit --version
npx @pathbit/agentdevkit doctor --target "./meu projeto" --json
npx @pathbit/agentdevkit sync --check --target "./meu projeto" --json
```

`doctor` comprueba la instalación del kit. Para las herramientas, use
`agentdevkit plugins check <id>` o `agentdevkit tools check <nome>`; para la
aplicación, use las pruebas del propio proyecto. Antes de compartir una salida,
elimine datos privados y caminos personales.

Si `doctor` Indicar `client-selection-retired`, siga a [migración de
clientes][retired-clients] Para elegir un destino y revisar el plan de
actualización.

En OpenCode 2, una consulta aislada de `skill.list` justo después de iniciar
puede venir vacía aunque los archivos estén presentes; eso no prueba que falten.
Repítela en el servidor ya inicializado y compara con `.opencode/skills/`. El
modo `--standalone` usa un servidor privado para la ejecución; consulta la
[documentación del cliente][opencode-cli].

Si faltan recursos, consulte la selección con `agentdevkit agents`. Para incluir
un cliente, simule `agentdevkit agents add cursor --dry-run` con el ID deseado.
Después de revisar, ejecute la misma orden sin `--dry-run`La selección `none`
mantiene los recursos compartidos y `AGENTS.md`. Reabra la sesión del cliente si
requiere recargar las skills. Carpetas de clientes pueden permanecer por
contener archivos propios o recursos usados por otro cliente. [Selección de
clientes][clients]

| Sintoma o código | Siguiente acción |
| --- | --- |
| `node` o `npx` no encontrado | Siga [sin Node/npm][runtime]. |
| `E401` o `E403` el registry | En npm, vea el destino; en GitHub, consulte [token e login][github-install] (en portugués). |
| `E404` al descargar el paquete | Echa un vistazo a registry, versión y permiso. |
| `E_ARGS` | Ver mando y comillas con `agentdevkit --help`. |
| `E_MISSING` | Confirme `--target`; inicialice el proyecto correcto. |
| `E_CLIENTS_RETIRED` | Simule `update --agents <id> --dry-run`. |
| `E_UPGRADE` | Simule `update --dry-run` y vea los scripts locales. |
| `E_TARGET`, `E_SYMLINK` | Use la carpeta real fuera de los directorios reservados. |
| `E_CONFLICT` o lista `conflicts` | Revise el plan y los archivos afectados. |
| `E_STATE`, `E_BLOCK`, `E_TEMPLATE` | Restaure el archivo; no invente hashes. |
| `E_MANAGED_BLOCK` | Revise marcadores o formato; preserve sus instrucciones. |
| `E_CHANGED` | Un archivo ha cambiado durante la operación; gestiona otro plan. |
| `E_RECOVERY_PENDING` | Consulte con `agentdevkit recovery --json`. |
| `E_RECOVERY_STORE` | Preserve el diario y vea el lugar y los permisos. |
| `E_RECOVERY_STATE` | Revise la generación y el ID de la espera actual. |
| `plan-inspection-failed` | Revise el fallo de la planificación. |
| `xattr-present`, `xattr-unverified` (macOS, en `--dry-run --json`) | Revisa la ruta indicada y lista los atributos con `xattr "<ruta>"`. |
| `E_MIGRATION_REVIEW` | Preserve el estado legado y revise la reactivación. |
| `E_PLUGIN` | Revise el ID y el origen con `plugins info <id>`. |
| `E_TTY` | Abre una terminal interactiva o indica los IDs en `agents <ids>`. |
| `E_CANCELLED` (salida 130) | Selección cancelada; no se cambió nada. |
| `E_PROJECT_CONFIG` | Cambia clientes e idioma en `.pbai4devs/project.json` y ejecuta `sync`. |
| `E_SOURCE_LOCK` | Revisa orígenes y hashes en `.pbai4devs/source-lock.json`. |
| `E_PATH` | Revisa la ruta indicada en el error: no es válida o está obstruida. |
| `E_GIT` | No se pudo verificar el índice Git y no se cambió nada; revisa el repositorio. |
| `E_GIT_ENV` | Quita `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` y `GIT_INDEX_FILE` de la sesión. |
| `E_NESTED_GIT` | Una ruta o la copia de seguridad atraviesa otro repositorio Git; revisa los submódulos. |
| `E_STAGED` | Hay cambios preparados distintos de los archivos locales; revisa el índice. |
| `E_BACKUP` | No se confirmó que la carpeta de copias sea privada: revisa permisos, ACL (macOS) y que Git ignore la carpeta local del kit. |
| `E_PROTECTED_METADATA`, `E_METADATA_UNSUPPORTED` | Consulta `error.path` y `metadataReason`; en macOS, lista con `xattr "<ruta>"`. |
| `E_RECOVERY_UNCERTAIN` | Consulta `agentdevkit recovery --json` antes de repetir. |
| `E_RECOVERY_BUSY` | Otra operación escribió en el diario; espera y consulta `recovery --json`. |
| `E_RECOVERY_LIMIT` | El diario está lleno; conserva historial y copias y [abre una issue][issues]. |
| `E_MCP_CONFIG` | Revisa el JSON y los campos del manifiesto MCP o del archivo de `--from`. |
| `E_MCP_EXISTS` | El ID ya existe; usa `mcp set <id>` para sustituirlo. |
| `E_MCP_MISSING` | Comprueba el ID con `mcp list`. |
| `E_MCP_STATE` | Revisa `.pbai4devs/mcp/managed.local.json`; el registro local no es válido. |
| `E_CONFIG_PARSE`, `E_LEGACY_PATH` | Corrige la configuración heredada indicada antes de `update`. |
| `E_OPERATION` | Fallo sin código propio; consulta `recovery --json` y `doctor`. |

## Aviso de migración de Copilot en VS Code

Las versiones anteriores de AgentDevKit generaban comandos como archivos
`.prompt.md` en `.github/prompts/`. El modo Copilot de VS Code ofrece migrar
esos archivos a skills. Actualiza el kit desde la raíz del proyecto para
regenerar los comandos como `.github/skills/<nombre>/SKILL.md` en el espacio
de trabajo.

```console
npx @pathbit/agentdevkit@latest update --dry-run
npx @pathbit/agentdevkit@latest update
npx @pathbit/agentdevkit@latest sync --check
```

La actualización quita los prompts heredados con propiedad verificada y conserva
los propios o editados. Si el diagnóstico lista
`legacy-copilot-prompt-preserved`, revisa las rutas indicadas antes de mover
esos archivos. Reabre la sesión de Copilot y prueba `/diagnosticar` u otro
comando instalado. Para mantener los espejos fuera de Git, usa las
[reglas de exclusión de Copilot][copilot-ignore] en el `.gitignore` del
proyecto. Guarda la copia de cualquier intento anterior de VS Code.
[Guía de migración de VS Code](https://code.visualstudio.com/docs/agent-customization/migrate-customizations#convert-prompt-files-to-skills)

## Retomar después de una interrupción

Consulte el diario del proyecto y vea la generación, el ID, la fase y el camino
esperado de la copia de seguridad. `claim` Puede existir antes de que la copia
de seguridad esté completa.

```console
agentdevkit recovery --target "./meu projeto" --json
```

Mientras el diario está pendiente o no válido, el kit bloquea la instalación,
actualización, sincronización, cambio de configuración y ejecución de
herramientas. `doctor` informa la limitación del diagnóstico. `next`, `agents` e
`lang` Pueden consultar la información legible. Uno `--dry-run` o `sync --check`
inconclusivo retorna código de salida 1 y `planStatus: "inconclusive"`.

1. Pare los procesos que escriben en el proyecto. Conserve una copia o
   checkpoint de los archivos actuales, incluso estado y archivos ya preparados
   en Git.
2. Compara el manifiesto y las copias disponibles con las creaciones,
   remociones, archivos y migraciones observados en el proyecto. Decida qué
   cambios conservar y compruebe los permisos relevantes.
3. Consulte el diario otra vez. Si la operación está pendiente y la revisión
   está terminada, reemplace los marcadores por la generación y el ID informados
   en esa consulta y registre la decisión.

   ```text
   agentdevkit recovery resolve <geração> <id> --target "./meu projeto" --json
   ```

4. Ejecute `doctor` y ve un nuevo plan con `--dry-run` Antes de aplicar cambios.
   La resolución registra la decisión en el diario y preserva archivos públicos
   y copias de seguridad. Un diario no válido requiere revisión de sus
   evidencias y bloquea esta resolución.

El campo `recovery.backup` indica la carpeta del snapshot de la operación
pendiente: `manifest.json` relaciona rutas y acciones planificadas con las
copias numeradas en `blobs/`. La carpeta puede no existir aún; revisa el
material disponible antes de comparar. El diseño del diario, sus límites y lo
que cada plataforma confirma están en
[garantías y límites](../../maintainers/limits.md) (en portugués).

## Conflictos y copias de seguridad

Simule antes de reemplazar una enmienda propia:

```console
agentdevkit update --target "./meu projeto" --dry-run --json
```

Compara cada `conflicts` con lo que desea mantener. Edite el origen en
`.pbai4devs/`, no los apuntes generados, cuando esté personalizando un recurso.
Use `sync` para actualizar sus derivaciones. `update` reaplica los recursos del
paquete invocado y puede resolver con esta personalización.

El campo `preserved` detalla el motivo observado. `claude-metadata-unverified`
pide revisar la referencia y sus metadatos; no prueba la propiedad ni que la
regla esté activa. Puede aparecer al reactivar Claude, porque algunas reglas se
conservan cuando se desmarca el cliente: compruébalo con
`agents add claude --dry-run --json` y compara con las fuentes del hub.
`existing-reference-satisfied` indica una referencia idéntica que el kit sigue
sin adoptar. Para reglas heredadas en `.claude/rules/`, compara el contenido y
el alcance de activación con el origen indicado y mira si el archivo tiene
contenido preparado en el índice antes de decidir.
[Alcance de reglas Claude](resources.md#sincronizar-y-conferir)

```console
git ls-files --stage -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff --cached -- ".claude/rules/caminho/RULE.md"
git --no-optional-locks diff -- ".claude/rules/caminho/RULE.md"
```

Sustituye la ruta por el conflicto informado; las consultas no cambian el
índice. No quites ni edites la referencia basándote solo en el hash: decide con
los responsables del proyecto y repite `update --dry-run --json`.

`--force` no sustituye archivos propios ni bloques modificados. Resolva el
conflicto preservando el contenido que desea mantener y revise el plan. El
instalador también puede crear una copia de los archivos preexistentes con sus
caminos originales. Cuando presente en la respuesta de éxito, el campo `backup`
informa la ubicación de esta copia relativa al proyecto. Por ejemplo,

```text
.pbai4devs/.local/agentdevkit/backups/<identificador>/
```

El diseño interno repite los caminos originales. Para recuperar:

1. Pare las ediciones y haga una copia del proyecto o un checkpoint en Git.
2. Compara los archivos de copia de seguridad con los actuales en el editor.
3. Solo restaure los archivos deseados, preservando ediciones posteriores;
   comprueba también los permisos y ACLs aplicables.
4. Ejecute `doctor` y revise el nuevo plan antes de aplicar cualquier
   corrección.

No existe un comando `undo`. Copiar la copia de seguridad entera no quita los
archivos que la operación creó; una reversión completa exige revisar el plan y
el diff de Git. Tras un fallo, compara antes de restaurar: las rutas informadas
pueden traer una copia parcial. Las copias son locales, pueden contener datos
privados y pueden aparecer en Git; revisa los ignores antes de usar `git add`.
No sustituyen el control de versiones.

No dejes que otro proceso escriba en la carpeta de copias durante `init`,
`update` o `sync`: hay un
[fallo conocido, aún sin corrección completa](../../maintainers/limits.md#falha-pendente-escritor-concorrente-na-pasta-de-backup)
(en portugués).

Lo que cada sistema conserva de ACLs y atributos extendidos, y cuándo se bloquea
un cambio, está en
[garantías y límites](../../maintainers/limits.md#acls-e-atributos-estendidos)
(en portugués).

Si planificación, aplicación o herramienta falla después de un posible cambio,
interrumpa otras operaciones y preserve archivos y copias de seguridad hasta que
revise el estado. Consulte `recovery` Para saber si una operación reservó el
diario. La espera persiste entre llamadas de la CLI. Falsos de planificación o
de herramientas también pueden exigir revisión cuando no hubo reserva.

Un fallo puede dejar un temporal en la etapa de la operación o una carpeta en el
directorio temporal del sistema, con copias de archivos del proyecto. Revisa la
ruta informada y su contenido antes de quitarla. Evita editar las mismas rutas
durante la instalación o la sincronización y revisa el resultado antes de
retomar el trabajo.

## Estado o apuntamientos inconsistentes

Si la instalación todavía usa `.pbai4devs/estado`, ejecute `agentdevkit update`
Para migrar los datos y actualizar los scripts juntos. Si `estado` e `state`
coexisten, compare y preserve las dos carpetas antes de resolver el conflicto;
el kit no elige ni sobrescribe una de ellas automáticamente. Si la configuración
apunta a caminos dentro de la carpeta antigua, actualice estos caminos
`.pbai4devs/state` Antes de volver a intentarlo. El kit no reescribe las
decisiones del proyecto.

`missing`, `modified` e `outdated` en `issues` indican un archivo ausente, un
contenido alterado o una derivación pendiente. Use `sync --check` para
inspeccionar; si los cambios de origen son intencionales, ejecute `sync` y deje
de nuevo.

`removed-file-unverified` en `doctor` o `sync --check` indica un registro de
eliminación en `derived.json` sin entrada en el estado instalado; puede ser
historial legítimo. Conserva el estado y el archivo indicado y revisa el origen
antes de actualizar; no ajustes hashes para ocultar el aviso.
`E_MIGRATION_REVIEW` interrumpe la planificación cuando un registro de
eliminación coincide con el estado instalado, el destino falta y se recrearía en
la migración: conserva el estado y el destino, si existe, y revisa ambos; no
borres el registro para esquivar el error.

Si `.pbai4devs/state/agentdevkit.json` no está válido, recupere una copia de
seguridad local coherente con los archivos correspondientes. El estado personal
no se vesionado. No invente hashes ni apague el estado para ocultar conflictos;
pida al agente que compara las fuentes y plantee la reparación con
`init`/`sync`.

Las entradas humanas reciben un bloque delimitado del kit. Edita fuera de los
marcadores `BEGIN AGENTDEVKIT` y `END AGENTDEVKIT` y no cambies hashes del
estado; un bloque modificado necesita revisión, incluso con `--force`. Los
enlaces humanos preexistentes se mantienen sin atravesarlos, y `preserved` en el
JSON lista las rutas mantenidas bajo control del proyecto. No conviertas el hub
ni rutas ya administradas en enlaces. En el script `sincronizar-agentes`,
`--force` repara conflictos administrados con copia de seguridad; la CLI bloquea
conflictos de propiedad incluso con `--force`. Para mantener la instalación y su
selección de clientes, prefiere la CLI.

## Descargar, plataforma o herramienta fallando

Revise el destino estándar y un posible mapeo del alcance:

```console
npm config get registry
npm config get @pathbit:registry
```

Un valor de `@pathbit:registry` prevalece sobre `npx --registry=...`. Si este
mapeo fue creado solo para una instalación antigua, retire **Sólo esa clave**
del archivo que la definió. En el archivo de usuario:

```console
npm config delete @pathbit:registry --location=user
```

Si la clave está en `.npmrc` del proyecto o en variables de entorno, revise en
ese lugar; el comando arriba no cambia esas configuraciones. Preserve mapeos
exigidos por otras dependencias y nunca apague el `.npmrc` Sin mapeo del
alcance, elige el registry por ejecución, por ejemplo
`npx --registry=https://registry.npmjs.org @pathbit/agentdevkit init`.

El npm público no requiere iniciar sesión para descargar el kit. En GitHub
Packages, use un token clásico con `read:packages` e o [Inicio
específico][github-install] (en portugués). Publicar versiones requiere
permisos adicionales; login en GitHub CLI (`gh`) no configura automáticamente
la autenticación del npm.

Comprueba el acceso a GitHub, al registro npm y a `nodejs.org`, según la etapa.
Mantén la verificación de certificados y hashes, resuelve proxy, red o
dependencias del SO y repite; no cambies por un binario de otra arquitectura. La
regla de Node.js está en los [requisitos previos](prerequisites.md).
`tools setup` reutiliza instalaciones sanas; "no aplicable" en una selección
general no significa "instalado", y la preparación no descarga navegadores, no
concede permisos de escritorio ni inicia aplicaciones. Consulta
[herramientas][tools].

Un lock indica instalación en marcha o interrumpida. Espere la operación activa.
Si el proceso ha terminado, intente `agentdevkit tools unlock <nome>`; solo un
lock local con PID Está demostradomente muerto. No apague locks activos o
indeterminados para forzar dos instalaciones al mismo tiempo.

## Proceso externo en ejecución

AgentDevKit no agenda sesiones, abre la calculadora ni inicia loops por cuenta
propia. Una ejecución explícita de herramienta puede abrir la aplicación
solicitada. Si algo continúa ejecutando, identifique la sesión, tarea del
editor, extensión o proceso que lo inició y detenga por la interfaz responsable.
Borrar sólo los logs no interrumpe un proceso que continúa grabando.

## Archivos del kit que aparecen en Git

Carpetas de clientes y salidas como `.opencode/opencode-loop`, `.playwright*`,
cachés e informes no deben verse. Compruebe con `git status` y `git check-ignore
-v
<caminho>`. Si un archivo ya estaba rastreado, añadir un ignore no el
retira automáticamente Git; revise la eliminación del índice sin borrar datos.

El `.gitignore` del hub no controla carpetas hermanas: comprueba la visibilidad
con `git check-ignore -v` y ajusta las reglas del proyecto.
`shared-ignore-legacy` indica una marca antigua en `info/exclude`; si
`update --dry-run --json` planifica la migración, ejecuta `update`, y el
resultado informa dónde quedó la copia original. Si el bloque es compartido o
incierto, revisa las reglas en cada worktree antes de ajustar.
`artifact-coverage-unverified` y `artifact-unprotected` son avisos: indican
cobertura no comprobada o artefactos visibles y no bloquean el check por sí
solos. El diagnóstico de excepciones sigue la worktree consultada; una worktree
registrada dentro de otra se revisa al ejecutar el comando en ella.

Para investigar sin cambiar las reglas, consulte los caminos y, en cada
worktree, un archivo elegido para verificar:

```bash
git -C "<projeto>" rev-parse --git-path info/exclude
git -C "<projeto>" worktree list --porcelain
git -C "<worktree>" check-ignore -v --no-index -- "<caminho>"
```

Una regla iniciada por `!` Es una excepción. Sin correspondencia, `check-ignore`
retorna 1; errores operativos deben ser investigados por separado. La opción
`--no-index` consulta reglas incluso para archivos rastreados y no informa si el
archivo está en el índice. Revise el contenido y los efectos antes de decidir
cualquier cambio manual.

Con `E_GIT_ENV`, hay una variable de entorno que redirige el repositorio o el
índice Git. Revisa `GIT_DIR`, `GIT_WORK_TREE`, `GIT_COMMON_DIR` y
`GIT_INDEX_FILE` en la sesión y ejecuta de nuevo sin las redirecciones. Si sync
no logra consultar un Git ancestro, comprueba la raíz que Git descubre con
`git -C "<proyecto>" rev-parse --show-toplevel`; un montaje en otro sistema de
archivos puede interrumpir ese descubrimiento; confirma qué repositorio e índice
pertenecen al proyecto antes de cambiar el entorno Git.

`E_NESTED_GIT` indica que una ruta a cambiar o el área de copias atraviesa otro
repositorio Git; un submódulo aún no inicializado también puede bloquear la
operación por el índice externo. Revisa el proyecto, el submódulo y sus índices
antes de elegir otro destino; un submódulo independiente fuera de las rutas
afectadas no necesita quitarse. En Windows, `E_STAGED` puede aparecer para
archivos aparentemente independientes: revisa el índice antes de intentarlo de
nuevo. Los límites de estas verificaciones están en
[garantías y límites](../../maintainers/limits.md#fronteiras-git) (en
portugués).

Para pedir ayuda, incluya SO/arquitetura, versiones de Node/npm/AgentDevKit,
orden ejecutado, código de salida y tramo relevante del JSON, sin secretos.
Utilice las [issues del proyecto][issues] o vuelva a [índice](../README.md).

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
