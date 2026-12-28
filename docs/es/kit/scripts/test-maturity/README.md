---
description: Proyectos copiados para probar los flujos en distintos niveles de madurez.
language: es
---

# Probar la madurez

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Requiere Node.js 24+ y Git. En la raíz del repositorio:

```sh
npm run examples
npm run test:examples
node .pbai4devs/scripts/test-maturity/SCRIPT.mjs run
node .pbai4devs/scripts/test-maturity/SCRIPT.mjs run --case legacy
```

`prepare` solo genera las copias; `run` las genera y las ejecuta. Cada
ejecución crea una nueva carpeta exclusiva en el directorio temporal del sistema
y muestra su ruta en la consola. Por defecto hay ocho escenarios: agentes,
descubrimiento, planificación, aplicación inicial, aplicación configurada,
mantenimiento, heredado y un monorepo cuyas rutas tienen espacios y acentos.
Usa `--case` para ejecutar solo uno.

Los comandos npm del checkout pasan `--source-only`. Este modo usa
`npm pack --dry-run` sin conexión, con los scripts desactivados, para listar las
fuentes publicables del hub. La copia empieza sin el manifiesto, los índices, la
selección local, los espejos ni los archivos de entrada del checkout. El informe
marca `sourceMode: "package-source"`.

Cuando ejecutas directamente el script instalado, el modo predeterminado es
`"project"`. Usa el manifiesto o la selección guardada en el proyecto y copia
los archivos de entrada locales con las comprobaciones que se describen abajo.
Una ruta antigua hacia `.gemini` impide que se ejecute el sincronizador de la
copia. Revisa la configuración antes de probar esa disposición.

El harness copia recursos y ajustes reales; excluye los paquetes, las cachés,
los logs, los resultados de pruebas, las carpetas de Playwright y las temporales
(sin distinguir mayúsculas y minúsculas), `.git` y los nombres conocidos de
credenciales y overrides locales. No hace un análisis semántico de secretos. Usa
`--output <ruta-nueva>` para elegir otra carpeta que aún no exista y cuyo
directorio padre sí exista. Dentro del árbol de origen, `tmp/`, `temp/`,
`.agent-tests/` o `examples/generated/` solo se aceptan cuando Git confirma que
están ignoradas y el índice no tiene archivos bajo el destino. Fuera del árbol
de origen, usa una carpeta que no esté en ningún repositorio. Si el directorio
temporal predeterminado está dentro de Git o no se puede consultar Git, la
ejecución falla antes de copiar. El destino debe ser nuevo; las ejecuciones y
los proyectos anteriores no se reemplazan ni se eliminan. Cada ejemplo recibe un
repositorio Git local, sin commits y sin cambiar la identidad. El directorio
generado contiene su propio archivo ignore como protección adicional. Si la
preparación falla, el índice de la nueva ejecución queda en `preparing`. Los
procesos de los escenarios no heredan las variables `GIT_*` del usuario; así el
Git del ejemplo no usa otro directorio ni otro índice indicado por el entorno.
fsmonitor está desactivado en las consultas y los procesos de los escenarios,
sin cambiar la configuración de Git del usuario.
Para una salida local, la consulta respeta la configuración ignore efectiva,
pero rechaza las variables que seleccionen otro repositorio o índice. Se examina
el índice completo: los nombres Unicode o especiales potencialmente equivalentes
bloquean la salida cuando no se puede probar que son distintos, también en
sistemas de archivos con reglas desconocidas. Esto puede bloquear nombres que
serían distintos; en ese caso usa la salida temporal predeterminada. Los índices
cuya respuesta supere 64 MiB también se rechazan en lugar de suponer que no hay
conflictos.
En la API, `prepareExamples({ initializeGit: false })` también funciona sin Git
para una salida fuera del árbol de origen: en ese caso la comprobación usa solo
los marcadores `.git` y la estructura de repositorio bare en los directorios
ancestros. Si las variables `GIT_DIR` y `GIT_WORK_TREE` están definidas, la
ejecución falla; el usuario puede seguir apuntando comandos de Git directamente
a cualquier carpeta. Elige una carpeta temporal privada fuera de cualquier
repositorio. La salida dentro del árbol de origen sigue requiriendo Git para
probar el ignore y consultar el índice.
El generador comprueba los enlaces, la ausencia de Git y la identidad de la
salida antes y después de los pasos, pero esto no es una protección atómica. Un
proceso simultáneo con permiso para mover directorios o inicializar Git en la
salida aún puede redirigir una escritura o ponerla bajo control de versiones
entre comprobaciones. En una salida local, cambiar las reglas ignore o ejecutar
`git add -f` también puede versionar los ejemplos. Usa un área temporal privada
sin acceso simultáneo; la carpeta se crea con el modo 0700 cuando el SO lo
admite.
Se copian el hub `.pbai4devs` y los clientes registrados. El manifiesto local
tiene prioridad. Sin él, las plantillas respetan la selección guardada.
Un estado heredado sin selección mantiene la opción `all`. Sin manifiesto ni
estado, la copia funciona solo con el hub. `.vscode` requiere registro.
Los archivos de entrada `AGENTS.md`, `CLAUDE.md` y `GEMINI.md` normales que
haya en el origen se copian a la raíz. Cuando uno de ellos es un enlace
simbólico, la copia no sigue su destino: omite el archivo de entrada original y
registra su nombre en `omittedEntrypoints`, en el informe. La preparación de la
fixture puede generar después su propio archivo de entrada.
Las plantillas solo reemplazan los archivos de entrada que tengan bloques
gestionados válidos; los propios o editados se conservan. Sin estado de
instalación, los archivos de entrada existentes se copian sin suponer que sean
del kit.
Las pruebas resuelven cada referencia según el formato declarado del cliente y
del recurso.

