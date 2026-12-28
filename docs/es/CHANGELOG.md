---
description: Cambios verificables de AgentDevKit por versión.
---

# Changelog

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## 0.0.46

- Comandos `mcp list`, `mcp add`, `mcp set` y `mcp remove` y sincronización de
  servidores MCP. El paquete 0.0.45 no los tiene y responde `E_ARGS`. Tampoco
  lee un proyecto instalado o actualizado por la 0.0.46 (`E_STATE`).
- Las pruebas de los scripts del kit ya no se instalan en los proyectos.
  `update` elimina las que instaló una versión anterior. Una carpeta `tests/`
  con un archivo propio o editado se conserva entera, porque las pruebas se
  importan unas a otras; los editados aparecen en `preserved`. Los ejemplos de
  `test-browser` pasaron de `tests/` a `assets/`.
- El paquete npm ya no incluye `docs/`; los enlaces de sus READMEs y de su
  `CONTRIBUTING.md` apuntan a GitHub.
- Volver a seleccionar Claude después de desmarcarlo funciona de nuevo cuando
  las reglas conservadas en `.claude/rules/` siguen iguales: el estado mantiene
  su registro en `retained`.
- En un proyecto con `project.json` sin `.pbai4devs/.gitignore`, `sync` y
  `update` crean el archivo, y `sync --check` pasa a coincidir con el script
  `sync-agents --check`.
- `init` en una carpeta que solo tiene `.pbai4devs/project.json` instala el
  hub. Antes fallaba con `E_UPGRADE` o `E_OPERATION`.
- La línea del bloque administrado en los archivos de instrucciones sale en el
  idioma del proyecto, y `doctor --lang` cambia solo el idioma de la respuesta.
- Los comandos sugeridos que guardan el idioma (`sync` y `update`) usan el
  idioma del proyecto, no el de `--lang` en `doctor`, `document` o `mcp`.
- En OpenCode, el revisor, el arquitecto y el planificador pasan a usar solo
  lectura, búsqueda y skills. El validador, el auditor de seguridad, el
  ingeniero de QA y el analista de rendimiento piden aprobación para las demás
  herramientas. Antes, una herramienta MCP escribía archivos sin aprobación en
  esos agentes. Leer fuera del proyecto pasa a denegarse en los tres primeros y
  a pedir aprobación en los otros cuatro.
- El asistente del primer uso ya no pregunta el objetivo. `--purpose` es
  opcional y solo cambia el siguiente paso indicado.
- `sync --check` lista las rutas que cambiarían, como `--dry-run`.
- `--json` ya no incluye los campos que siempre estaban vacíos:
  `untrackedPaths`, `localIgnore.edits` y `localIgnore.missing`.
- El script `sync-agents --check` termina con 0 en una carpeta sin Git y avisa
  cuando la carpeta del proyecto cambió de ruta.
- `doctor` y `sync --check` terminan con código 0 y un aviso en una carpeta sin
  Git. Antes terminaban con código 1 y el elemento `git-pending`.
  `doctor --json` informa de la situación en `localIgnore.status`.
- `--version` imprime una línea. El siguiente paso sigue en `--version --json`.
- `sync`, `update`, `lang` y `agents` en una carpeta sin el kit informan de que
  el proyecto aún no se ha inicializado e indican `init`.
- `tools` con una llamada no válida termina con código 2 y `E_ARGS`. El script
  `prepare-tools`, llamado directamente, termina con 64 en ese caso. En
  `tools run` se mantiene el código de la propia herramienta.
- Una salida cerrada antes de tiempo, como en `agentdevkit doctor | head -1`,
  deja de imprimir el stack trace de `EPIPE`.
- Un proyecto movido o copiado sin recuperación pendiente vuelve a aceptar los
  comandos, con un aviso. `recovery --json` informa de la carpeta anterior en
  `recovery.movedFrom`.
- El inspector registra las carpetas más allá de seis niveles en
  `scan.depthLimited` y en avisos `depth-limit`, sin marcar el inventario como
  truncado. `next` elige la etapa y cita la primera carpeta que quedó sin leer.
- Al quitar el bloque administrado de un archivo de instrucciones, se quitan
  también los saltos de línea que el kit escribió alrededor.
- `npm run build` y las pruebas de paquete funcionan con npm 12.
- `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` ajusta el límite de 60 s de la
  comprobación de sincronización del script `check-resources`.
