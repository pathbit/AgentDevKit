---
description: Lo que AgentDevKit garantiza al modificar un proyecto y los límites conocidos, por tema.
---

# Garantías y límites conocidos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Referencia para investigar un caso límite. Los procedimientos están en la
[solución de problemas](../guides/troubleshooting.md); aquí se recoge lo que el
kit garantiza, lo que no garantiza y lo que aún está pendiente.

## Fallo pendiente: escritor concurrente en la carpeta de respaldo

- **Estado:** corrección completa pendiente.
- **Qué ocurre:** en una fixture, un proceso con acceso a la carpeta de
  respaldo sustituyó un directorio ancestro por un enlace durante el `sync` y
  provocó la creación de un archivo fuera del proyecto.
- **Cómo evitarlo:** no dejes que otro proceso escriba en la carpeta de
  respaldo durante `init`, `update` o `sync`. El modo `0700` no se lo impide a
  otro proceso del mismo usuario.
- **Relacionado:** una edición concurrente posterior a la verificación del
  contenido puede hacer que `sync` dé por válido un respaldo alterado.
  Comprueba el respaldo antes de recuperar archivos.

## Diario de recuperación

- `recovery.backup` indica la carpeta del snapshot de la operación pendiente.
  `manifest.json` relaciona rutas, acciones planificadas, tipos y modos
  observados con las copias numeradas en `blobs/`. Las ausencias planificadas
  también constan en el manifiesto. La ruta informada puede apuntar a una
  carpeta todavía inexistente.
- En la carpeta de la operación, junto a `snapshot/` y `stage/`, `root.json`
  identifica el ancestro existente y los componentes de la raíz que faltaban al
  inicio.
- Cuando el proyecto ya existe en el primer uso, el diario queda en
  `.pbai4devs/.local/agentdevkit/recovery/`. El kit sigue leyendo los diarios
  existentes en `.agent-tests/agentdevkit/recovery/`.
- Para un proyecto aún inexistente, el kit crea la reserva en el ancestro
  existente más cercano, en una carpeta `.agentdevkit-recovery-<hash>`, y la
  sigue consultando allí después de crear el proyecto. Si el ancestro pertenece
  a otro repositorio Git, comprueba las reglas de ignore de ese repositorio
  antes de preparar un commit: el respaldo puede contener el contenido anterior
  de archivos del proyecto.
- `E_RECOVERY_UNCERTAIN` al escribir el recibo final: un recibo `done` íntegro
  puede estar visible cuando falló la sincronización posterior del directorio.
  La siguiente reserva comprueba los bytes del recibo y vuelve a pedir la
  sincronización disponible en la plataforma. En Windows, la confirmación
  abarca el archivo; la permanencia de la entrada de directorio tras un corte
  de energía sigue sin comprobarse.
- El diario admite hasta 4.000 registros y 1 MiB de contenido de registros.
  `E_RECOVERY_LIMIT` indica que en el espacio restante no cabe una operación
  completa. Aún falta un procedimiento de mantenimiento para reanudar las
  escrituras al llegar a ese límite.
- La publicación de los registros usa hardlinks en el mismo volumen. Si el
  volumen no los admite, la operación falla y los archivos existentes se
  conservan.

## Respaldos

- En POSIX, el instalador crea cada raíz de respaldo con acceso restringido y
  conserva el modo de los archivos copiados. Si el sistema de archivos informa
  de permisos amplios para la carpeta nueva, la operación falla con `E_BACKUP`
  antes de copiar.
- En macOS, antes de copiar datos a un respaldo nuevo, la aplicación rechaza la
  carpeta si tiene una ACL listada o si la consulta falla. Esa verificación no
  comprueba la privacidad frente a cambios concurrentes ni en otros sistemas.
- Las ACL, el acceso privilegiado, el intercambio concurrente de carpetas y
  Windows exigen verificación propia: no des por supuesta la confidencialidad
  solo por los bits POSIX.
- Tras un fallo, las rutas informadas para revisión pueden incluir una copia
  parcial, una ruta ausente o datos de otro origen. Su presencia no demuestra
  que el respaldo esté completo o íntegro.

## ACL y atributos extendidos

