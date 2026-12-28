---
description: Inglés, portugués de Brasil y español en la documentación de AgentDevKit.
language: es
---

# Idiomas de la documentación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El inglés es la fuente de la documentación. Todo documento tiene además una
versión en portugués de Brasil y otra en español:

| Inglés | Portugués (Brasil) | Español |
| --- | --- | --- |
| `README.md` en cualquier carpeta | `README.pt-BR.md` | `README.es.md` |
| `docs/` | `docs/pt-BR/` | `docs/es/` |
| `CHANGELOG.md`, `CONTRIBUTING.md` | `docs/pt-BR/` | `docs/es/` |
| `.github/PULL_REQUEST_TEMPLATE.md` | `.github/PULL_REQUEST_TEMPLATE/pt-BR.md` | `.github/PULL_REQUEST_TEMPLATE/es.md` |
| `.pbai4devs/` (el kit) | `docs/pt-BR/kit/` | `docs/es/kit/` |

El kit se instala solo en inglés. Sus traducciones son para leer y nunca se
instalan.

Cambia las tres versiones juntas y mantén las mismas instrucciones y ejemplos.
En una traducción, dirige los enlaces internos a la página del mismo idioma.
Conserva las rutas e identificadores que leen la CLI, Git o los clientes.

Usa inglés en el código, los comentarios y los nombres internos. Los mensajes
traducidos están en las tablas de idioma que usa la CLI. Los nombres de
comandos, las opciones y las claves guardadas siguen el contrato de la versión.

`npm run check` exige las tres versiones y rechaza una traducción sin fuente en
inglés. También comprueba la estructura Markdown y las rutas y anclas de los
enlaces locales. Cada traducción necesita los títulos (mismo nivel) y los
bloques de código (mismo lenguaje) de la fuente, en el mismo orden.

También ejecuta el control de idioma, `scripts/check-language.mjs`, que CI
repite en cada cambio. Falla si hay portugués en nombres o textos fuera de las
traducciones. Registra una excepción intencionada, con su motivo, en
`scripts/language-config.json`; para un nombre anterior que el código debe
conservar, un comentario `legacy-name:` cubre su línea y la siguiente. El
control usa una lista de palabras y puede no ver una palabra portuguesa
aislada.

[reading-en]: ../../maintainers/languages.md
[reading-pt]: ../../pt-BR/maintainers/languages.md
[reading-es]: languages.md
