---
description: "Tipos de recursos, fuentes compartidas y ciclo de mantenimiento."
language: es
---

# Recursos compartidos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Edita el origen en `.pbai4devs`. Las carpetas de los clientes contienen
referencias y metadatos de descubrimiento; editar una copia generada crea
divergencia. El catálogo `.pbai4devs/catalog.json` permite encontrar recursos
por tipo. El hub permanece completo incluso con pocos clientes seleccionados.
Solo se generan las referencias necesarias; consulta o cambia la selección con
`agents` en la [CLI](cli.md). Las carpetas compartidas pueden servir a más de un
cliente.

## Elegir el tipo correcto

Las rutas siguientes son relativas a `.pbai4devs/`.

| Tipo | Responsabilidad | Fuente | Ejemplo |
| --- | --- | --- | --- |
| Skill | Procedimiento y decisiones. | `skills/<grupo>/<nombre>/SKILL.md` | [create-spec][ex-spec] reúne dudas y criterios. |
| Regla | Convención aplicada a un contexto. | `rules/<nombre>/RULE.md` | [quality][ex-quality] orienta los cuidados de la entrega. |
| Comando | Entrada de un caso de uso. | `commands/<nombre>/COMMAND.md` | [validate-delivery][ex-validar] reúne las pruebas. |
| Agente | Responsable de una tarea. | `agents/<nombre>/AGENT.md` | [reviewer][reviewer] examina el cambio en modo de solo lectura. |
| Plantilla | Base para rellenar. | `templates/<nombre>/TEMPLATE.md` | [spec][ex-spec-template] de un incremento. |
| Tool | Configuración y entrada de una CLI. | `tools/<nombre>/TOOL.json` | [agent-browser][ex-browser] ejercita una interfaz web. |
| Script | Automatización ejecutable reutilizable. | `scripts/<nombre>/SCRIPT.mjs` | [sync-agents][ex-sync] recrea las referencias. |

La [guía instalada][start] ayuda a elegir por intención. Si el cliente no
muestra un comando o un perfil, pide al agente que lea la fuente en `.pbai4devs`
y siga las instrucciones pertinentes para la petición.

Una skill explica cómo decidir; un script ejecuta la operación. Un comando
remite a esas fuentes, sin repetir sus instrucciones. Una regla mantiene una
convención recurrente; un agente define quién revisa o ejecuta un papel
determinado.

Una skill puede orientar el uso de otras skills, comandos y agentes. Quien hace
esas llamadas es el cliente de IA, dentro de las herramientas y los permisos
disponibles. Un workflow es la secuencia de pasos y entregas descrita en el
comando; no necesita ser otro tipo de archivo ni una tarea programada en segundo
plano.

El agente principal reúne los resultados y mantiene el contexto. Cuando un
cliente no permite la delegación anidada, el especialista devuelve el siguiente
paso al principal. Markdown y los enlaces no crean procesos ni ejecutan código
por sí solos.

## Especialistas y colaboración

Los [perfiles disponibles](../../../.pbai4devs/agents/README.md) (en inglés)
cubren arquitectura, backend, frontend, QA, validación, seguridad, rendimiento y
revisión; la tabla de allí indica qué entrega cada uno.

Usa solo los perfiles relevantes para la tarea y la fase del proyecto. Cuando el
cliente lo permita, reparte las tareas independientes entre subagentes con
archivos de escritura exclusivos, dependencias explícitas y evidencias
esperadas. El principal integra los resultados. Sin delegación, ejecuta de forma
secuencial e informa de lo que no tuvo revisión independiente; los enlaces no
garantizan una ejecución automática.

## Crear o evolucionar

Empieza por [create-resource][recurso] para localizar un flujo ya existente. Usa
el creador específico cuando sepas el tipo:

- [create-skill][skill]: procedimiento reutilizable.
- [create-rule][regra]: convención con contexto y activación definidos.
- [create-command][comando]: caso de uso y remisión.
- [create-agent][agente]: perfil especializado, como la revisión de solo
  lectura.

```text
Usa create-skill para orientar la revisión de contratos de API. Comprueba si hay
algo equivalente, reúne dudas y propón una fuente concisa. Reutiliza scripts y
herramientas existentes; no copies instrucciones en los clientes.
```

Define la finalidad, la entrada, la salida, los requisitos previos y lo que
demuestra la conclusión. Indica quién recibe la salida y en qué situación. Un
comando puede reutilizar varias skills y un perfil puede contribuir a flujos
diferentes. Las herramientas usan su `SCRIPT.mjs` para delegar en el instalador
común. Reúne las dudas antes de tomar decisiones. Los detalles opcionales pueden
quedar en referencias cercanas; el archivo principal debe seguir siendo fácil de
encontrar.

## Metadatos y formatos

Markdown usa frontmatter YAML y un H1. Las skills necesitan `name` y
`description`. Las reglas definen `trigger`: `always_on`, `model_decision`,
`glob` o `manual`; `glob` exige `globs`, y la decisión del modelo exige una
descripción útil.

Para modificar un adaptador, edita `templates/clients/ADAPTERS.json` en el
hub. Consulta la [compatibilidad][compatibilidade] para saber cómo
encuentra los recursos cada cliente.

El agrupamiento varía según el formato que el cliente realmente admite. Una
referencia correcta no demuestra que la aplicación la haya cargado
automáticamente. No uses symlinks para sustituir las referencias Markdown.

### Un revisor con acceso de solo lectura

Cada uno de los 11 perfiles tiene una única fuente. Este ejemplo abrevia
la descripción de [`agents/reviewer/AGENT.md`][reviewer]. Proporciona al
revisor el diff o los archivos que debe analizar. Puede leer el contenido y
hacer búsquedas sin ejecutar `git diff`.