- La documentación está en inglés, con versiones en portugués de Brasil y en
  español, incluidos los del kit (`docs/pt-BR/kit/` y `docs/es/kit/`).
  `npm run check` exige las tres y comprueba las anclas de los enlaces y la
  estructura de las traducciones. Cambiaron los nombres de archivo y las anclas
  de varias páginas.
- La guía de la CLI muestra los valores de `--purpose` y usa `[directorio]`
  como la ayuda de la CLI.
- El README y las guías usan `@latest` o `<versión>` en lugar del número de
  versión.
- Las guías son más cortas. La instalación desde GitHub Packages está en
  `docs/maintainers/packages.md`, las garantías y los límites en
  `docs/maintainers/limits.md` y el uso desde el checkout en
  `docs/maintainers/development.md`.
- El `INSTRUCTIONS.md` del kit usa tablas, y la entrada generada en `AGENTS.md`
  tiene tres líneas.
- `next-steps` usa el idioma pedido en `AGENTS.md` en lugar de leer el archivo
  de estado entero.

## 0.0.45

- El diagnóstico de las reglas de ignore se limita a la worktree seleccionada.
- Las worktrees registradas dentro del proyecto dejan de generar bloqueos en el
  directorio padre. En macOS y Linux, el diagnóstico reconoce excepciones de
  compilación con nombres comprobados en subproyectos. Las reglas que pueden
  volver a exponer artefactos locales siguen señalándose.

## 0.0.44

- La actualización comprueba en el propio checkout los enlaces de los comandos
  a la documentación y los scripts del proyecto que están fuera del hub.
- La sincronización directa convierte el formato heredado de los comandos de
  Copilot en skills locales. El diagnóstico lista los prompts conservados que
  pueden mantener visible el aviso de migración de VS Code.
- En macOS, la limpieza de los prompts generados acepta el atributo de
  procedencia que asigna el sistema. Los archivos con otros atributos siguen
  sujetos a revisión.

## 0.0.43

- `init`, `sync` y `update` dejan de crear `.agent-tests/`. El kit guarda los
  nuevos diarios y respaldos en `.pbai4devs/.local/` y sigue leyendo los
  diarios antiguos.
- `.pbai4devs/project.json` permite recrear la selección de agentes en un clon
  limpio. `sync` usa las fuentes del repositorio. `update` actualiza las fuentes
  del kit con propiedad comprobada y vuelve a aplicar la selección del
  proyecto.
- Los comandos de Copilot pasan a ser skills de activación manual en
  `.github/skills/`, dentro del proyecto.

## 0.0.42

- `init` y `update` en macOS aceptan la procedencia que el sistema añade a un
  archivo nuevo. La CLI sigue verificando las ACL, los flags y los atributos
  presentes en el origen.

## 0.0.41

- Los comandos de los READMEs en portugués, inglés y español usan esta versión
  en los ejemplos de npmjs y GitHub Release.
- El verificador de publicación acepta la respuesta de metadatos de npm 12 y
  coteja el tarball con la integridad aprobada en el CI.
- La documentación presenta npmjs como vía principal y explica las opciones de
  instalación desde GitHub.

## 0.0.40

- El CI de integración y la publicación pasan por la rama `main`.

## 0.0.39

- El asistente de instalación muestra una lista de agentes que se pueden
  marcar. Usa `agents --select` para editar la selección en una terminal
  interactiva.
- El inicio rápido muestra cómo simular la instalación, seleccionar un cliente
  y hacer la primera consulta en proyectos nuevos o existentes.
- `next --intent run` indica archivos de referencia para elegir el comando del
  equipo. El inventario reconoce más formas de proyecto y orienta la
  preparación con Compose sin ejecutar comandos de la aplicación.
- `init --local` ignora los archivos aún no rastreados de `.pbai4devs` con una
  regla en el propio hub. Las actualizaciones y sincronizaciones mantienen la
  elección.
- El CI prueba la preservación de los archivos y del índice Git en proyectos de
  varios lenguajes, de documentación, carpetas vacías y monorepos.
- Cancelar el asistente conserva los archivos y devuelve el código 130. El menú
  sigue visible cuando la salida de error está redirigida.
- La instalación rechaza un archivo en la ruta de destino y detecta si otro
  proceso sustituyó el directorio desde la vista previa interna de la
  operación.
- El diagnóstico acepta excepciones comprobadas para directorios de compilación
  y sigue señalando los archivos privados que puedan quedar visibles en Git.