- Las actualizaciones usan la copia nativa de la plataforma para conservar los
  metadatos admitidos; los fallos detectados durante la copia interrumpen la
  publicación.
- macOS: se mantienen las ACL legibles y los xattrs. Las ACL que deniegan la
  escritura, los flags de protección, los metadatos cuya lectura falla o las
  consultas no concluyentes bloquean el cambio. La verificación no cubre las
  ACL de directorios ni todos los sistemas de archivos.
- macOS: eliminar un archivo con atributos extendidos puede devolver
  `E_PROTECTED_METADATA` con `metadataReason: xattr-present`. En macOS ARM, el
  bloqueo se reprodujo al actualizar de 0.0.36 a 0.0.37 y en `agents remove`
  tras una instalación nueva de la 0.0.37; los archivos generados tenían el
  atributo `com.apple.provenance`. Conserva los archivos y los atributos
  durante la revisión.
- macOS: fuera de la actualización con copia nativa, la aplicación rechaza los
  archivos con una ACL listada (`acl-present`) o con una consulta no
  concluyente (`acl-unverified`); el plan informa de esos bloqueos en los
  archivos afectados. La protección no cubre cambios concurrentes posteriores a
  la consulta.
- Linux: la copia pide a `cp` que conserve los xattrs, y el verificador compara
  los atributos cuando `getfattr` está disponible. Sin esa herramienta, la
  copia puede continuar con un aviso, pero la preservación no se ha verificado
  de forma independiente.
- NTFS: la actualización abre el archivo original con acceso exclusivo,
  comprueba las identidades y los hashes del original y de la propuesta y
  escribe en el flujo principal. El archivo mantiene identidad, DACL y flujos
  alternativos. Una interrupción durante la escritura puede dejar contenido
  parcial: consulta el diario y compara el destino con el respaldo antes de
  retomar el trabajo.
- Las eliminaciones, los directorios, los cambios simultáneos y las ACL en
  Windows tienen sus propios límites: ten una copia verificada de los datos
  importantes antes de recuperar archivos.

## Área de preparación temporal y publicación

- Si la planificación encuentra una ruta incierta en el área de preparación
  temporal, el kit puede mantener la carpeta entera en el directorio temporal
  del sistema e informar de ella. Puede contener copias de archivos del
  proyecto, y una ruta informada como incierta quizá ya no exista. La
  confidencialidad depende de los permisos y las ACL del entorno.
- Un fallo en la aplicación o en `sync`, antes o después del intento de
  publicar, puede dejar un archivo temporal en el área de preparación privada
  de la operación.
- Cuando falla la planificación en el área de preparación y también falla el
  intento de eliminarla, `planInstallation` conserva la cadena del fallo
  principal en `cause` y ofrece el fallo de limpieza en `cleanupError`, una
  propiedad no enumerable. Ese valor puede contener mensajes y rutas sensibles:
  inspecciónalo solo en local. La salida JSON de la CLI informa del fallo de
  limpieza con un mensaje fijo. Cuando la eliminación final es el único fallo,
  su valor queda en `cause`.
- La sustitución exige que el área de preparación y el destino permitan la
  misma operación de publicación. Si el sistema rechaza la sustitución entre
  montajes con `EXDEV`, conserva el respaldo y consulta el diario antes de
  volver a intentarlo.
- En macOS, `/tmp` y `/var/folders` se aceptan cuando son los alias de sistema
  esperados. Los destinos que atraviesan enlaces humanos se siguen rechazando,
  incluso cuando los señalan `TMPDIR`, `TEMP` o `TMP`.

## Fronteras Git

- `sync` elige el nombre completo del respaldo antes de verificar el índice, de
  modo que un submódulo hermano no relacionado puede coexistir con él. El
  instalador aún puede rechazar por precaución los submódulos dentro de la
  carpeta de respaldos.
- `--check` no reserva el nombre que se usará en otra ejecución.
- Si la frontera con otro repositorio surge durante la operación, esta puede
  detenerse aplicada en parte y conservar las rutas informadas, sin revertir lo
  ya hecho.
- Un índice con nombres que no se pueden decodificar como UTF-8 puede impedir
  la operación por precaución, incluso cuando la ruta problemática no está
  relacionada.
