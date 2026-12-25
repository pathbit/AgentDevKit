---
description: "Instalación de AgentDevKit y generación local de los agentes."
language: es
---

# Instalación

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

El paquete trae el generador y las fuentes compartidas. La instalación prepara
`.pbai4devs` y crea solamente los referencias para los agentes seleccionados.

## Requisitos previos

Requiere [Node.js 24+ con npm y npx](prerequisites.md) en Windows, macOS o
Linux; Git es opcional. Node.js solo sirve a la CLI: la aplicación sigue usando
su propio entorno y sus herramientas.

## Instalar

### npm público

El
[paquete público en npmjs](https://www.npmjs.com/package/@pathbit/agentdevkit)
es el camino principal y funciona sin cuenta. En la carpeta del proyecto, usa
`@latest` para la versión más reciente o cambia `<versión>` por el número
publicado para repetir la misma instalación.

```console
npx @pathbit/agentdevkit@latest init
npx @pathbit/agentdevkit@<versión> init
```

Si npm pide permiso para descargar el paquete, confirma para continuar.

En el menú, las flechas navegan, **Espacio** marca, **Enter** confirma y **Esc**
cancela. Para cambiar la selección después, ejecuta
`npx @pathbit/agentdevkit agents --select`.

El kit no instala las herramientas de la aplicación ni los clientes de código
durante `init`.

### pnpm y Yarn

Si ya usas otro gestor, el comando equivalente ejecuta el mismo paquete de npmjs
sin añadirlo a las dependencias del proyecto:

| Gestor | Comando |
| --- | --- |
| [pnpm][pnpm-install] | `pnpm dlx @pathbit/agentdevkit@latest init` |
| [Yarn moderno][yarn-install] | `yarn dlx @pathbit/agentdevkit@latest init` |
| [Bun][bun-install] | `bun x @pathbit/agentdevkit init` |

Yarn Classic (1.x) no tiene `dlx`. Para fijar la versión, cambia `@latest` por
`@<versión>`. Para generar JSON con Yarn, usa `--json` en la CLI y `-q` después
de `dlx`. Con una política de edad mínima en el gestor ([pnpm][pnpm-age],
[Yarn][yarn-age]), una versión recién publicada puede no resolverse: espera o
usa `npx`.

### Archivo de la versión o código de `main`

La primera línea usa el archivo `.tgz` de una
[versión publicada](https://github.com/pathbit/AgentDevKit/releases/latest);
cambia `<versión>` por su número. La segunda ejecuta la versión en desarrollo de
la rama `main` y requiere [Git instalado](https://git-scm.com/install/).

<!-- markdownlint-disable MD013 -->

```console
npx --yes --allow-remote=root https://github.com/pathbit/AgentDevKit/releases/download/v<versión>/agentdevkit-<versión>.tgz init --lang es --purpose agents
npx --yes --allow-git=root "git+https://github.com/pathbit/AgentDevKit.git#main" init --lang es --purpose agents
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

En el primer uso interactivo, `init` pregunta el idioma, los agentes y el
objetivo que falten; en terminales sin soporte de menú, escribe los IDs
separados por comas. `--json`, `--yes`, `--dry-run` o la ausencia de terminal
interactiva evitan las preguntas: valen las opciones explícitas, luego la
selección guardada y, por último, `none`, que prepara solo las instrucciones
compartidas y `AGENTS.md`. Con idioma y clientes explícitos, usa `--purpose`
para indicar el objetivo. `--agents all` selecciona todos los clientes activos;
consulta la [lista de clientes][clients] y las demás opciones en la
[CLI](cli.md).

Después de `init`, comprueba que `AGENTS.md` y `.pbai4devs` estén en la
raíz del proyecto. Ejecuta el diagnóstico con la misma versión que
instalaste. El ejemplo usa `@latest`, como el inicio rápido.

```console
npx @pathbit/agentdevkit@latest --version
npx @pathbit/agentdevkit@latest doctor
```

En un proyecto Git, ejecuta también
`npx @pathbit/agentdevkit@latest sync --check`. La comprobación debe indicar
que las referencias de los clientes seleccionados están sincronizadas. Sin
Git, `doctor` puede indicar una regla de exclusión de Git pendiente.
[Diagnóstico y sincronización][diagnostics]

Consulta `npx @pathbit/agentdevkit@latest next` para retomar por el objetivo del
proyecto y la [guía de plugins](plugins.md) para preparar herramientas.

### Simular en un proyecto existente

En la raíz del proyecto, use el mismo idioma y cliente en la simulación y en la
aplicación. En este ejemplo, el cliente es Codex:

```console
npx @pathbit/agentdevkit init --lang es --agents codex --dry-run
```

El plan lista cambios y conflictos. Añada `--json` Para consultar la lista
completa y los motivos de preservación. Después de la revisión, ejecute lo mismo
`init` sin `--dry-run`. Para instalar solo las instrucciones compartidas, use
`--agents none` en las dos órdenes. Si el kit ya está instalado, simule
[`update`](#actualizar-y-elegir-agentes). En un monorepo, elija la raíz donde
el equipo mantiene las instrucciones y abra el agente en ese mismo directorio.

### Usar hub solo en el checkout local

Usa `init --local` para mantener el hub `.pbai4devs` en tu copia local. El
kit añade una regla en `.pbai4devs/.gitignore`. Esto ayuda cuando un validador
usa Git para listar los archivos del proyecto. Desde la carpeta del proyecto,
simula la instalación.

```console
npx @pathbit/agentdevkit init --local --agents none --lang es --dry-run
```

Revisa el plan y repite el comando sin `--dry-run`. El mismo `init --local`
activa el modo en una instalación existente. Ejecuta `doctor` y `sync --check`
desde la misma carpeta para comprobar el resultado. `update` y `sync`
conservan la opción guardada.

La regla vale para archivos aún no rastreados dentro de `.pbai4devs`; lo que ya
está rastreado sigue rastreado. `AGENTS.md`, los archivos de los clientes y los
artefactos de prueba dependen de las reglas del proyecto.

## Lo que está en el proyecto

| Contenido | Tratamiento |
| --- | --- |
| `.pbai4devs` con recursos y plantillas | Fuente compartida del kit. |
| Recursos en los clientes | Apuntamientos locales; pueden aparecer en Git. |
| Entradas de raíz creadas por el kit | Archivos locales generados. |
| Índices, manifiesto y selección | Derivados locales; ve el ignore del kit. |
| Archivos humanos | Compruebe el plan y los límites a continuación. |
| Descargas y resultados de pruebas | Locales; comprueba las reglas del proyecto. |
| `.pbai4devs/LICENSE` | Licencia MIT del kit, copiada del paquete. |

Las actualizaciones preservan ACLs y atributos extendidos soportados por la
copia nativa de la plataforma. En macOS, ACLs que niegan escritura, flags de
protección y metadados cuya lectura falla continúan bloqueando la alteración. La
verificación de directorios, cambios simultáneos y ACLs en Windows tiene
límites; compruebe [conflictos y copias de
seguridad](troubleshooting.md#conflictos-y-copias-de-seguridad) Antes de restaurar.

El generador completo permanece en el paquete npm. Él no copia `bin/`, `src/`,
`scripts/release/` o las pruebas del producto para el proyecto atendido.
Instalar el kit no inicia una aplicación ni instala todas las herramientas.
`init`, `sync` y `update` guardan los datos de recuperación en
`.pbai4devs/.local/` y no crean la carpeta `.agent-tests/`. La
licencia existente en la raíz del proyecto no se sustituye. La copia del hub
identifica la licencia de los recursos de AgentDevKit, sin redefinir la del
proyecto.

## Git y migración

El ignore de `.pbai4devs` controla solo su propio árbol. El kit preserva la
configuración Git, el índice y las reglas de ignore del proyecto. Apuntamientos,
resultados y archivos privados pueden aparecer en Git. Antes de añadirlos,
compruebe el estado y ajuste las reglas del proyecto.

Ignorar no quita archivos ya rastreados; el equipo decide cómo ajustar el
rastreo. `--dry-run` y `sync --check` no cambian el índice. `doctor` y
`sync --check` también señalan credenciales visibles y artefactos ya rastreados.

## Recrear la configuración de agentes desde Git

Después de instalar el kit, crea `.pbai4devs/project.json` para registrar el
idioma y los clientes del equipo. Este ejemplo selecciona Codex y Claude.

```json
{"schemaVersion": 1, "language": "pt", "clients": ["codex", "claude"]}
```

Versiona el hub y este archivo. Usa las reglas de exclusión del proyecto
para mantener locales las carpetas de clientes generadas. Si el equipo ya
mantiene `AGENTS.md` o `CLAUDE.md`, conserva el archivo y añade un enlace a
`.pbai4devs/INSTRUCTIONS.md`.

Después de clonar, ejecuta estos comandos en la raíz con [Node.js
24+](prerequisites.md). Los comandos usan las fuentes del repositorio y
funcionan sin acceso a npm.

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

Para renovar las fuentes del kit y volver a aplicar la selección, revisa el
plan y ejecuta la actualización con una versión compatible con `project.json`.

```console
npx --yes @pathbit/agentdevkit@latest update --dry-run
npx --yes @pathbit/agentdevkit@latest update
```

Con `.pbai4devs/source-lock.json` en el repositorio, el kit usa los hashes de
ese archivo para saber qué puede actualizar; versiona el hub y el lock después
de revisar el diff.

## Actualizar y elegir agentes

Utilice la versión deseada del paquete para planificar y aplicar la
actualización. Por ejemplo, para usar la versión marcada como `latest` npm:

```console
npx @pathbit/agentdevkit@latest update --dry-run --json
```

Revise `plan`, `conflicts` e `preserved`. Después de la revisión, aplique el
plan usando la versión indicada en el campo `version` la respuesta JSON. Al
mando siguiente, reemplace `VERSÃO` el número mostrado:

```text
npx @pathbit/agentdevkit@VERSÃO update
```

Use `doctor` y con Git, `sync --check` Después de la actualización.

La selección guardada sigue siendo válida. Para ajustarla, consulte `agents`,
entonces use `agents add cursor` para añadir o `agents remove cursor` Para
retirar solo ese cliente. `agents codex,claude` sustituye la lista completa y
`agents none` Solo mantiene los recursos compartidos. Los cambios de selección
aceptan `--dry-run`.

`sync` usa las fuentes ya instaladas y no descarga otra versión. Consulta todos
los comandos en la [referencia de la CLI](cli.md) y el código `E_UPGRADE` en la
[solución de problemas](troubleshooting.md).

Para actualizar instalaciones con carpetas antiguas de Antigravity, Kimi o
Gemini CLI, consulte a [migración de clientes][migracao].

## Preservación de archivos

Skills y otros recursos propios pueden coexistir con los del kit. Un nombre
igual no comprueba propiedad: contenido humano y archivos adicionales no deben
ser descartados para reconstruir apuntamientos. Remociones automáticas se
restringen a archivos obsoletos cuya propiedad puede ser comprobada. `--force`
no autoriza sustituir contenido propio; las copias de seguridad se quedan en
`.pbai4devs/.local/` y deben ser revisados cuando haya reparación administrada.

En entradas como `AGENTS.md` o `CLAUDE.md` y en recursos nativos compatibles, el
kit puede añadir una referencia delimitada:

```markdown
<!-- BEGIN AGENTDEVKIT -->
Leia e siga [origem](caminho/para/.pbai4devs/recurso.md).
<!-- END AGENTDEVKIT -->
```

El texto y el frontmatter humanos permanecen; la referencia usa el camino real
del recurso. Un archivo que no puede recibir el bloque se conserva e informado,
sin prometer la adición del apuntamento. Repetir la operación no duplica el
bloque. Edite sus instrucciones fuera del bloque generado. Nombres de entradas
con caja diferente son reaprovechados cuando hay una sola opción. Configuración
que no son instrucciones no reciben una mezcla arbitraria. Archivos mixtos no
pasan a pertenecer al kit. Su visibilidad para Git también depende de la regla
aplicada a la carpeta del cliente.

Los enlaces simbólicos preexistentes se conservan sin cruzarlos. El campo
`preserved` lista caminos propios encontrados en la planificación o en
colisiones, sin inventariar rutas no examinadas. La ausencia de un camino no
prueba que fue verificado o preservado. Un formato no soportado o un bloque
alterado es informado; `--force` No permite borrar instrucciones humanas para
reconstruir un apuntamiento.

Esta preservación no permite intercambiar archivos administrados por enlaces.
Links en caminos ya pertenecientes al kit, no hub, en el estado o en
herramientas siguen sujetos a la negativa de seguridad. Ningún enlace humano es
adoptado como propiedad del kit, y `--force` No lo sustituye.

Los archivos humanos siguen perteneciendo al equipo, incluso cuando contienen un
enlace. Si una actualización falla, el kit preserva el estado parcial y muestra
cómo consultar el diario y comparar el proyecto con la copia anterior. Siga el
[procedimiento de recuperación](troubleshooting.md#retomar-despu%C3%A9s-de-una-interrupci%C3%B3n)
antes de reanudar la operación.

O [flujo de trabajo](workflow.md) orienta la próxima etapa del proyecto. Si hay
error, consulte [solución de problemas](troubleshooting.md).

[Wiki](../README.md) · [Spec de seguridad][spec]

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