Las copias guardan los catálogos originales en
`.agent-tests/test-maturity/original-catalogs/` y generan catálogos operativos
nuevos, sin cambiar los archivos de origen.
Los archivos de origen que la fixture reemplaza quedan en `original-files/`, en
esa misma carpeta. El informe identifica cada copia: el escenario no es una
prueba del proyecto original en su sitio.
Las copias no incluyen el código del producto en `bin/`, `src/`, `scripts/` ni
`tests/`, ni esas carpetas en su antigua ubicación dentro del hub.
Ejecutan sincronización, reparación, idempotencia, comprobación de recursos,
diagnóstico, inspección y gates negativos y positivos. Con clientes
seleccionados, la prueba de reparación elimina de la copia un espejo gestionado.
Si la selección es solo el hub, elimina el catálogo `.pbai4devs/catalog.json`.
En ambos casos confirma que `--check` detecta la ausencia, restaura los bytes
originales y repite la comprobación.
El campo `syncRepair` del informe identifica el archivo reparado y su log.
En dos casos, crear, editar, renombrar, eliminar y conservar índices
modificados ejercitan el ciclo completo.
Las aplicaciones ejecutan pruebas HTTP reales en puertos efímeros, que se
cierran al final. Los casos heredado y monorepo conservan sus archivos.
Las herramientas copiadas no tienen descargas: se espera que el check negativo
ocurra.

El gate positivo simula el dictamen de la revisión para probar su contrato; no
representa una revisión humana. Los estados de aprobación son datos sintéticos.
Ninguna prueba certifica producción, Docker, la interfaz visual ni otro sistema
operativo.

El índice y el informe están en `README.md` y `REPORT.json`, en la carpeta
indicada.
Los logs y las pruebas están en `.agent-tests/` dentro de cada ejemplo, todos
ignorados.
Cada fixture crea `.agent-tests/.gitignore` para proteger estos artefactos sin
cambiar el `.gitignore` copiado del proyecto.

[reading-en]: ../../../../../.pbai4devs/scripts/test-maturity/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/test-maturity/README.md
[reading-es]: README.md
