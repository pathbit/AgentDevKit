---
description: Ejemplo opcional de reglas ignore para el proyecto.
language: es
---

# Ignore personalizado

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El `.gitignore` de la raíz pertenece al proyecto; el kit no lo crea ni lo
cambia. El proyecto puede adoptar este ejemplo y sus propios patrones si
quiere. El `.gitignore` del hub no llega a las carpetas hermanas mediante `../`.
El kit conserva los archivos ignore existentes, el índice y
`.git/info/exclude`; comprueba la visibilidad con `git status` y
`git check-ignore -v`, y ajusta las reglas del proyecto cuando haga falta. Las
carpetas de clientes pueden contener archivos humanos y datos privados. Los
archivos ya rastreados siguen en el índice; el kit no deja de rastrearlos.
En Copilot CLI, mantén `.github/copilot/settings.json` como configuración del
equipo e ignora la versión `settings.local.json`. Si `COPILOT_HOME` apunta
dentro del proyecto, ignora el directorio personal que hayas elegido.
Ignora los binarios descargados por ubicación, no por extensión: `.bat`, `.exe`
y otros archivos pueden ser scripts o fixtures que necesitas. No uses reglas
genéricas como `Release/`, `Scripts/` o `Lib/`, que ocultan fuentes y
plantillas.
Ignora cualquier archivo o carpeta `.playwright*`, en cualquier combinación de
mayúsculas y minúsculas, incluido `.playwright-mcp`.

```gitignore
# ---------------------------
# CUSTOM IGNORE
# ---------------------------

## Ajustes locales de Copilot CLI
/.github/copilot/settings.local.json

## Pruebas y artefactos locales de los agentes
/.[Aa][Gg][Ee][Nn][Tt]-[Tt][Ee][Ss][Tt][Ss]/

## Resultados e informes de pruebas
[Tt][Ee][Ss][Tt][Rr][Ee][Ss][Uu][Ll][Tt][Ss]/
[Tt][Ee][Ss][Tt]-[Rr][Ee][Ss][Uu][Ll][Tt][Ss]/
.[Pp][Ll][Aa][Yy][Ww][Rr][Ii][Gg][Hh][Tt]*
[Pp][Ll][Aa][Yy][Ww][Rr][Ii][Gg][Hh][Tt]*/
[Bb][Ll][Oo][Bb]-[Rr][Ee][Pp][Oo][Rr][Tt]/

## Carpeta y archivos temporales
**/[Tt][Mm][Pp]
**/[Tt][Ee][Mm][Pp]
```

[reading-en]: ../../../../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reading-pt]: ../../../../pt-BR/kit/templates/gitignore/TEMPLATE.md
[reading-es]: TEMPLATE.md