- En Windows, los nombres cortos de NTFS pueden apuntar a nombres distintos.
  Cuando no se puede verificar la identidad de las rutas preparadas, el kit
  puede indicar `E_STAGED` incluso para archivos aparentemente independientes.
  Los sistemas de archivos remotos pueden tener alias propios que esta
  verificación no identifica en todos los casos.

## Concurrencia

- Las verificaciones no son atómicas respecto a otros cambios en el sistema de
  archivos. Verificar un archivo y eliminarlo o restaurarlo son operaciones
  separadas: una edición concurrente justo en ese intervalo todavía puede
  perderse.
- Antes de aplicar cambios, el instalador rechaza los archivos en los que
  detecta varios hardlinks o cuyo recuento no puede verificar. El recuento se
  comprueba de nuevo antes de escribir, lo que no elimina los cambios
  concurrentes entre la comprobación y la operación. El plan informa de esos
  bloqueos; un cambio posterior exige una nueva verificación.
- Tras un fallo, la recuperación intenta conservar las rutas cuya identidad no
  se pudo comprobar e informar de ellas. El número de identidades bajo
  seguimiento es limitado; con presión de descriptores, también pueden
  conservarse otros cambios. Con un límite de descriptores muy bajo, como 32,
  la operación puede fallar: revisa las rutas informadas y aumenta el límite.

## Estado y registros de eliminación

- `removed-file-unverified`: un registro de eliminación en `derived.json` no
  tiene entrada en el estado instalado. Si la entrada existe con un hash
  distinto, el estado no es válido y la CLI devuelve `E_STATE`. El
  sincronizador directo también avisa.
- Si la planificación falla después de la lectura, `sync --check` indica que la
  observación fue anterior al fallo; los errores previos a la lectura todavía
  pueden ocultarla.
- El kit conserva los registros desconocidos y bloquea los cambios en el
  destino identificado con la misma grafía, incluso con `--force`. La
  comparación de alias y la conciliación automática de la migración aún no
  están completas.
- `E_MIGRATION_REVIEW`: todavía no está disponible la migración automática del
  caso en que el registro de eliminación coincide con el estado, el destino
  falta y se volvería a crear.

## Archivos humanos, bloques y enlaces

- Los nombres de entradas que difieren en mayúsculas y minúsculas se reutilizan
  cuando hay una sola opción. Las configuraciones que no son instrucciones no
  reciben fusiones arbitrarias.
- Los recursos nativos humanos se conservan, incluso con `--force` y con
  nombres iguales a los del kit. La revisión de los archivos desconocidos sigue
  siendo necesaria, incluso con `--force`.
- Un ejemplo con un posible enlace al origen puede generar un aviso
  conservador: la detección no interpreta todas las construcciones de Markdown
  ni atribuye propiedad al archivo.
- Los archivos mixtos no pasan a pertenecer al kit. Su visibilidad para Git
  depende de la regla aplicada a la carpeta del cliente.
- `preserved` lista las rutas propias encontradas en la planificación o en
  colisiones, sin inventariar las rutas no examinadas, como un fallback no
  utilizado. Se informa de un formato no admitido o de un bloque alterado.
- La preservación de enlaces no autoriza a cambiar archivos administrados por
  enlaces. Los enlaces en rutas que ya pertenecen al kit, en el hub, en el
  estado o en las herramientas siguen sujetos al rechazo de seguridad.
- Si se retira un recurso, solo se elimina su bloque comprobado; el texto
  humano se queda.
- Los destinos dentro de `.git`, `node_modules` o `.pbai4devs` se rechazan,
  incluso con variaciones de mayúsculas y minúsculas.

## Reglas de Claude heredadas

- Al actualizar una instalación antigua con reglas de Claude, la CLI puede
  conservar las reglas y rechazar la operación por un alcance o unos metadatos
  no verificados, incluso con `--force`. Revisa los archivos indicados, sus
  fuentes y dependencias; no borres las reglas para eludir el rechazo.
- Un hash registrado no demuestra cuáles son los metadatos actuales ni la
  activación efectiva en el cliente. Una regla conservada puede seguir activa
  globalmente.
- En la migración desde la 0.0.21, el kit actualiza las referencias globales de
  Claude con origen comprobado. La referencia Git antigua solo se retira cuando
  se comprueba el contenido exacto y la ruta está fuera del índice.
