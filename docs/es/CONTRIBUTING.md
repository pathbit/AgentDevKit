---
description: Cómo desarrollar, verificar y documentar AgentDevKit.
---

# Contribuir

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa las [issues][issues] para errores y propuestas. Describe el contexto, la
versión y los pasos necesarios, y elimina los secretos y los datos privados.

## Preparar el checkout

Instala [Git][git-download] y [Node.js 24+ con npm][runtime]. En la raíz del
checkout, usa el `package-lock.json` del repositorio con `npm ci`.

```console
git clone https://github.com/pathbit/AgentDevKit.git
cd AgentDevKit
npm ci --ignore-scripts
npm run check
```

El checkout contiene fuentes. Ejecuta `npm run examples` para explorar los
agentes en una carpeta temporal fuera de Git, que el comando indica.
Para elegir un destino local ignorado, consulta la guía en
[`examples/`](https://github.com/pathbit/AgentDevKit/blob/main/examples/README.es.md).

La rama `main` recibe los cambios y es el origen de las releases. Abre pull
requests desde tu fork hacia `main`. La [guía de mantenimiento][release]
explica la publicación.

## Elegir el origen del cambio

| Cambio | Origen |
| --- | --- |
| CLI e instalación | `src/` y `bin/` |
| Layout de los clientes | `.pbai4devs/templates/clients/` |
| Skills, reglas y comandos | Las carpetas correspondientes en `.pbai4devs/` |
| Automatización compartida | `.pbai4devs/scripts/` |
| CI y publicación | `scripts/release/` y workflows de GitHub |
| Pruebas del producto | `tests/` |
| Ejemplos de uso | `examples/` y generador compartido |
| Ayuda y ejemplos | `docs/` y README del recurso |

Lee la [guía del código fuente][source] y el [diseño](product/design.md).
Modifica fuentes y plantillas, no catálogos, estado ni archivos de los
clientes.

Todo documento, incluidos los del kit, existe en inglés, portugués y español;
consulta [idiomas](maintainers/languages.md).
Para mejorar una guía, localiza las tres versiones con el selector de idiomas.
Documenta qué instalar, dónde descargarlo, en qué carpeta ejecutar el comando y
qué resultado esperar. Ejecuta el ejemplo en una carpeta de prueba. Mantén los
mismos requisitos previos, comandos y resultados en PT-BR, inglés y español.

## Verificar y enviar

Para cambios solo en Markdown, empieza con `npm run check`. Comprueba la
estructura del kit, los enlaces y el
[idioma de los archivos](maintainers/languages.md). Para cambios en el código,
sigue además la rutina de pruebas siguiente.

```console
npm test
npm run test:infra
npm run check
```

Elige verificaciones adicionales según el impacto del cambio. La instalación
exige proyectos nuevos y existentes; Git exige la preservación del índice y de
los archivos; la distribución exige el paquete real. Consulta las
[pruebas][tests].
La [guía de desarrollo][source] explica cómo incluir el lint de Markdown.

Mantén versionadas las pruebas y las fixtures. Los informes, las capturas, las
descargas, las referencias generadas y las preferencias locales quedan
ignorados. Revisa el diff antes de enviar y confirma que solo contiene fuentes
y cambios intencionados.

Actualiza la documentación y usa la [revisión de entrega][review] para reunir
criterios, evidencias y una revisión independiente. El PR debe explicar el
problema, la solución y la validación. Sigue las [reglas de Git][git]. La
[publicación][release] reutiliza el artifact aprobado del CI de `main`. El
mismo tarball va al [npm público y a GitHub Packages][package], con la
autenticación del workflow. Mantén los tokens fuera del código y del `.npmrc`
versionado.

[Wiki](README.md) · [Licencia MIT](../../LICENSE)

[runtime]: guides/prerequisites.md
[git-download]: https://git-scm.com/install/
[issues]: https://github.com/pathbit/AgentDevKit/issues
[source]: maintainers/development.md
[tests]: guides/tools-and-testing.md
[review]: ../../.pbai4devs/commands/review-delivery/COMMAND.md
[git]: ../../.pbai4devs/rules/git/RULE.md
[release]: maintainers/maintenance.md
[package]: maintainers/packages.md

[reading-en]: ../../CONTRIBUTING.md
[reading-pt]: ../pt-BR/CONTRIBUTING.md
[reading-es]: CONTRIBUTING.md
