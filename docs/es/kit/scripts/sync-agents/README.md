---
description: Genera catálogos y referencias a partir de la fuente compartida.
language: es
---

# Sincronizar agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/sync-agents/SCRIPT.mjs --check
node .pbai4devs/scripts/sync-agents/SCRIPT.mjs --force
```

`--check` solo verifica y muestra hasta diez rutas en conflicto. Una ejecución
normal actualiza los recursos. `--force` puede guardar una copia de seguridad en
`.pbai4devs/.local/sync-backup.<id>` antes de reparar las rutas gestionadas.
Los conflictos protegidos siguen bloqueados.
La sincronización directa usa el mismo diario que la CLI para registrar la
operación y proteger el área temporal de staging. Si queda algo pendiente,
detén los procesos que escriben en el proyecto y ejecuta
`npx @pathbit/agentdevkit recovery --json` en la raíz del proyecto. Usa el
registro del proyecto y la versión de la CLI que inició la operación.
Guarda una copia de los archivos actuales y compara los cambios con la copia de
seguridad disponible. Después de revisar la operación pendiente, vuelve a
consultar la generación y el ID y ejecuta
`npx @pathbit/agentdevkit recovery resolve <generación> <id>`.
Después ejecuta `npx @pathbit/agentdevkit doctor` y revisa el plan con
`npx @pathbit/agentdevkit sync --dry-run --json`. Un diario no válido exige
revisar sus evidencias y bloquea la resolución.
El script se niega a actualizar o eliminar un archivo cuando encuentra más de un
hardlink o no puede verificar un recuento válido. Esto puede bloquear la
operación en sistemas de archivos que no proporcionan el recuento. La
comprobación no impide cambios simultáneos después de la lectura; detén los
demás procesos antes de sincronizar.
`--check` informa de los hardlinks y los recuentos sin verificar en las rutas
que prevé cambiar; la situación puede variar antes de que se apliquen los
cambios.
En las actualizaciones en macOS y Linux, el área de staging copia los metadatos
nativos admitidos y verifica la copia antes de publicar. En macOS, las ACL que
deniegan la escritura, las marcas de protección o las consultas no concluyentes
bloquean la operación; las ACL legibles y los xattrs se conservan cuando la
verificación nativa se supera. Las eliminaciones que perderían metadatos siguen
bloqueadas. No se cubren las ACL de directorios ni los cambios simultáneos
posteriores a la verificación.
Una ruta notificada después de un fallo puede contener datos parciales o de otro
origen; consérvala y revísala antes de cualquier recuperación.
En macOS, un destino de copia de seguridad con una ACL heredada o una consulta
no concluyente se rechaza antes de copiar. La carpeta vacía se notifica para su
revisión; la inspección no garantiza la privacidad frente a cambios simultáneos
ni cubre otros sistemas.
Las consultas a Git desactivan el trazado heredado solo en los subprocesos, sin
cambiar la configuración del usuario. Aun así, las lecturas pueden actualizar
los metadatos de acceso del sistema de archivos.
El [comando agéntico](../../commands/sync/COMMAND.md) usa la CLI. Ejecuta
`sync --dry-run --json`, aplica `sync` y verifica con `sync --check`. El script
directo también reconstruye el manifiesto cuando el proyecto tiene una
configuración versionada. En instalaciones heredadas, su `--check` usa el
manifiesto existente.
Los recursos nativos compatibles pueden recibir un bloque corto con una
referencia al hub. El estado guarda el hash del bloque y permite ediciones fuera
de él. Un bloque modificado sigue protegido incluso con `--force`. Los enlaces
creados por personas siguen siendo opacos. Un subagente propio en
`.zcode/agents/<nombre>.md` se conserva completo cuando ocupa la ruta que usaría
el kit.
Las instalaciones heredadas de Gemini CLI pueden tener una contribución del kit
en el `prompt` TOML. El sincronizador reconoce su formato durante la migración.
La sincronización directa rechaza las filas del manifiesto que apunten a
`.gemini`, también en configuraciones manuales. En instalaciones antiguas,
revisa el plan de `agentdevkit update` como se describe en la
[migración de clientes][migration].
Los archivos propios del equipo permanecen en el proyecto.

Los metadatos vienen de la fuente o del YAML nativo declarado en el manifiesto.
Las reglas exigen un `trigger` válido; `glob` exige `globs`. Las fuentes nativas
deben pertenecer al catálogo; los resultados, las cachés y las carpetas
temporales no entran en los índices.
El tratamiento de los triggers de Copilot y la migración conservadora de las
instrucciones antiguas se describen en
[Compatibilidad](../../COMPATIBILITY.md).

`mirrors.conf` define `agent|folder|layout`, puede ajustar cada tipo con
`format|folder|type|format` y puede registrar `discovery|.agents|antigravity`.
`grouped` conserva el árbol; `flat` elimina las categorías; `file` conserva las
categorías y usa `name.md`. `mdc`, `instructions`, `prompt` y `agent-file`
producen las extensiones nativas; `none` desactiva la derivación del tipo en la
ruta indicada.
Con `agents none`, el manifiesto mantiene solo el catálogo del hub y las
instrucciones comunes. Sin Antigravity en la selección, Codex usa `.agents` solo
para skills.
`fallback|target|source|skills` usa el destino para cada skill cuya ruta de
origen esté bloqueada. El descubrimiento genera los tres manifiestos JSON de
Antigravity. Consulta los motivos y límites en
[Compatibilidad](../../COMPATIBILITY.md).

## Selección de clientes

En un clon con la carpeta de recursos versionada, registra la selección en
`.pbai4devs/project.json`.

```json
{
  "schemaVersion": 1,
  "language": "pt",
  "clients": ["codex"]
}
```

Ejecuta `node .pbai4devs/scripts/sync-agents/SCRIPT.mjs` en la raíz.
El script lee los clientes del archivo compartido y genera las referencias con
Node y los recursos locales del proyecto. La selección se puede volver a aplicar
en un clon limpio, con `--check` para verificar y una ejecución normal para
aplicarla. Para cambiar los clientes del equipo, edita el archivo compartido. La
nueva selección elimina las referencias obsoletas de autoría comprobada y
conserva los archivos de entrada escritos por personas.

En instalaciones con selección local, usa `agentdevkit agents <lista>` para
reemplazar la selección, o `agents add <id>` y `agents remove <id>` para
ajustarla. El manifiesto generado sigue estas operaciones de la CLI. Sin
`mirrors.conf`, el sincronizador genera la política de
`templates/clients/ADAPTERS.json` a partir de la selección guardada. Un estado
heredado sin selección usa `all`. Un proyecto sin configuración compartida,
manifiesto ni estado instalado genera solo los recursos comunes.
En instalaciones antiguas, usa `agentdevkit update` para revisar la migración
del manifiesto de Antigravity o la eliminación de las referencias heredadas de
Kimi.

La sincronización directa conserva las reglas ignore escritas por personas y el
índice de Git. El bloque heredado de la versión 0.0.21 en `.git/info/exclude` se
puede migrar cuando hay prueba de autoría y un único worktree. El original queda
en `.git/info/agentdevkit-ignore-migrations/`.
Las referencias y los artefactos pueden ser visibles; comprueba el estado antes
de añadir archivos. El diagnóstico informa de los archivos privados expuestos y
de los bloques antiguos del archivo exclude que aún puedan afectar a otros
worktrees.
Los archivos de entrada nuevos usan las plantillas; los hashes de
`state/derived.json` permiten actualizar por separado los archivos generados y
los bloques, conservando los cambios hechos por personas.
Una referencia CRLF que ya coincida con la salida esperada se puede mantener
intacta, sin bloque duplicado ni adopción de propiedad. Si difiere de un
registro derivado, la comprobación directa informa del conflicto y la API puede
devolver `line-ending-diverged`. La normalización no autoriza a sobrescribir.
`--check` solo verifica; no cambia el índice. Las reglas de Claude que
permanezcan después de deseleccionar el cliente provocan un aviso y un fallo de
la comprobación, porque pueden seguir activas. Revísalas antes de eliminarlas.
Un enlace, un error o un límite de exploración también dejan el alcance sin
verificar. Posibles enlaces en ejemplos de Markdown pueden provocar un aviso
conservador; el archivo no se adopta por eso.
Las referencias obsoletas se pueden eliminar cuando se comprueba la propiedad;
tus archivos y carpetas propios, incluidos los adicionales dentro del mismo
recurso, deben permanecer.
El estado derivado registra las eliminaciones comprobadas para conciliarlas en
el siguiente `update`; los campos adicionales que ya estén en el estado se
conservan.

[migration]: ../../COMPATIBILITY.md#migrar-carpetas-heredadas

[reading-en]: ../../../../../.pbai4devs/scripts/sync-agents/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/sync-agents/README.md
[reading-es]: README.md
