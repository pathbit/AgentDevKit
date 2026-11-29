---
description: "Cómo desarrollar, verificar y documentar AgentDevKit."
language: es
---

# Contribuir

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Usa [issues][issues] para errores y propuestas. Describe el contexto, la
versión y los pasos necesarios. Retira los secretos y datos privados.

## Preparar el checkout

Instala [Git][git-download] y [Node.js 24+ con npm][runtime]. En la raíz
del checkout, usa `npm ci` con el `package-lock.json` del repositorio.

```console
git clone https://github.com/pathbit/AgentDevKit.git
cd AgentDevKit
npm ci --ignore-scripts
npm run check
```

Ejecuta `npm run examples` para explorar los archivos generados en una
carpeta temporal fuera de Git. El comando muestra la ruta. Para elegir un
destino local excluido de Git, consulta la [guía de ejemplos](examples/README.md).

La rama `main` recibe los cambios y es el origen de las versiones. Abre pull
requests desde tu fork hacia `main`. La [guía de mantenimiento][release]
explica la publicación.

## Elegir el origen del cambio

| Cambio | Origen |
| --- | --- |
| CLI e instalación | `src/` y `bin/` |
| Layout de clientes | `.pbai4devs/templates/clients/` |
| Skills, reglas y órdenes | Carpetas correspondientes de `.pbai4devs/` |
| Automatización compartida | `.pbai4devs/scripts/` |
| CI y publicación | `scripts/release/` y workflows de GitHub |
| Pruebas del producto | `tests/` |
| Ejemplos de uso | `examples/` y generador compartido |
| Ayuda y ejemplos | `docs/` y el README del recurso |

Lee la [guía de desarrollo][source] y el [diseño](product/design.md).
Aplica los cambios en los archivos fuente y las plantillas que los generan.

Para mejorar una guía, busca las tres versiones en el selector de
idiomas. Indica qué instalar, dónde descargarlo, en qué carpeta ejecutar
el comando y qué resultado esperar. Ejecuta el ejemplo en una carpeta de
prueba. Mantén alineados los requisitos, comandos y resultados en
portugués de Brasil, inglés y español.

## Comprobar y enviar

Para cambios solo en Markdown, empieza con `npm run check`. Comprueba la
estructura del kit y los enlaces. Para cambios en el código, ejecuta
también las pruebas que se indican a continuación.

```console
npm test
npm run test:infra
npm run check
```

Elige comprobaciones adicionales según el cambio. Prueba la instalación en
proyectos nuevos y existentes, verifica que los cambios de Git preserven el
índice y los archivos, y comprueba el paquete real si cambia la distribución.
Consulta las [pruebas][tests] y el lint en la [guía de desarrollo][source].

Versiona las pruebas y los fixtures. Guarda informes, capturas, descargas,
referencias generadas y preferencias locales en rutas excluidas de Git.
Revisa el diff antes de abrir el PR y comprueba que incluye los cambios previstos.

Actualiza la documentación y usa la [revisión de entrega][review] para
registrar criterios de aceptación y evidencias y obtener una revisión
independiente. Explica el problema, la solución y la validación en el PR.
Sigue las [reglas de Git][git]. El [flujo de publicación][release] reutiliza
el artefacto del CI aprobado en `main` y publica el mismo tarball en
[npm y GitHub Packages][package] con la autenticación del workflow. Guarda
los tokens fuera de los archivos versionados.

[Wiki](README.md) · [Licencia MIT](../../LICENSE)

[runtime]: guides/prerequisites.md
[git-download]: https://git-scm.com/install/
[issues]: https://github.com/pathbit/AgentDevKit/issues
[source]: maintainers/development.md
[tests]: guides/tools-and-testing.md
[review]: kit/commands/revisar-entrega/COMMAND.md
[git]: kit/rules/git/RULE.md
[release]: maintainers/maintenance.md
[package]: maintainers/packages.md

[reading-pt]: ../../CONTRIBUTING.md
[reading-en]: ../en/CONTRIBUTING.md
[reading-es]: CONTRIBUTING.md
