---
description: Guía rápida para desarrollar y validar AgentDevKit.
---

# Desarrollar AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Empieza con Git, Node.js 24+ y npm. `npm ci` elimina `node_modules` antes de
instalar; pon a salvo cualquier contenido local de esa carpeta. En la raíz del
checkout:

```console
npm ci --ignore-scripts
npm run check
npm test
```

La rama `main` recibe los cambios y es el origen de las releases. La
publicación automática depende del CI aprobado en `main` y de la versión del
paquete.

`npm run check` comprueba la estructura y los enlaces. Para incluir el lint de
Markdown, prepara `markdownlint-cli2` con el
[script de herramientas](../../../.pbai4devs/scripts/prepare-tools/README.md).
El perfil `npm run verify` prepara la herramienta antes de la comprobación.

## Entorno Compose

La aplicación es una CLI: cada ejecución termina y no abre puertos ni mantiene
servicios, bases de datos o volúmenes. Para ejecutarla en un Linux aislado,
instala Docker con Compose y GNU Make (los targets requieren un shell POSIX) y
descarga la imagen una vez:

```console
docker pull node:24-bookworm
make doctor
make up
```

`make up` imprime la versión usando la imagen local, sin red en el contenedor y
con el checkout montado en solo lectura; no prueba el paquete publicado.
`make down` y `make logs` explican el ciclo sin eliminar recursos de Docker.
Sin Make, consulta la ayuda de la CLI con:

```console
cd infra/compose
docker compose -p adk-cli -f compose.local.yml run --rm --pull never cli
```

| Target | Qué hace |
| --- | --- |
| `make setup` | Verifica los requisitos previos y usa `npm ci --ignore-scripts`; se niega a ejecutar si `node_modules` ya existe. |
| `make lint`, `make test` | Remiten a los comandos npm anteriores. |
| `make build` | Escribe en `.agent-tests/release/<versión>/`; rechaza una carpeta de la misma versión ya existente. |

Antes de otro build, revisa y conserva el artefacto anterior en otro lugar y
evita los builds simultáneos: la verificación del Makefile no es atómica. `npm
run build` y `npm run verify` no usan esa protección de Make: reutilizan una
salida equivalente o rechazan una divergencia, y conservan la carpeta anterior.
Después de verificar el paquete, `verify` crea una copia marcada en un
directorio exclusivo dentro de `.agent-tests/release/` o de `RUNNER_TEMP`,
cuando está definido; revisa las copias y los residuos antes de eliminarlos.

En Windows, usa Docker Desktop configurado para contenedores Linux; esa
configuración aún debe verificarse en ese sistema. El `.dockerignore` limita
futuros contextos de build y no filtra el contenido de un montaje bind de
Compose; los patrones amplios como `tmp`, `temp` y los directorios
`playwright*` también excluyen del contexto el código con esos nombres.

## Dónde trabajar

| Carpeta | Contenido |
| --- | --- |
| [`src/`](../../../src/README.es.md) | Código de la CLI y del instalador. |
| [`bin/`](../../../bin/README.es.md) | Ejecutable del paquete. |
| [`tests/`][tests] | Pruebas del producto. |
| [`scripts/`][scripts] | Verificación, build y publicación. |
| [`examples/`][examples] | Ejemplos para estudiar el resultado. |
| [`.pbai4devs/`](../../../.pbai4devs/README.md) | Recursos compartidos de los agentes. |
| [`docs/`](../README.md) | Guías, decisiones y especificaciones. |

El ejecutable de `bin/` verifica el runtime antes de cargar la entrada de
`src/cli.mjs`. La CLI aplica la barrera de recuperación antes de despachar las
operaciones. `src/install.mjs` expone la planificación y la aplicación que usan
la CLI y las pruebas. Consulta la [arquitectura de los módulos][architecture].

Al cambiar un comando, comprueba los argumentos, la ayuda, la salida JSON y los
idiomas. Al cambiar una utilidad de propiedad, publicación o recuperación en
`.pbai4devs/scripts/lib/`, comprueba el flujo de la CLI y el
[sincronizador instalado][sync].

## Elige la siguiente acción

| Objetivo | Comando |
| --- | --- |
| Conocer los comandos de la CLI local | `npm run cli -- --help` |
| Ejecutar un comando con el código local | `npm run cli -- <comando>` o `node bin/agentdevkit.mjs <comando>` |
| Ejecutar el código local en otro proyecto | `node bin/agentdevkit.mjs next --intent run --target "../Mi proyecto"` |
| Probar el menú de agentes en el checkout | `npm run cli -- init` o `npm run cli -- agents --select` |
| Generar ejemplos a partir de las fuentes publicables | `npm run examples` |
| Ejecutar los ocho escenarios de ejemplo | `npm run test:examples` |
| Comprobar recursos y documentación | `npm run check` |
| Probar el producto | `npm test` |
| Probar las CLI del catálogo de Vercel ya instaladas | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_VERCEL.mjs` |
| Probar el escritorio (sesión gráfica y Chrome) | `node .pbai4devs/scripts/prepare-tools/tests/SMOKE_DESKTOP.mjs` |
| Verificar todo y el paquete real | `npm run verify` |
| Generar solo el tarball, conservando una release existente | `make build` |

`generate` es un alias para generar los ejemplos. `agents:sync` sincroniza una
configuración local de agentes del propio checkout, cuando se adopta de forma
explícita. Los comandos npm de ejemplos usan las fuentes publicables del hub.
Para evaluar la selección de un proyecto, ejecuta el
[script de madurez][maturity] instalado en él.

Edita las fuentes y las plantillas, no los archivos generados. Las pruebas y
las fixtures entran en Git; los informes y las cachés se quedan en local. Los
ejemplos generados van a una carpeta temporal fuera de Git. Antes de enviar un
cambio, sigue la [guía de contribución](../CONTRIBUTING.md) y la
[revisión de entrega][review]. La [publicación](maintenance.md) reutiliza el
artefacto aprobado por el CI.

[Wiki](../README.md) · [Ejemplos][examples]

[review]: ../../../.pbai4devs/commands/review-delivery/COMMAND.md
[architecture]: ../../../src/README.es.md
[sync]: ../../../.pbai4devs/scripts/sync-agents/README.md
[maturity]: ../../../.pbai4devs/scripts/test-maturity/README.md
[tests]: https://github.com/pathbit/AgentDevKit/tree/main/tests
[scripts]: https://github.com/pathbit/AgentDevKit/tree/main/scripts
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-en]: ../../maintainers/development.md
[reading-pt]: ../../pt-BR/maintainers/development.md
[reading-es]: development.md