## 0.0.38

- La vista previa en macOS informa de los bloqueos por metadatos antes de
  aplicar la instalación, la actualización o la sincronización.

## 0.0.37

- Genera subagentes nativos de ZCode con herramientas explícitas por función y
  conserva los perfiles propios del proyecto cuando ocupan la misma ruta.
- Distingue los recursos de proyecto y personales de Copilot, ajusta su
  plantilla de ignore y excluye las carpetas de agentes de la detección de la
  aplicación.
- Centraliza las indicaciones para migrar desde Gemini CLI y corrige los
  ejemplos de carpetas generadas. Conserva las entradas que Antigravity sigue
  usando.

## 0.0.36

- Retira Gemini CLI de la selección y de la generación de recursos. Al
  actualizar, elimina las referencias con administración comprobada y conserva
  los archivos propios del proyecto. Antigravity sigue usando `GEMINI.md`.
- Pregunta qué clientes van a usar el kit y guarda la elección por proyecto.
  Sin selección explícita o guardada, prepara la estructura compartida.
  `agents add` y `agents remove` ajustan la selección existente.
- Presenta una matriz de funcionalidades y reúne las licencias y los créditos
  en la guía de plugins. OpenSpec y dotcontext MCP son integraciones
  opcionales.
- Organiza la instalación, la sincronización y la CLI en módulos con
  responsabilidades específicas. Conserva los puntos de entrada y el formato
  del estado local.
- Recorta las skills de entrega, validación, sincronización y herramientas. Los
  comandos y manuales concentran los procedimientos y las decisiones por caso.
- Revisa la documentación de primer uso y la referencia de mantenimiento para
  conectar instalación, configuración, validación y actualización.

## 0.0.35

- El primer uso identifica si el equipo quiere configurar agentes, planificar,
  ejecutar o documentar un sistema existente.
- `document` reúne evidencias locales y genera un borrador en Markdown o JSON.
- El flujo de documentación por módulo enlaza fuentes, pruebas y lagunas con
  los documentos que el proyecto ya mantiene.

## 0.0.34

- Guía la verificación en la terminal desde la instalación hasta la siguiente
  etapa del proyecto.
- Indica un plan de solo lectura cuando la sincronización necesita revisión.
- Ofrece `next --integrations` antes y después de la instalación para localizar
  dónde consultar BMad, OpenSpec, GitHub Spec Kit, TLC y Dotcontext.
- Explica en GitHub y en npm cuándo usar el kit y cuándo aprovechar referencias
  de otro método, con ejemplos para proyectos nuevos y existentes.

## 0.0.33

- Migra las referencias antiguas de Claude cuyo origen y contenido están
  comprobados.
- Quita los adaptadores retirados de la selección predeterminada y limpia las
  referencias que habían generado. Antigravity usa `.agents` y Kimi usa
  `.kimi-code`.
- Migra el bloque conocido de AgentDevKit 0.0.21 en `.git/info/exclude` cuando
  hay una sola worktree. Conserva el orden de las reglas activas y registra una
  copia local del archivo original.
- Conserva los lanzadores locales y reutiliza los que ya coinciden con el
  generador.

## 0.0.32

- Conecta planificación, implementación, validación y revisión mediante
  criterios de aceptación, con instrucciones más cortas y puntos de entrada por
  intención.
- Reutiliza los planes aprobados, respeta el stack del proyecto existente e
  informa de cómo preparar el destino local de las evidencias de la revisión.
- Permite verificar el kit instalado vía npm sin depender de un ejecutable
  global y exige las pruebas nativas del sincronizador en Linux.
- En Windows, repite una vez la verificación de protección de archivos cuando
  supera el tiempo límite. Las negativas explícitas siguen interrumpiendo la
  operación.
- Valida la instalación y la actualización con el paquete candidato local y
  audita los recibos de recuperación y la procedencia de la matriz de
  proyectos.

## 0.0.31

- En Windows, selecciona una versión de Node con la corrección del borrado en
  rutas Unicode. El mínimo en la serie LTS 24 es 24.13.1.
- Registra las operaciones de instalación y sync en un diario local. Tras un
  fallo, conserva el estado parcial, indica la copia anterior y exige una
  revisión para retomar los cambios.
- Prepara las sustituciones en el área de preparación privada de la operación y
  comprueba si el volumen permite publicar los archivos. Las verificaciones de
  metadatos incluyen los atributos extendidos en Linux y los permisos de
  archivos en Windows.
