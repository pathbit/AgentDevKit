---
description: "Preparación de las herramientas y elección de verificaciones reales."
language: es
---

# Herramientas y pruebas

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

El kit trae definiciones y automatizaciones. Instalar el kit no instala todas
las tools ni elige el stack de la aplicación. Consulta el [catálogo][tools].

## Runtime y preparación

El núcleo usa Node.js 24+ con npm; la regla completa y la instalación por
sistema están en los [requisitos previos](prerequisites.md).

Para preparar solo el runtime desde el hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.mjs --runtime-only
```

El mismo JavaScript sirve para los sistemas compatibles. No hay bootstrap en
PowerShell, SH ni Bash en el kit. El ejecutable nativo `tar` se usa sin shell
para extraer el archivo oficial después de comprobar el SHA-256. Consulta la
[guía del bootstrap][bootstrap].

Para preparar una herramienta del catálogo, consulta la
[guía de plugins][plugins]. Si necesitas preparar un grupo de herramientas,
ejecuta desde el hub:

```console
node .pbai4devs/scripts/preparar-ferramentas/SCRIPT.mjs setup
```

`setup` reutiliza las instalaciones sanas y verifica las compatibles. Un nombre
o un grupo limita la selección. Las herramientas de selección obligatoria, como
las del grupo `workflow`, exigen un ID o un grupo explícito. `check`, `info` y
`run` operan sobre la instalación disponible. Las descargas, las cachés y los
recibos permanecen locales e ignorados. El gestor rechaza los enlaces simbólicos
en las rutas que escribe o usa como estado local; la actualización no sigue esos
enlaces fuera de la instalación.

Desde la CLI, `tools setup base` limita la preparación al navegador y al lint.
La instalación de las CLI no instala navegadores ni FFmpeg y no concede permisos
de escritorio.

## Elegir la prueba

| Cambio | Verificación |
| --- | --- |
| Lógica o API | Pruebas y aserciones de resultado. |
| Flujo web | Navegador real, acciones y resultado visible. |
| Aplicación de escritorio | Abrir la aplicación y ejecutar el flujo. |
| Documento visual | Renderizar o abrir el artefacto e inspeccionarlo. |
| Generador y Git | Instalar, sincronizar y comparar archivos/índice. |

Usa [verificar-trabalho][verify] para vincular los criterios de aceptación a las
pruebas. En web se puede usar [agent-browser][browser] o el conector Playwright;
en escritorio, [agent-desktop][desktop]. Comprueba la consola, la red, los
permisos y los efectos reales. Una captura aislada no demuestra el
funcionamiento completo.

Registra el entorno, los comandos y los resultados por criterio, incluidos los
fallos y las verificaciones no ejecutadas.

## Verificar AgentDevKit

En el checkout, `npm test` verifica el producto; `npm run test:infra` verifica
las automatizaciones compartidas; `npm run check` valida las fuentes. Los
perfiles de [CI](../../maintainers/maintenance.md) (en portugués) evitan repetir
la suite completa en cada sistema.

Las pruebas del producto están en `tests/`, en la raíz. Las pruebas compartidas
están en `scripts/<nombre>/tests/` dentro del hub y no se instalan en los
proyectos. En una aplicación que recibe el kit, el código de pruebas sigue los
directorios acordados para ese proyecto.

La [matriz de madurez][matrix] usa ocho proyectos sintéticos. Demuestra los
contratos del kit; no aprueba un producto real ni certifica todas las
aplicaciones. Los dictámenes simulados de esa matriz no sustituyen a una
revisión independiente. Usa `npm run examples` para generar ejemplos para
inspección. `npm run test:examples` crea nuevas copias temporales y ejecuta los
escenarios. La [guía de los ejemplos][examples] explica cada escenario; la
[guía de desarrollo](../../maintainers/development.md) (en portugués) reúne las
verificaciones del repositorio.

## Guardar los resultados

Versiona el código de pruebas y las fixtures. Guarda informes, capturas, videos,
descargas y salidas de Playwright en rutas ignoradas por el proyecto y
compruébalo con `git check-ignore -v -- <ruta>`. Registra el resultado de cada
verificación y cierra la entrega con la [revisión][review].

[Wiki](../README.md) · [Recursos](resources.md)

[tools]: ../../../.pbai4devs/tools/README.md
[plugins]: plugins.md#consultar-e-instalar
[bootstrap]: ../../../.pbai4devs/scripts/preparar-ferramentas/BOOTSTRAP.md
[verify]: ../../../.pbai4devs/skills/projeto/verificar-trabalho/SKILL.md
[browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[desktop]: ../../../.pbai4devs/tools/agent-desktop/README.md
[matrix]: ../../../.pbai4devs/scripts/testar-maturidade/README.md
[review]: ../../../.pbai4devs/commands/revisar-entrega/COMMAND.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples

[reading-pt]: ../../guides/tools-and-testing.md
[reading-en]: ../../en/guides/tools-and-testing.md
[reading-es]: tools-and-testing.md