- Una referencia Markdown existente, totalmente idéntica a la generada y sin
  registro anterior, se conserva y puede bastar para el descubrimiento sin ser
  adoptada. Los registros históricos de eliminación siguen la política anterior
  y exigen revisión.

## Clientes: formatos y comportamiento observado

Complementa la [compatibilidad][compat], que es el texto que leen los agentes:
aquí quedan el historial de versiones, los relatos de pruebas y los detalles
por cliente. Los patrones de ruta y las fuentes de cada cliente están en
`formats` y `sources`, en [ADAPTERS.json][adapters].

- **Entradas.** `GEMINI.md` importa `AGENTS.md`; `CLAUDE.md` apunta a esa misma
  guía.
- **Recursión.** El kit mantiene el layout que documenta cada proveedor y no
  presupone recursión en agentes o comandos cuando solo hay documentación de
  archivos directos. MiniMax, Copilot CLI/SDK y DeepSeek usan hijos
  inmediatos; ZCode exige skills planas en plugins.
- **Codex.** Con solo Codex seleccionado, `.agents` recibe únicamente las
  skills. Si esa ruta está obstruida, la skill usa `.codex/skills`, reconocida
  por el cargador de Codex 0.171.0. Una ruta conservada no recibe referencias
  nuevas: en Zod, `.codex/skills` sigue apuntando a las skills del proyecto y
  Codex recibe el kit en `.agents/skills`. Cuando vuelve la ruta principal, las
  referencias alternativas obsoletas solo se eliminan con propiedad comprobada;
  con las dos rutas obstruidas, la operación informa del conflicto sin
  sustituirlas. Los perfiles Markdown de `.codex/agents` sirven de consulta.
  [Cargador][codex-roots] · [Subagentes][codex-agents]
- **Claude.** El cliente documenta las skills en el nivel `skills/nombre` y el
  descubrimiento recursivo en `.claude/agents/`; el kit usa agentes planos. Solo
  `paths` delimita una regla en `.claude/rules`; las referencias sin ese campo
  entran en el contexto inicial. La versión `0.0.21` generó referencias
  condicionales sin `paths`; con ellas, una sesión cargó al iniciar reglas
  `manual`, `model_decision` y `glob`. Hoy el sync genera reglas globales solo
  para `always_on` y exige un `paths` explícito y válido para `glob`. Las
  referencias heredadas no comprobadas se conservan y exigen revisión. La
  migración y la recuperación concurrente aún necesitan una validación completa
  en las plataformas admitidas. [Memoria][claude-memory] ·
  [Subagentes][claude-agents] · [Nombres repetidos][claude-skills]
- **Cursor.** En la versión publicada `0.0.21`, la regla Git usa
  `alwaysApply: true`, aunque el origen indica que se decide por relevancia;
  según las [reglas de Cursor][cursor-rules], eso la aplica en todas las
  sesiones. Las versiones siguientes alinean el metadato; comprueba la versión
  instalada antes de confiar en el alcance previsto.
- **Copilot, carpetas.** Los recursos de proyecto quedan en `.github/skills/`,
  `.github/agents/` y `.github/instructions/`; la entrada de instrucciones es
  `AGENTS.md` o `.github/copilot-instructions.md`. La configuración de la CLI
  en el proyecto queda en `.github/copilot/`, en el checkout local; la
  personal, en `~/.copilot/` o en el directorio indicado por `COPILOT_HOME`. La
  selección `copilot` registra `.vscode` para el diagnóstico, sin crear la
  carpeta. [Skills][cp-skills] · [Configuración de la CLI][cp-config] ·
  [Instrucciones][cp-instructions]
- **Copilot, reglas.** `always_on` usa `applyTo: '**'` y `glob` conserva el
  patrón de la regla. En los paquetes npm `0.0.21` y `0.0.30`, las reglas
  generadas sin YAML del cliente usan `applyTo: '**'` sea cual sea el
  `trigger`: una regla manual o con glob puede tener un alcance mayor que el
  previsto; actualiza el kit y comprueba los metadatos generados. En una prueba
  local, las instrucciones sin `applyTo` también entraron en el contexto
  inicial. Copilot CLI no expande las referencias `@` dentro de
  `*.instructions.md`, y la inclusión mediante `@` está documentada para
  [archivos de instrucciones específicos][cp-at], no para cualquier archivo de
  agente. En una prueba, el cliente anunció descubrimiento contextual para un
  archivo del glob, sin que se observara la lectura del origen; en otra sesión,
  sí leyó la fuente. El comportamiento no está garantizado en todas las
  sesiones.
