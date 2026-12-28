---
description: Instalación, actualización y ejecución de herramientas locales.
language: es
---

# Preparar herramientas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El [catálogo](../../tools/README.md) se descubre a partir de los archivos
`TOOL.json`.

## Primer uso

Pide al agente `install-tools`. Sigue la
[preparación automática](BOOTSTRAP.md): comprueba Node/npm, instala el runtime
local cuando hace falta y continúa por su cuenta hasta validar las herramientas.
El lanzador JavaScript acepta Node 18+ y prepara Node 24+ en local.
Sin Node/npm, el agente usa el gestor de paquetes del SO antes de ejecutar el
kit. No hay ningún cambio permanente en PATH ni scripts de Bash o PowerShell.

Si ya tienes disponible Node 24+ con npm, también puedes ejecutarlo
directamente:

```sh
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup
```

`setup` reutiliza las instalaciones sanas y ejecuta `check` para cada
herramienta. Acepta `base`, un grupo o un nombre; sin selección, usa `all`.
Las incompatibilidades de la selección general se notifican como no aplicables;
pedir una de ellas por su nombre falla. Los fallos de instalación y
verificación se notifican y devuelven el código 1.
Una llamada que el script no puede interpretar (acción desconocida, nombre
ausente o un argumento de más) devuelve el código 64 sin ejecutar nada; a través
de la CLI, `tools` responde `E_ARGS` con el código 2. `run <nombre>` devuelve el
código de la herramienta.
La selección `all` omite las herramientas con `optIn: true`. Usa
`setup workflow` para preparar el grupo opcional, o `install <nombre>` para un
elemento.
Sin un npm que funcione, la preparación se detiene antes de cambiar las
herramientas.
Cuando muevas el hub, conserva sus carpetas `.local` y `.cache`; `setup`
reutiliza los paquetes y crea los lanzadores locales que falten con imports
relativos. Si un archivo con contenido distinto ocupa el destino, la acción
informa de la ruta y conserva el archivo.

## Operaciones individuales

Con un runtime disponible, ejecuta la acción directamente. Si falta, usa
`node .pbai4devs/scripts/prepare-tools/BOOTSTRAP.mjs --runtime-only`
y reutiliza la ruta devuelta; este modo no instala herramientas.

En la raíz del repositorio:

```sh
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs list
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs install skills
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs update base
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs check all
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs unlock skills
```

`info <nombre>` muestra la configuración y el estado. `check <nombre>` sondea la
instalación existente, y `run <nombre> [argumentos]` llama a la herramienta.
Sin una acción, se muestra la ayuda. Cada herramienta tiene un único punto de
entrada `SCRIPT.mjs`, que se ejecuta con Node en cualquier sistema.
En la CLI del kit instalado, `plugins install <id>` y `plugins check <id>`
también usan este gestor, una herramienta cada vez.

`unlock <nombre>` solo recupera un lock local cuyo PID esté comprobadamente
muerto. Los locks activos, los de otro host y los que no tienen metadatos
verificables se conservan. No acepta grupos. Un lock inexistente no crea
archivos.

El requisito común es Node.js 24+ con npm. El gestor usa el Node actual. Los
paquetes npm vienen del registro oficial, con los scripts de instalación
desactivados. Los escáneres nativos usan assets oficiales de GitHub con una
versión y un SHA-256 revisados. `update` sigue `latest` en npm y el pin del
catálogo en los escáneres nativos. Las dos vías comprueban la integridad antes
de ejecutar.
Los permisos de binarios POSIX se aplican solo a las rutas declaradas en
`executables` de `TOOL.json`, antes del probe.
Las actualizaciones usan staging y conservan la versión anterior si fallan.
Los lanzadores locales rechazan directorios y archivos simbólicos antes de
escribir.
La preparación valida las CLI. El navegador, los permisos de escritorio y FFmpeg
dependen de la tarea; la preparación no inicia aplicaciones ni concede permisos
automáticamente.
En el grupo `security`, la base de OSV también va aparte de la CLI. Usa el
comando [prepare-security](../../commands/prepare-security/COMMAND.md) para
guiar la instalación, la actualización explícita de datos y el análisis sin
conexión.

[reading-en]: ../../../../../.pbai4devs/scripts/prepare-tools/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/prepare-tools/README.md
[reading-es]: README.md
