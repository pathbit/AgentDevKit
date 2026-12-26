---
description: "Instalación de AgentDevKit y generación local de los agentes."
language: es
---

# Instalación

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

El paquete trae el generador y las fuentes compartidas. La instalación prepara
`.pbai4devs` y crea solo las referencias de los agentes elegidos.

## Requisitos previos

Requiere [Node.js 24+ con npm y npx](prerequisites.md) en Windows, macOS o
Linux; Git es opcional. Node.js solo sirve a la CLI: la aplicación sigue usando
su propio runtime y sus propias herramientas.

## Instalar

### npm público

El
[paquete público en npmjs](https://www.npmjs.com/package/@pathbit/agentdevkit)
es la vía principal y funciona sin cuenta. En la carpeta del proyecto, usa
`@latest` para la versión más reciente o cambia `<versión>` por el número
publicado para repetir la misma instalación.

```console
npx @pathbit/agentdevkit@latest init
npx @pathbit/agentdevkit@<versión> init
```

Si npm pide confirmación para descargar el paquete, confirma para continuar.

En el menú, las flechas navegan, **Espacio** marca, **Enter** confirma y **Esc**
cancela. Para cambiar la selección después, ejecuta
`npx @pathbit/agentdevkit agents --select`.

El kit no instala las herramientas de la aplicación ni los clientes de código
durante `init`.

### pnpm, Yarn y Bun

Si ya usas otro gestor, el comando equivalente ejecuta el mismo paquete de npmjs
sin añadirlo a las dependencias del proyecto:

| Gestor | Comando |
| --- | --- |
| [pnpm][pnpm-install] | `pnpm dlx @pathbit/agentdevkit@latest init` |
| [Yarn moderno][yarn-install] | `yarn dlx @pathbit/agentdevkit@latest init` |
| [Bun][bun-install] | `bun x @pathbit/agentdevkit@latest init` |

Yarn Classic (1.x) no tiene `dlx`. Para fijar la versión, cambia `@latest` por
`@<versión>`; para comprobarla, cambia `init` por `--version`. Usa el mismo
prefijo del gestor en los comandos de verificación. Para generar JSON con Yarn,
usa `--json` en la CLI y `-q` después de `dlx`. Con una política de edad mínima
en el gestor ([pnpm][pnpm-age], [Yarn][yarn-age]), una versión recién publicada
puede no resolverse: espera o usa `npx`.

### Tarball de la release o código de `main`

La primera línea usa el archivo `.tgz` de una
[versión publicada](https://github.com/pathbit/AgentDevKit/releases/latest);
cambia `<versión>` por su número. La segunda ejecuta la versión en desarrollo de
la rama `main` y requiere [Git instalado](https://git-scm.com/install/). Los
comandos que el kit sugiere citan el paquete publicado con el mismo número de
versión; en `main`, ejecútalos con el mismo prefijo `git+https`.

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<versión>/agentdevkit-<versión>.tgz init --lang es
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang es
```

<!-- markdownlint-enable MD013 -->

npm 12 o posterior exige `--allow-remote=root` y `--allow-git=root` para estos
orígenes. Con npm 11 o anterior, omite las dos opciones.
[Opciones oficiales de npm](https://docs.npmjs.com/cli/v12/commands/npm-install/#allow-remote)

El mismo paquete también está en GitHub Packages, que exige un token para
descargar; consulta
[cómo instalar desde allí](../../maintainers/packages.md#instalar-pelo-github-packages)
(en portugués).

### Opciones y verificación

En el primer uso interactivo, `init` pregunta el idioma y los agentes que
falten; en terminales sin soporte de menú, escribe los IDs separados por
comas. `--json`, `--yes`, `--dry-run` o la ausencia de terminal
interactiva evitan las preguntas: valen las opciones explícitas, luego la
selección guardada y, por último, `none`, que prepara solo las instrucciones
compartidas y `AGENTS.md`. `--purpose` es opcional y solo cambia el siguiente
paso indicado. `--agents all` selecciona todos los clientes activos;
consulta la [lista de clientes][clients] y las demás opciones en la
[CLI](cli.md).

Al terminar `init`, comprueba que `AGENTS.md` y la carpeta `.pbai4devs` existen
en la raíz del proyecto. Ejecuta el diagnóstico con la misma versión que
instalaste. Este ejemplo usa `@latest`, como el inicio rápido.

```console
npx @pathbit/agentdevkit@latest --version
npx @pathbit/agentdevkit@latest doctor
```

En un proyecto con Git, ejecuta también
`npx @pathbit/agentdevkit@latest sync --check`. La verificación debe indicar que
las referencias de los clientes elegidos están sincronizadas. Sin Git, `doctor`
termina y avisa de que la comprobación de los archivos visibles en Git queda
para después de inicializarlo. [Diagnóstico y sincronización][diagnostics]

Consulta `npx @pathbit/agentdevkit@latest next` para retomar el trabajo según el
objetivo del proyecto y la [guía de plugins](plugins.md) para preparar
herramientas.

### Simular en un proyecto existente

En la raíz del proyecto, usa el mismo idioma y el mismo cliente en la simulación
y en la aplicación. En este ejemplo, el cliente es Codex:

```console
npx @pathbit/agentdevkit init --lang es --agents codex --dry-run
```

El plan lista cambios y conflictos. Añade `--json` para consultar la lista
completa y los motivos de preservación. Después de la revisión, ejecuta el mismo
`init` sin `--dry-run`. Para instalar solo las instrucciones compartidas, usa
`--agents none` en los dos comandos. Si el kit ya está instalado, simula
[`update`](#actualizar-y-elegir-agentes). En un monorepo, elige la raíz donde el
equipo mantiene las instrucciones y abre el agente en ese mismo directorio.

### Usar el hub solo en el checkout local

Usa `init --local` cuando quieras mantener el hub `.pbai4devs` en tu checkout.
El kit escribe la regla en `.pbai4devs/.gitignore`. Esto también ayuda cuando un
validador del proyecto usa el listado de Git para seleccionar sus propios
archivos. En la carpeta del proyecto, simula la instalación.

```console
npx @pathbit/agentdevkit init --local --agents none --lang es --dry-run
```

Revisa el plan y repite el comando sin `--dry-run`. El mismo `init --local`
activa el modo en una instalación existente. Usa `doctor` y `sync --check` en la
misma carpeta para comprobar el resultado. `update` y `sync` conservan la
elección guardada.

La regla vale para archivos aún no rastreados dentro de `.pbai4devs`; lo que ya
está rastreado sigue rastreado. `AGENTS.md`, los archivos de los clientes y los
artefactos de prueba dependen de las reglas del proyecto.

## Lo que queda en el proyecto

| Contenido | Tratamiento |
| --- | --- |
| `.pbai4devs` con recursos y plantillas | Fuente compartida del kit. |
| Recursos en los clientes | Referencias locales; pueden aparecer en Git. |
| Entradas de la raíz creadas por el kit | Archivos locales generados. |
| `README.md` en la raíz | Uno mínimo, creado solo cuando el proyecto no tiene. |
| Índices, manifiesto y selección | Derivados locales; comprueba el ignore del kit. |
| Archivos humanos | Comprueba el plan y los límites indicados abajo. |
| Descargas y resultados de pruebas | Locales; comprueba las reglas del proyecto. |
| `.pbai4devs/LICENSE` | Licencia MIT del kit, copiada del paquete. |

Las actualizaciones conservan las ACL y los atributos extendidos que admite la
copia nativa de la plataforma; los casos en que se bloquea el cambio están en
[garantías y límites](../../maintainers/limits.md#acls-e-atributos-estendidos)
(en portugués).

El generador completo permanece en el paquete npm. No copia `bin/`, `src/`,
`scripts/release/` ni las pruebas del producto al proyecto de destino.
Instalar el kit no inicia una aplicación ni instala todas las herramientas.
`init`, `sync` y `update` guardan los datos de recuperación en
`.pbai4devs/.local/` y no crean la carpeta `.agent-tests/`. La
licencia existente en la raíz del proyecto no se sustituye. La copia del hub
identifica la licencia de los recursos de AgentDevKit, sin redefinir la del
proyecto.

## Git

El ignore de `.pbai4devs` controla solo su propio árbol. El kit conserva la
configuración de Git, el índice y las reglas de ignore del proyecto. Las
referencias, los resultados y los archivos privados pueden aparecer en Git.
Antes de añadirlos, comprueba el estado y ajusta las reglas del proyecto.

Ignorar no quita archivos ya rastreados; el equipo decide cómo ajustar el
rastreo. `--dry-run` y `sync --check` no modifican el índice. `doctor` y
`sync --check` también señalan credenciales visibles y artefactos ya rastreados.

## Recrear los agentes a partir de Git

Después de instalar el kit, crea `.pbai4devs/project.json` para registrar los
clientes y el idioma del equipo. Este ejemplo usa Codex y Claude.

```json
{"schemaVersion": 1, "language": "es", "clients": ["codex", "claude"]}
```

Versiona el hub y este archivo. Usa las reglas de ignore del proyecto para
mantener locales las carpetas generadas para los clientes. Si ya hay un
`AGENTS.md` o `CLAUDE.md` del equipo, conserva el archivo y añade un enlace a
`.pbai4devs/INSTRUCTIONS.md`.

Después de clonar, ejecuta en la raíz, con [Node.js 24+](prerequisites.md), el
comando siguiente. Usa las fuentes del propio repositorio y no necesita acceso a
npm.

```console
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs
node .pbai4devs/scripts/sincronizar-agentes/SCRIPT.mjs --check
```

Estos comandos recrean las referencias, pero no guardan el estado local. Hasta
ejecutar `npx @pathbit/agentdevkit sync` una vez, `doctor` y `sync --check`
terminan con código 1 e indican `missing: .pbai4devs/state/agentdevkit.json`.
Con `project.json` en el repositorio, cambia clientes e idioma editando ese
archivo y ejecutando `sync`: `agents add`, `agents remove`, `agents --select` y
`lang <idioma>` responden `E_PROJECT_CONFIG`.

Para actualizar las fuentes distribuidas por el kit y volver a aplicar la
selección, comprueba el plan y ejecuta la actualización con una versión que
reconozca `project.json`.

```console
npx --yes @pathbit/agentdevkit@latest update --dry-run
npx --yes @pathbit/agentdevkit@latest update
```

Con `.pbai4devs/source-lock.json` en el repositorio, el kit usa los hashes de
ese archivo para saber qué puede actualizar; versiona el hub y el lock después
de revisar el diff.

## Actualizar y elegir agentes

Usa la versión deseada del paquete para planificar y aplicar la actualización.
Por ejemplo, para usar la versión marcada como `latest` en npm:

```console
npx @pathbit/agentdevkit@latest update --dry-run --json
```

Revisa `plan`, `conflicts` y `preserved`. Después de la revisión, aplica el plan
con la versión indicada en el campo `version` de la respuesta JSON. En el
comando siguiente, sustituye `VERSIÓN` por el número mostrado:

```text
npx @pathbit/agentdevkit@VERSIÓN update
```

Usa `doctor` y, con Git, `sync --check` después de la actualización.

La selección guardada sigue siendo válida. Para ajustarla, consulta `agents` y
luego usa `agents add cursor` para añadir o `agents remove cursor` para retirar
solo ese cliente. `agents codex,claude` sustituye la lista completa y
`agents none` mantiene solo los recursos compartidos. Los cambios de selección
aceptan `--dry-run`.

`sync` usa las fuentes ya instaladas y no descarga otra versión. Consulta todos
los comandos en la [referencia de la CLI](cli.md) y el código `E_UPGRADE` en la
[solución de problemas](troubleshooting.md).

Para actualizar instalaciones con carpetas antiguas de Antigravity, Kimi o
Gemini CLI, consulta la [migración de clientes][migracao].

## Preservación de archivos

Las skills y otros recursos propios pueden coexistir con los del kit. Un nombre
igual no demuestra propiedad: el contenido humano y los archivos adicionales no
deben descartarse para reconstruir referencias. Las eliminaciones automáticas se
limitan a archivos obsoletos cuya propiedad pueda comprobarse. `--force` no
autoriza a sustituir contenido propio; los respaldos quedan en
`.pbai4devs/.local/` y deben revisarse cuando haya una reparación administrada.

En entradas como `AGENTS.md` o `CLAUDE.md` y en recursos nativos compatibles, el
kit puede añadir una referencia delimitada:

```markdown
<!-- BEGIN AGENTDEVKIT -->
Lee y sigue [origen](ruta/a/.pbai4devs/recurso.md).
<!-- END AGENTDEVKIT -->
```

El texto y el frontmatter humanos permanecen, y repetir la operación no duplica
el bloque: edita tus instrucciones fuera de él. Un archivo que no pueda recibir
el bloque se conserva y se informa. Los enlaces simbólicos preexistentes se
conservan sin atravesarlos y nunca pasan a pertenecer al kit; `--force` no los
sustituye ni borra instrucciones humanas para reconstruir una referencia. El
campo `preserved` lista lo que encontró la planificación; la ausencia de una
ruta no prueba que se haya verificado o conservado. Si una actualización falla,
sigue el
[procedimiento de recuperación](troubleshooting.md#retomar-después-de-una-interrupción)
antes de retomar. Los casos límite están en
[garantías y límites](../../maintainers/limits.md#arquivos-humanos-blocos-e-links)
(en portugués).

El [flujo de trabajo](workflow.md) orienta la siguiente etapa del proyecto. Si
hay un error, consulta la [solución de problemas](troubleshooting.md).

[Wiki](../README.md) · [Spec de seguridad][spec] (en portugués)

[clients]: ../../../.pbai4devs/COMPATIBILIDADE.md
[diagnostics]: cli.md#diagn%C3%B3stico-y-sincronizaci%C3%B3n
[migracao]: ../../../.pbai4devs/COMPATIBILIDADE.md#migrar-pastas-legadas
[spec]: ../../specs/security-ecosystem/SPEC.md

[pnpm-install]: https://pnpm.io/installation
[yarn-install]: https://yarnpkg.com/getting-started/install
[pnpm-age]: https://pnpm.io/settings/dependency-resolution#minimumreleaseage
[yarn-age]: https://yarnpkg.com/configuration/yarnrc#npmMinimalAgeGate
[bun-install]: https://bun.sh/docs/installation

[reading-pt]: ../../guides/installation.md
[reading-en]: ../../en/guides/installation.md
[reading-es]: installation.md
