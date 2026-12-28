---
trigger: always_on
description: Organización, concisión y sincronización de los recursos compartidos.
language: es
---

# Estructura

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa la skill específica del recurso o `create-resource`. Reutiliza antes de
crear. Mantén una fuente por recurso, una carpeta por nombre y un archivo
principal por tipo. Escribe instrucciones cortas; carga los detalles opcionales
solo cuando hagan falta.

Después de crear, cambiar, renombrar o eliminar recursos del hub, ejecuta
`sync-agents` y su `--check`. Registra los clientes agénticos en las plantillas
de `.pbai4devs/templates/clients/`, sin tratar las herramientas como destinos.
Los documentos de producto fuera del hub siguen sus propios índices; cambiarlos
no exige sincronizar los agentes. Los espejos contienen metadatos y referencias.
Replica en los espejos solo los archivos principales `SKILL.md`, `AGENT.md`,
`COMMAND.md` y `RULE.md`.
No repliques plantillas, scripts, herramientas, estado, pruebas, docs ni guías.
Repara con `--force` cuando haga falta: los destinos gestionados pueden
sobrescribirse y vaciarse; conserva la fuente y los archivos nativos fuera de
este alcance.
Cada carpeta de primer nivel de `.pbai4devs` tiene un README corto sobre su uso.
Cada carpeta creada en `docs/`, incluidas las carpetas superiores necesarias,
tiene un README conciso sobre su propósito y audiencia; conserva los archivos
existentes.
Las guías `README.md` e `INSTRUCTIONS.md` quedan solo en `.pbai4devs`, sin
espejos.
Las automatizaciones siguen `run-script`: identifica el SO, los runtimes y los
conectores; reutiliza los scripts y herramientas instalados antes de generar
código en la conversación.
Mientras configuras los agentes, mantén los documentos de producto como
plantillas.
Las pruebas compartidas están junto a cada script, en `tests/`; las pruebas del
propio AgentDevKit están en `tests/`, en la raíz. En las herramientas, versiona
las fuentes; las descargas y los registros van en `<nombre>/.local/`, la caché
en `.cache/` y los launchers en `bin/`. No dupliques el instalador ni repliques
estos recursos en las herramientas cliente. Mantén los archivos derivados en
local e ignorados por el sincronizador. Las fuentes nuevas deben seguir siendo
versionables; comprueba el resultado con Git.

[reading-en]: ../../../../../.pbai4devs/rules/structure/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/structure/RULE.md
[reading-es]: RULE.md
