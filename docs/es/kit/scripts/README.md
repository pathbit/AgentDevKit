---
description: Selección y uso de las automatizaciones compartidas.
language: es
---

# Scripts

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Requisito previo: [Node.js 24+ con npm](https://nodejs.org/en/download),
preferiblemente una versión LTS. Las automatizaciones del kit usan `.mjs` y el
mismo comando en macOS, Linux y Windows. Bun no forma parte del contrato
validado.
Versiona los scripts y las pruebas; guarda los resultados en `.agent-tests/`
solo si el proyecto la ignora, o usa una carpeta temporal fuera del repositorio.
Prepara las herramientas locales con `prepare-tools`, sin instalaciones
globales.
El runtime de la aplicación se decidirá en el design doc; este requisito es de
los agentes.
Con Node 18+, el [bootstrap de JavaScript](prepare-tools/BOOTSTRAP.md)
prepara Node 24+ con `--runtime-only`, o encadena preparación, diagnóstico y
selección con [`--execute`](run-script/README.md).
Sin Node/npm, el agente primero lo instala mediante el sistema operativo.
El kit no tiene lanzadores `.sh` ni `.ps1`.

En la raíz del repositorio, usa la ruta del script para inspeccionar el
entorno:

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe
```

En el diagnóstico, `docker.daemonStatus` y `docker.composeStatus` son
`available`, `unverified`, `not-found` (ejecutable ausente del PATH) o
`not-requested` (ejecutable encontrado, pero sondeo desactivado).
Una consulta fallida no prueba que el servicio esté detenido. La consulta usa el
contexto de Docker configurado, que puede ser remoto. Para no llamar a Docker,
usa `--no-docker-probe` con el script de diagnóstico. Los campos booleanos
anteriores se mantienen por compatibilidad.

| Nombre | Finalidad |
| --- | --- |
| `diagnose-environment` | Runtimes, paquetes y navegadores disponibles |
| `inspect-project` | Detecta manifiestos, comandos y estructura |
| `gather-spec-context` | Lee los documentos configurados para una spec |
| `check-configuration` | Comprueba el estado antes de implementar código |
| `prepare-tools` | Instala/actualiza herramientas locales |
| `manage-external-skills` | Instalación, comprobación y lectura de skills locales seleccionadas |
| `audit-security` | Escáneres sin conexión, bases locales e informes con datos sensibles ocultos |
| `review-delivery` | Comprueba la documentación, la revisión y la prueba del cambio |
| `sync-agents` | Actualiza las referencias; `--check` solo verifica |
| `check-resources` | Estructura Markdown, enlaces y espejos |
| `test-infrastructure` | Ejecuta con Node los archivos `tests/TEST.mjs` de los scripts |
| `test-maturity` | Ejecuta escenarios temporales fuera de Git |
| `test-browser` | Escenarios mediante el conector de Playwright; consulta la [referencia](test-browser/REFERENCE.md) |

## Script de infraestructura

`test-infrastructure` escribe cada ejecución en una carpeta nueva dentro de
`.agent-tests/infrastructure/` y muestra la ruta del informe. Usa la ruta
mostrada. Los registros e informes anteriores se conservan; se rechazan los
enlaces simbólicos en los directorios de salida y en el descubrimiento de
suites. Una entrada simbólica en `scripts` también detiene el descubrimiento
cuando no es una suite. El informe usa `partial` cuando hay pruebas omitidas,
pendientes o no observables; en ese caso el comando devuelve un error para que
una prueba incompleta no pase por completa. El informe identifica las pruebas
omitidas por nombre, archivo relativo y motivo, e indica cuándo falta la
justificación. Una omisión por motivos de plataforma deja la suite como parcial
en el script instalado. El flujo de release del repositorio solo acepta los
casos listados que están cubiertos en la plataforma correspondiente de la
matriz. En macOS, una ACL que aparezca listada o que no se pueda verificar en el
directorio de salida detiene la ejecución antes de escribir. Estas
comprobaciones no aíslan las pruebas ni garantizan la contención frente a
sustituciones simultáneas de rutas o ACL no detectadas.

## Herramientas locales

Cada [herramienta](../tools/README.md) tiene un `TOOL.json` y un `SCRIPT.mjs`,
con las acciones `install`, `update`, `check`, `info` y `run`.
Estos scripts delegan en el mismo instalador; las descargas quedan en `.local/`.
`prepare-tools setup` instala y comprueba las CLI compatibles de la selección
general. Las herramientas con `optIn: true` exigen el ID o el grupo explícito,
como en `setup workflow`.
Para un grupo, usa `setup base`, `install base` o `update base`;
`check base` no instala ni busca versiones nuevas.
En la CLI, `plugins list` y `plugins info <id>` consultan los catálogos.
`plugins install <id>` y `plugins check <id>` delegan en los gestores del hub
instalado y trabajan con una entrada cada vez.

El selector acepta un nombre o una ruta JavaScript, pasa los argumentos tal cual
y conserva el código de salida. Los nombres cortos se buscan primero en la raíz
del proyecto. Para llamar a una automatización del kit, usa la ruta explícita
dentro de `.pbai4devs/scripts/`. Un fallo termina la ejecución con el mismo
código.
`playwright-mcp` requiere el conector: su `SCRIPT.js` es código para una página,
no un programa Node. Las automatizaciones nuevas usan `.mjs`; `.bun` no es
necesario.
Las pruebas de tus scripts van en `<nombre>/tests/`; las del kit no se instalan.
Comprueba que las carpetas de resultados y capturas estén ignoradas. Los
scripts, las plantillas y las herramientas no tienen copias en los agentes.

Las disposiciones vienen de `templates/clients/ADAPTERS.json`, en el hub. El
manifiesto local `mirrors.conf` se genera a partir de esa fuente. Los metadatos
nativos están junto a los recursos, como front matter YAML sin cuerpo. Las rutas
son relativas a la raíz.
Solo los cuatro archivos principales son fuentes; no registres documentos.
Usa `gitignore|folder` para registrar carpetas como `.vscode`; la fila no crea
un `.gitignore` para el cliente.

`sync-agents --force` no autoriza a reemplazar contenido humano. Las copias de
seguridad locales pueden quedar en `.agent-tests/`; revísalas antes de
restaurarlas.
`--check` no cambia archivos.
El sincronizador también genera a partir de las fuentes el catálogo completo y
los índices auxiliares. Los helpers y las pruebas figuran como apoyo, sin
presentarse como comandos propios.
Los archivos ignore existentes, el índice y la configuración de Git se
conservan; comprueba la visibilidad de los archivos derivados antes de
añadirlos. El estado y los índices son locales.
Los ejemplos de madurez usan copias locales, sin descargas ni estado personal.

[reading-en]: ../../../../.pbai4devs/scripts/README.md
[reading-pt]: ../../../pt-BR/kit/scripts/README.md
[reading-es]: README.md