```markdown
---
name: reviewer
description: Use after code changes to review correctness, security and tests.
tools: Read, Grep, Glob
disallowedTools: Bash, Edit, Write, NotebookEdit
model: sonnet
color: blue
---

# Reviewer

You are a senior code reviewer. Review the supplied changes without editing
files or running commands. Prioritize defects by impact, cite the file and line,
and explain how to verify each finding.
```

La cabecera YAML identifica al agente, describe cuándo delegar y define
las herramientas, las restricciones, el modelo y el color en Claude. Solo
el implementador precarga `implement-spec` con `skills: [implement-spec]`.

Tras el H1, deja una línea en blanco. En un máximo de 500 caracteres de
texto plano, describe el rol, los límites y el resultado esperado. Evita
el Markdown y los enlaces en ese párrafo. Coloca los procedimientos
detallados y los enlaces a las skills en los párrafos siguientes. Con
Claude seleccionado, la sincronización escribe el primer párrafo y un
enlace a la fuente en `.claude/agents/reviewer.md`.

Si ya mantienes un archivo `claude.yaml` junto a `AGENT.md`, su cabecera
completa tiene prioridad. Comprueba sus permisos por separado. El kit
distribuye los 11 perfiles sin este archivo adicional. Los demás clientes
usan sus propios YAML cuando están disponibles. Las referencias genéricas
solo incluyen `name` y `description` en la cabecera.

Las instalaciones nuevas usan la cabecera de Markdown. Si el proyecto
ya registraba un archivo `claude.yaml` aparte, la actualización usa la
cabecera del paquete para renovar el archivo intacto o restaurar el
ausente. Así se mantienen los límites de herramientas incluso para un
`AGENT.md` antiguo y personalizado. El YAML editado por el equipo se
conserva y tiene prioridad sobre la cabecera de Markdown.

Los hooks son opcionales. El kit no los activa automáticamente. Revisa
cada hook antes de configurarlo explícitamente. Para consultar
`claudeHooks` sin conexión, sin ejecutar los hooks ni consultar Docker,
ejecuta el comando en la raíz del proyecto.

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe
```

## Sincronizar y comprobar

Después de cambiar una fuente, usa la [CLI](cli.md) en la raíz del proyecto
instalado:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
```

Usa el mismo paquete, versión y registro de la instalación y revisa el plan
antes de aplicar. La CLI recalcula el manifiesto, incluso cuando se creó o
cambió un YAML nativo; el
[script directo](../../../.pbai4devs/scripts/sync-agents/README.md)
reutiliza el manifiesto existente. El manifiesto instalado respeta los clientes
elegidos: para reparar recursos, cambia la selección con la CLI en lugar de
sustituirlo por una lista de todos. `--force` pide reparación solo para rutas
administradas elegibles; con un conflicto, revisa la propiedad, el alcance y los
archivos conservados en
[conflictos y respaldos](troubleshooting.md#conflictos-y-respaldos).

Las reglas Claude `manual` y `model_decision` quedan en el origen para lectura
explícita. Para `glob`, configura `claude.yaml` con `paths` explícitos; un glob
de otro cliente no se trata como equivalente. Al desmarcar Claude, las reglas
antiguas se conservan, y `doctor`, `sync --check` y el script
`sync-agents` con `--check` avisan de que aún pueden estar activas.

No edites ni versiones `catalog.json`, `skills.json`, `rules.json` o
`agents.json`: son derivados locales. Las configuraciones nativas y los
documentos del proyecto no deben sustituirse por copias de esos índices. En una
instalación existente, `check-resources` comprueba el hub y las derivaciones
registradas, sin exigir frontmatter en los documentos humanos del proyecto.

## Lo que permanece fuera de los espejos

Solo los cuatro tipos agénticos tienen referencias: skills, reglas, comandos y
agentes. Plantillas, scripts, tools, pruebas, estado y guías quedan en el
origen. Las descargas de tools y las [skills externas][externas] permanecen
locales e ignoradas. El código de pruebas y las fixtures necesarias son fuentes
versionables; los resultados no. Consulta las [plantillas de ignore][ignore] y
comprueba con Git que el cambio no ocultó archivos necesarios ni incluyó
artefactos. Mantén un README conciso al crear una carpeta de primer nivel en el
hub.

**[ Próximo paso ]** Elige el creador, edita la fuente y usa sync/check. Para
pruebas reales, consulta [herramientas y pruebas](tools-and-testing.md).

[recurso]: ../../../.pbai4devs/skills/project/create-resource/SKILL.md
[skill]: ../../../.pbai4devs/skills/project/create-skill/SKILL.md
[regra]: ../../../.pbai4devs/skills/project/create-rule/SKILL.md
[comando]: ../../../.pbai4devs/skills/project/create-command/SKILL.md
[agente]: ../../../.pbai4devs/skills/project/create-agent/SKILL.md
[compatibilidade]: ../../../.pbai4devs/COMPATIBILITY.md
[externas]: ../../../.pbai4devs/external-skills/README.md
[ignore]: ../../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reviewer]: ../../../.pbai4devs/agents/reviewer/AGENT.md

[ex-spec]: ../../../.pbai4devs/skills/specs/create-spec/SKILL.md
[ex-quality]: ../../../.pbai4devs/rules/quality/RULE.md
[ex-validar]: ../../../.pbai4devs/commands/validate-delivery/COMMAND.md
[ex-spec-template]: ../../../.pbai4devs/templates/spec/TEMPLATE.md
[ex-browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[ex-sync]: ../../../.pbai4devs/scripts/sync-agents/README.md
[start]: ../../../.pbai4devs/INSTRUCTIONS.md

[reading-en]: ../../guides/resources.md
[reading-pt]: ../../pt-BR/guides/resources.md
[reading-es]: resources.md
