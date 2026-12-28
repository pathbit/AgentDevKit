---
description: Índice de la estructura compartida de los agentes.
language: es
---

# Recursos de AgentDevKit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

`.pbai4devs` (PathBit AI For Devs) es la fuente compartida de los recursos que
instala AgentDevKit.
Para el orden de trabajo y los comandos,
lee [INSTRUCTIONS.md](INSTRUCTIONS.md).
El sincronizador genera el catálogo local `catalog.json` a partir de las
fuentes. Incluye recursos, herramientas, automatizaciones, plantillas y
referencias externas. Los archivos `skills.json`, `rules.json` y `agents.json`
son índices auxiliares de las fuentes. Los clientes seleccionados usan sus
carpetas de referencias.
El estado `state/agentdevkit.json` guarda la selección en `clients`, con los ID
elegidos o uno de los modos `all` y `none`. El manifiesto local `mirrors.conf`
registra cómo proyecta el sincronizador esa selección. Los catálogos, el
manifiesto y el estado son archivos derivados locales. Las carpetas nativas
también pueden contener archivos escritos por personas. El equipo decide qué
versionar.
En el repositorio del kit, el código del producto está en `src/`, `bin/`,
`tests/` y `scripts/release/`, en la raíz.
Cuando el proyecto versiona `project.json` en esta carpeta, consulta la
selección en ese archivo, edítala allí y ejecuta `sync`. En los demás
proyectos, usa `agents` para ver la selección, `agents add <id>` para añadir
clientes y `agents remove <id>` para quitarlos. `none` prepara solo el hub y
`AGENTS.md`. `all` incluye los clientes activos.
El hub está completo; los clientes pueden compartir las carpetas que necesiten.

| Carpeta | Para qué sirve |
| --- | --- |
| [skills](skills/README.md) | Procedimientos de tareas y sus skills creadoras |
| [agents](agents/README.md) | Perfiles para revisión y delegación |
| [commands](commands/README.md) | Casos de uso y derivación |
| [rules](rules/README.md) | Orientaciones que se aplican según el contexto |
| [templates](templates/README.md) | Plantillas para documentos futuros |
| [scripts](scripts/README.md) | Automatizaciones y selección de herramientas |
| [tools](tools/README.md) | Definiciones versionadas e instalaciones locales ignoradas |
| [mcp](mcp/README.md) | Servidores del proyecto y sincronización por cliente |
| [external-skills][externas] | Catálogo seleccionado y descargas locales |

Solo `SKILL.md`, `AGENT.md`, `COMMAND.md` y `RULE.md` en sus carpetas reciben
referencias en las herramientas cliente. La fuente está agrupada; los destinos
usan la disposición registrada. Consulta la [compatibilidad](COMPATIBILITY.md)
de los clientes.
Los recursos auxiliares y las guías se quedan solo en `.pbai4devs`.
La licencia del kit está en `LICENSE`, dentro de este hub, después de `init` o
`update`. Viene del paquete y no sustituye la licencia del proyecto destino.
Las pruebas de tus automatizaciones van en `scripts/<nombre>/tests/`; guarda
los resultados en un directorio que el proyecto ignore, o en uno temporal fuera
del repositorio.
El `.gitignore` de esta carpeta controla solo su propio árbol; el kit conserva
los archivos ignore escritos por personas, el índice y `.git/info/exclude`. La
migración solo puede eliminar el bloque heredado reconocido de la versión
0.0.21. Los clientes no reciben archivos ignore nuevos.
Las referencias y los artefactos pueden ser visibles en Git. Compruébalo con
`git status` y `git check-ignore -v -- <ruta>`; `git ls-files -- <ruta>`
identifica los archivos ya rastreados, que una regla ignore no quita del
índice.
Usa las [plantillas](templates/gitignore/TEMPLATE.md) si el proyecto necesita
reglas adicionales.
Usa `agentdevkit plugins list` para ver las herramientas y las skills externas.
Sigue sus guías para preparar una instalación local o para verificar el origen
de una entrada. [Herramientas](tools/README.md) · [Skills externas][externas]

Las plantillas acompañan cada fase. Después de implementar, usa
`update-documentation` y el comando `review-delivery` para cerrar la
documentación, la revisión y las evidencias.

Usa el [comando sync](commands/sync/COMMAND.md) para actualizar las
referencias; el script también acepta `--check` para solo verificar.
Los [ejemplos de madurez](scripts/test-maturity/README.md) viven en una carpeta
temporal fuera de Git, con copias de la estructura e informes locales.

[externas]: external-skills/README.md

[reading-en]: ../../../.pbai4devs/README.md
[reading-pt]: ../../pt-BR/kit/README.md
[reading-es]: README.md
