---
description: Ejemplos locales de los agentes y de las etapas de un proyecto.
---

# Ejemplos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Instalación en proyectos sintéticos

Estas recetas usan Git, Node.js 24+ y un tarball local creado a partir de la
copia actual de AgentDevKit. Son offline: con Node.js 18 a 23 la CLI intentaría
descargar Node.js 24; consulta los
[requisitos previos](../docs/es/guides/prerequisites.md).

Usa directorios temporales fuera de cualquier repositorio Git y un shell POSIX;
no ejecutes las recetas en un proyecto real. Muestran la instalación y la
consulta del siguiente paso, sin simular la aprobación del producto. Se
verificaron en macOS; la ejecución en Windows con Git Bash todavía no se ha
validado.

Cuando una receta pida una carpeta temporal, ejecuta el comando siguiente y usa
la ruta impresa. Cada ejecución crea una carpeta nueva en el directorio
temporal del sistema:

```sh
node -e "const f=require('node:fs'),o=require('node:os'),p=require('node:path');console.log(f.mkdtempSync(p.join(o.tmpdir(),'adk-')))"
```

En la raíz de AgentDevKit, crea una carpeta temporal para el paquete y genera
el tarball en ella:

```sh
npm pack --offline --ignore-scripts --pack-destination "<carpeta-del-paquete>"
```

Sustituye `<paquete-local.tgz>` más abajo por la ruta absoluta del archivo
generado.
El tarball puede contener cambios locales todavía no publicados; estas recetas
no demuestran el comportamiento de la versión publicada. El modo offline limita
npm, pero no impide que otros procesos accedan a la red. Para la instalación
pública, consulta la [guía de instalación](../docs/es/guides/installation.md).

### Proyecto nuevo

Crea otra carpeta temporal y confirma que está fuera de cualquier repositorio
Git antes de inicializarla:

```sh
cd "<carpeta-del-proyecto-nuevo>"
git init
npm exec --offline --yes --package "<paquete-local.tgz>" -- \
  agentdevkit init --agents codex,claude --lang es --yes
npm exec --offline --yes --package "<paquete-local.tgz>" -- \
  agentdevkit next --intent product --lang es --json
```

Consulta la skill indicada en el campo `next` y responde a las preguntas para
preparar el proyecto y definir el producto. La instalación no crea un PRD ni
aprueba decisiones.

### Proyecto existente

Crea otra carpeta temporal, confirma que está fuera de cualquier repositorio
Git, entra en ella y genera solo los archivos ficticios:

```sh
cd "<carpeta-del-proyecto-existente>"
git init
node -e "const f=require('node:fs');\
f.mkdirSync('.claude');\
f.writeFileSync('AGENTS.md',\
'# Instrucciones existentes\n\nRegla sintética preservada.\n');\
f.writeFileSync('.claude/settings.json',\
JSON.stringify({env:{EJEMPLO:'local'}},null,2)+'\n');\
f.writeFileSync('.gitignore','cache-del-proyecto/\n');\
f.writeFileSync('ejemplo.txt','contenido preparado\n')"
git add -- ejemplo.txt
git diff --cached -- ejemplo.txt
npm exec --offline --yes --package "<paquete-local.tgz>" -- \
  agentdevkit init --agents codex,claude --lang es --yes
npm exec --offline --yes --package "<paquete-local.tgz>" -- \
  agentdevkit next --intent run --lang es --json
git diff --cached -- ejemplo.txt
```

Comprueba `AGENTS.md`, `.claude/settings.json` y `.gitignore` en la carpeta
sintética y compara las dos salidas de `git diff --cached`. La orientación
humana debe seguir presente, aunque el kit añada un bloque a `AGENTS.md`; las
demás configuraciones y el contenido preparado deben preservarse. Usa la skill
indicada en `next` para la etapa pendiente y, al preparar la ejecución de un
proyecto existente, sigue `prepare-dev`.

Los comandos generan carpetas nuevas y no eliminan los ejemplos anteriores. El
código de las aplicaciones y los datos de esos proyectos son ficticios y no
forman parte del Git de AgentDevKit.

## Dos proyectos desde cero, con tres specs

Los ejemplos crean una API HTTP de tareas en memoria y una calculadora de
terminal. Cada proyecto recibe un PRD, una decisión de UX, un diseño y un
roadmap; después, cada una de las tres specs se escribe, se implementa y se
prueba en secuencia.
Son productos didácticos: las aprobaciones y la revisión son simuladas y no
sustituyen las decisiones ni la revisión humana en un proyecto real.

En la raíz de este repositorio, con Git, red y Node.js 24+ con npm:

```sh
node tests/example-workflows.mjs
```

El comando instala la versión pública de `@pathbit/agentdevkit` indicada en el
`package.json` de este repositorio, con los clientes Codex, Claude y Copilot,
en dos proyectos Git nuevos. Crea una carpeta exclusiva en el directorio
temporal del sistema, fuera de Git, indica la ruta del informe y no borra las
carpetas anteriores. Para probar otra versión publicada, pasa el número de la
versión como argumento.