- La revisión de seguridad prioriza las correcciones por exposición e impacto,
  cita la evidencia de cada hallazgo y registra las verificaciones pendientes.
- Comprueba los blobs preparados (staged) del archivo y de los atributos Git
  antes de aceptar una referencia administrada que solo difiere en CRLF; no
  ejecuta filtros locales.
- Corrige la identificación de proyectos sin Git cuando los mensajes locales de
  Git están traducidos; los errores y las interrupciones siguen bloqueando la
  operación.
- Conserva los comandos de Gemini existentes que tienen un bloque sin propiedad
  comprobada y permite instalar los demás recursos sin adoptar ese archivo.
- Evita repetir la referencia cuando un prompt de Gemini existente coincide por
  completo con el generado, y conserva el archivo sin reclamar su propiedad.
- Mantiene `{{args}}` coherente entre la CLI y el sync directo en los comandos
  de Gemini compartidos, sin duplicar el marcador presente en el texto humano.

## 0.0.30 — 2026-11-14

- Mejora la detección de Node y npm con preloads que escriben en la salida, sin
  alterar `NODE_OPTIONS`; las respuestas ambiguas bloquean la descarga.
- Añade una matriz reproducible de proyectos nuevos y existentes, con snapshots
  por etapa y resultados guardados en directorios temporales.

## 0.0.29 — 2026-11-14

- Ofrece `--raw` para separar la salida del script de los metadatos del kit,
  con los límites de instrumentación del entorno documentados.
- Aclara la preservación del índice en las consultas sin escritura de
  `git-commit`.

## 0.0.28 — 2026-11-14

- `--executar` encadena la preparación del runtime, el diagnóstico y la
  ejecución, con un plan de solo lectura y la opción de no instalar el runtime.
- Rechaza los destinos no válidos antes de preparar el entorno y reconoce el
  primer Node compatible en el PATH; documenta los límites de salida y
  aislamiento.

## 0.0.27 — 2026-11-14

- Aclara que desactivar los locks opcionales no garantiza la preservación de
  los bytes del índice Git y pide interrumpir las consultas sin un método
  seguro comprobado.
- Limita la garantía de la prueba de consultas a la fixture realmente
  ejercitada.

## 0.0.26 — 2026-11-14

- Conserva los bytes del índice en las consultas del gate para los casos
  admitidos y rechaza las configuraciones que no puede verificar con seguridad.
- Exige en `check-commit` la cobertura y la comparación de los archivos
  preparados; bloquea flags, nombres, modos y transformaciones no comprobados.
- Espera la decisión antes de editar documentos con contradicciones sin
  resolver.

## 0.0.25 — 2026-11-14

- Verifica la cobertura y el contenido revisado antes de un merge fast-forward;
  bloquea las situaciones que el gate no puede comprobar.
- Aclara la validación en el origen y la interrupción del merge cuando el gate
  falla.
- Amplía las pruebas de preservación en proyectos existentes y explica los
  límites del campo `preserved`. Los proyectos de ejemplo generados siguen
  siendo locales.

## 0.0.24 — 2026-11-14

- Conserva catálogos, configuración y bloques existentes sin propiedad
  comprobada, incluso al usar `--force` o la sincronización directa.
- Mantiene el estado coherente cuando la sincronización actualiza salidas
  administradas.
- Añade pruebas de colisión, archivos idénticos y preservación del índice Git.

## 0.0.23 — 2026-11-13

- Corrige la resolución de destinos inexistentes directamente bajo la raíz.
- Acepta los alias temporales de confianza de macOS y rechaza los destinos que
  atraviesan enlaces humanos, incluidos los indicados por variables de entorno.
- Orienta el roadmap y la spec antes de la configuración técnica y añade una
  verificación del estado antes de la implementación.
- Aplica la verificación también a los especialistas y orienta consultas Git
  que conservan los bytes del índice.

## 0.0.22 — 2026-11-13

- Descubrimiento de las skills de Codex sin duplicación, con una alternativa
  segura cuando la ruta principal está obstruida.
- La sincronización y la actualización concilian el estado sin sustituir
  recursos ni metadatos humanos.
- Los scripts reconocen rutas mediante alias y los ejemplos de madurez usan
  salidas aisladas.
- Pruebas ampliadas para combinaciones de clientes, proyectos existentes y
  preservación de Git.

## 0.0.21 — 2026-11-13