- **Copilot con Claude.** Copilot CLI puede recibir referencias equivalentes de
  `.claude/rules` y de `.github/instructions`; la compatibilidad con
  instrucciones varía entre [entornos de Copilot][cp-support]. En una prueba
  local con Copilot CLI `1.0.109`, las referencias de `.claude/rules` manuales
  y con glob también entraron en el contexto inicial. Los metadatos de la ruta
  de Copilot no restringen las referencias que vienen de otros clientes.
- **Copilot, prompts.** Los archivos `.prompt.md` pertenecen al harness Local
  de VS Code, cuya retirada está anunciada para febrero de 2027.
- **OpenCode.** Los perfiles nuevos usan `permissions` del formato V2, con
  acciones como `shell` y `edit`; el revisor anterior conserva el formato
  heredado. Los perfiles que no editan fuentes parten de una regla `*`, porque
  las herramientas MCP y las automatizaciones también escriben: sin terminal,
  la regla deniega; con terminal, pide aprobación. Esto vale también para leer
  fuera del proyecto. Comprueba la
  [migración de permisos][opencode-permissions] en la versión usada. El permiso
  de terminal no aísla rutas: el perfil y los scripts siguen siendo
  responsables de respetar el alcance autorizado.
- **Antigravity.** El cliente busca un nivel por defecto. Los archivos
  `.agents/skills.json`, `rules.json` y `agents.json` registran cada
  referencia, y el sincronizador los actualiza al crear, mover o eliminar
  recursos; no son los índices del mismo nombre de `.pbai4devs`. Los comandos
  quedan como referencias. El cliente lee `AGENTS.md` y `GEMINI.md` en el
  proyecto y usa `~/.gemini/config/` para las preferencias personales; los
  equipos pueden configurar carpetas personales con `.gemini/config.json` en el
  proyecto. Gemini CLI salió de la selección en la `0.0.36`.
  [Descubrimiento][antigravity] · [Transición de Gemini CLI][gemini-transition]
- **ZCode.** Cada perfil del kit declara las herramientas que usa su función.
  [Subagentes][zcode-agents]
- **Kimi.** El cliente también acepta `.agents`. Los comandos exigen
  configuración de plugin. [Agentes][kimi-agents]

[Volver a mantenimiento](README.md)

[compat]: ../../../.pbai4devs/COMPATIBILITY.md
[adapters]: ../../../.pbai4devs/templates/clients/ADAPTERS.json
[codex-roots]: https://github.com/openai/codex/blob/rust-v0.171.0/codex-rs/ext/skills/src/host_roots.rs#L127-L164
[codex-agents]: https://learn.chatgpt.com/docs/agent-configuration/subagents#custom-agents
[claude-memory]: https://code.claude.com/docs/en/memory
[claude-agents]: https://code.claude.com/docs/en/sub-agents#choose-the-subagent-scope
[claude-skills]: https://code.claude.com/docs/en/skills#resolve-skills-that-share-a-name
[cursor-rules]: https://cursor.com/docs/rules
[cp-skills]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
[cp-config]: https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-config-dir-reference
[cp-instructions]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions
[cp-at]: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions#referencing-other-files
[cp-support]: https://docs.github.com/en/copilot/reference/custom-instructions-support
[opencode-permissions]: https://opencode.ai/docs/permissions/
[antigravity]: https://antigravity.google/docs/customization-discovery
[gemini-transition]: https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
[zcode-agents]: https://zcode.z.ai/en/docs/subagents#configuration-scope
[kimi-agents]: https://moonshotai.github.io/kimi-code/en/customization/agents.html

[reading-en]: ../../maintainers/limits.md
[reading-pt]: ../../pt-BR/maintainers/limits.md
[reading-es]: limits.md