Para validar un tarball local sin consultar el registry npm, usa
`node tests/example-workflows.mjs 0.0.30 --tarball /ruta/paquete.tgz`.
Indica la versión exacta del tarball; sin versión, se usa la de `package.json`.
El modo offline de npm no bloquea la red de otros procesos. `--output` acepta
una carpeta nueva con un padre existente, fuera de Git o en `tmp/`, `temp/`,
`.agent-tests/` y `examples/generated/` del origen, siempre que esté ignorada y
sin archivos staged. `git add -f` o cambios concurrentes en las reglas de
ignore pueden versionar los ejemplos.

1. Abre `REPORT.json` en la carpeta indicada y elige `api-tasks` o
   `cli-calculator`.
2. Lee `docs/PRD.md`, `docs/UX.md`, `docs/DESIGN.md` y `docs/ROADMAP.md`.
3. Lee `docs/specs/01/SPEC.md`, `02/SPEC.md` y `03/SPEC.md`; las pruebas de
   cada etapa están en `tests/` y los resultados en `.agent-tests/`.
4. Dentro del proyecto elegido, ejecuta `node --test tests/*.test.mjs`. Para la
   calculadora, prueba `node src/calc.mjs sum 2 3` y
   `node src/calc.mjs mean 2 4`.

Las pruebas ejercitan la API en un puerto local temporal; la API no persiste
datos y no es un servicio listo para producción. El código del generador se
versiona; de forma predeterminada, los proyectos, las cachés y los informes
quedan fuera del checkout de AgentDevKit.

### Reproducir manualmente con un agente

Crea una carpeta temporal, confirma que no pertenece a un repositorio Git,
entra en ella y ejecuta:

```sh
git init
npm init -y
npx --yes @pathbit/agentdevkit init --agents codex,claude,copilot --lang es --yes
```

En el agente elegido, ejecuta las etapas y responde a las preguntas antes de
avanzar:

1. Pide `configure-project` y después `create-prd`: define una API para crear y
   listar tareas en memoria. Usa `create-ux-ui` para justificar la ausencia de
   interfaz visual y `create-design-doc` para decidir el diseño técnico.
2. Pide `manage-roadmap` para ordenar tres incrementos: salud de la API,
   creación de tareas y listado de tareas. Revisa las decisiones propuestas.
3. Para cada incremento, pide `create-spec`, responde a las dudas y revisa los
   criterios. Pide `implement-spec` y valida las pruebas antes de la siguiente
   spec.
4. Compara tus archivos y resultados con `api-tasks` en el ejemplo automático.
   Para repetirlo con la calculadora, usa las specs suma, media y validación de
   entrada.

Las decisiones del proyecto manual son tuyas; el generador automático usa datos
sintéticos.

## Escenarios de madurez

En la raíz de AgentDevKit, con Node.js 24+ y Git:

```sh
npm run examples
npm run test:examples
```

El primer comando prepara ocho proyectos; el segundo prepara y prueba otros
ocho en una carpeta temporal nueva fuera de Git. Cada comando indica la ruta.
Para ejecutar solo un escenario:

```sh
npm run test:examples -- --case agents-only
```

La carpeta de la ejecución, `<carpeta temporal>/agentdevkit-maturity-<id>/`,
contiene `README.md` (índice de los escenarios), `REPORT.json` (`prepared`,
`passed` o `failed`) y una carpeta por escenario. Cada escenario tiene
`.pbai4devs/` y las referencias de los clientes seleccionados en el origen:
`.claude`, `.codex`, `.cursor`, `.github` (Copilot) y `.opencode`; con todos
los clientes, también `.agents`, `.zcode`, `.kimi-code`, `.minimax`,
`.mimocode` y `.dsh`. Los ejemplos pueden copiar configuraciones existentes del
proyecto, como `.vscode`. Las plantillas y los assets del generador son la
fuente versionada.

| Escenario | Contenido |
| --- | --- |
| agents-only | Recursos compartidos, sin aplicación |
| discovery | PRD en borrador |
| planned | Producto y diseño definidos, sin código |
| initial-app | API con estructura incompleta |
| configured-app | API, planificación y configuración |
| maintenance | Aplicación con historial sintético de releases |
| legacy | Estructura y configuraciones preexistentes |
| monorepo | Dos módulos y rutas con espacios |

Cada ejecución crea su propia carpeta y preserva los proyectos y los informes
anteriores, incluidos los archivos humanos que se les hayan añadido. Un destino
explícito que ya exista se rechaza antes de cualquier cambio.

Las pruebas ejercitan scripts y API locales. Las aprobaciones de producto y los
dictámenes del gate son datos sintéticos; no demuestran una revisión humana,
Docker, una interfaz visual, un despliegue ni otros sistemas operativos.

Detalles: [probar la madurez](../.pbai4devs/scripts/test-maturity/README.md).
Para verificar la instalación en clones públicos fijados (`npm run test:oss`),
consulta las [pruebas](../tests/README.es.md).

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