- Creación automática del tag de la versión tras aprobarse la matriz de CI.
- Publicación activada por la automatización, con protección contra colisiones
  de tags.

## 0.0.20 — 2026-11-13

- Actualización de la herramienta agent-browser compatible con su distribución
  actual.
- Indicaciones para consultar y recuperar versiones mediante los tags
  publicados.

## 0.0.19 — 2026-11-13

- Las carpetas de los clientes se ignoran localmente por defecto, con las
  excepciones del proyecto.
- El índice Git y los archivos ya rastreados permanecen intactos.

## 0.0.18 — 2026-11-13

- La sincronización conserva los recursos propios, las colisiones y los cambios
  humanos.
- La limpieza de recursos obsoletos exige propiedad comprobada.
- Comandos y efectos sobre archivos, índice y respaldos documentados.

## 0.0.17 — 2026-11-13

- La carpeta compartida de estado pasa a llamarse `.pbai4devs/state`.
- Las instalaciones existentes migran los datos sin alterar el índice ni el
  ignore.

## 0.0.16 — 2026-11-13

- Pruebas portables distribuidas entre jobs para Windows y macOS.
- Mejores diagnósticos de subprocesos y de la espera del CI en las releases.
- Instrucciones para recuperar el artefacto del intento correcto del CI.

## 0.0.15 — 2026-11-13

- Especialistas y skills para arquitectura, backend, frontend, QA y
  rendimiento.
- Revisión de código y validación adversarial basadas en evidencias.
- Delegación de tareas independientes con responsabilidades y límites claros.
- Preservación de archivos y configuraciones existentes cubierta por pruebas de
  integración.
- Permisos de solo lectura del revisor compatibles con OpenCode V2.
- Pruebas portables con concurrencia limitada y diagnóstico de fallos de la
  CLI.

## 0.0.14 — 2026-11-12

- El `.gitignore` de la raíz pertenece al proyecto y el kit no lo modifica.
- Las exclusiones locales quedan en Git y los conflictos se informan antes de
  la instalación.
- Los proyectos sin Git reciben indicaciones para activar la protección después
  de `git init`.
- La negación ambigua, los bloques antiguos y los artefactos rastreados reciben
  diagnóstico.

## 0.0.13 — 2026-11-12

- Protección de las cachés de agentes incluso con negaciones genéricas en
  `.gitignore`.
- Matriz de compatibilidad ampliada a los siete proyectos públicos solicitados.
- Dos ejemplos reproducibles con producto, diseño y tres specs probadas.

## 0.0.12 — 2026-11-12

- Las entradas y los recursos existentes reciben referencias en bloques propios
  del kit.
- El texto, los metadatos y los cambios humanos se conservan en las
  actualizaciones.
- Los comandos de Gemini reciben complementos dentro del prompt TOML.
- Los archivos mixtos no se quitan del índice ni se ignoran como si fueran del
  kit.
- Título principal del README: Pathbit AI - AgentDevKit.

## 0.0.11 — 2026-11-12

- Skills de seguridad incluidas en las instalaciones, con revisión y corrección
  guiadas.
- Agentes, comandos y reglas conectados en flujos de entrega y auditoría.
- Gitleaks, OSV-Scanner y Opengrep locales, con versiones y hashes revisados.
- Auditoría offline y preparación explícita de bases de datos, sin cuenta de
  análisis externo.
- Informes redactados, pruebas reales de los escáneres y preservación de los
  recursos propios.
- Selección de herramientas y skills con licencias, fuentes y límites
  documentados.

## 0.0.10 — 2026-11-12

- El mismo paquete publicado en npm y GitHub Packages, con versión y bytes
  iguales.
- Instalación vía npx desde los dos registries, con credenciales aisladas por
  destino.
- Guías de requisitos previos para Windows, macOS y Linux, incluidos Node y
  npm.
- README, wiki y notas de release con las dos vías de instalación.
- Diagnóstico de mapeos antiguos de registry sin borrar configuraciones.

## 0.0.9 — 2026-11-12

- Los enlaces y las configuraciones humanas se conservan al instalar los
  agentes.
- El kit no sobrescribe las colisiones con recursos nativos propios.
- La sincronización mantiene los recursos humanos, incluso con `--force`.
- Las rutas conservadas se informan sin registrar una propiedad indebida.
- La matriz OSS verifica los agentes preexistentes y la sincronización
  independiente.
- El inventario y el flujo documental exigen lectura y complementos sin
  sustitución.
- Los ejercicios de documentación cubren proyectos reales y un proyecto vacío.

## 0.0.8 — 2026-11-11

- Preservación de archivos humanos que parecen referencias generadas.
- Conflictos de ignore rechazados antes de escribir y rollback revisado.
- Permisos mantenidos al actualizar, respaldar y restaurar archivos.
- Rutas simbólicas de herramientas bloqueadas antes de escribir fuera.
- Argumentos de las herramientas conservados después de `--`; ayuda sin un
  proyecto válido.
- Verificación de artefactos con nombres propios, archivos y reglas anidadas.

## 0.0.7 — 2026-11-11

- Artefactos de pruebas y carpetas temporales protegidos en proyectos
  existentes.
- Las reglas locales respetan el alcance del proyecto y las excepciones del
  usuario.
- Prueba opcional (opt-in) en clones reales, con commits fijos y comparación de
  archivos.
- Informe explícito de los bloqueos por enlaces simbólicos preexistentes.

## 0.0.6 — 2026-11-11

- Metadatos npm con autoría de PathBit, palabras clave y licencia MIT.
- README público sin frontmatter, con enlaces absolutos a GitHub.
- Licencia canónica instalada en el hub, conservando la licencia del
  consumidor.
- Verificación de versión estable, consumo anónimo y actualización del router.

## 0.0.5 — 2026-11-11

- Documentación organizada en guías, producto y mantenimiento, con índices
  propios.
- La instalación y los siguientes pasos usan el paquete con nombre del npm
  público, sin login.
- Las notas y las guías apuntan al registry y a su página de versiones.
- La publicación verifica la instalación, el diagnóstico y la sincronización
  sin autenticación.
- La publicación prioriza el secret `NPMJS_TOKEN`; sin token, usa OIDC.

## 0.0.4 — 2026-11-11

- Código en `src/`, pruebas en `tests/` y publicación en `scripts/release/`.
- Ejemplos completos en `examples/generated/`, con una guía versionada y
  comandos.
- Preparación de los ejemplos sin depender de carpetas generadas en la raíz.
- Informes de los ejemplos actualizados, sin reutilizar resultados antiguos.
- Guía rápida de desarrollo y automatizaciones npm para verificar y empaquetar.
- Se mantiene la compatibilidad de instalación, actualización y publicación.

## Distribución en GitHub Packages

- Paquete único `@pathbit/agentdevkit`, instalable desde el registry con npx.
- Publicación del artefacto verificado y reanudación para tags existentes.
- Documentación sobre autenticación y acceso a los paquetes.

## 0.0.3 — 2026-11-11

- Fuentes del producto, pruebas y automatizaciones concentradas en
  `.pbai4devs`.
- Salidas de los agentes y preferencias locales fuera del control de versiones.
- Layouts de clientes declarativos y entradas generadas que preservan el
  contenido humano.
- Bootstrap en JavaScript y uso de npx mantenido, sin scripts de shell propios.
- CI dividido por responsabilidad y release que reutiliza el artifact aprobado.

## 0.0.2 — 2026-11-11

- Selección persistente de agentes en la instalación y en el comando `agents`.
- Instalación y sincronización limitadas a los clientes elegidos y sus
  dependencias.
- Eliminación de las referencias desmarcadas, conservando los archivos propios.
- Paquetes verificados como artifacts del CI y generación manual desde Actions.
- Las releases reutilizan el paquete probado, con verificación de checksum.
- Formularios de errores y mejoras y plantilla de pull request.
- Wiki organizada por tarea: instalación, CLI, flujo, recursos y recuperación.
- Guías de herramientas, pruebas, arquitectura, contribución y releases.

## 0.0.1 — 2026-11-11

- Extracción de las fuentes compartidas al repositorio AgentDevKit.
- Fuente `.pbai4devs` con skills, reglas, comandos, plantillas y pruebas.
- Documentación inicial en portugués, con entradas en inglés y español.
- CLI para instalar, actualizar, diagnosticar e indicar los siguientes pasos.
- Pruebas de distribución para conservar los proyectos y excluir los artefactos
  locales.

Los resultados de validación quedan en informes ignorados y en el CI, separados
de este registro de las funcionalidades entregadas.

[reading-en]: ../../CHANGELOG.md
[reading-pt]: ../pt-BR/CHANGELOG.md
[reading-es]: CHANGELOG.md
