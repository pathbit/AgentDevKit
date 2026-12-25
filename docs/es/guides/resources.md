---
description: "Tipos de recursos, fuentes compartidas y ciclo de mantenimiento."
language: es
---

# Recursos compartidos

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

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
| Skill | Procedimiento y decisiones. | `skills/<grupo>/<nombre>/SKILL.md` | [criar-spec][ex-spec] reúne dudas y criterios. |
| Regla | Convención aplicada a un contexto. | `rules/<nombre>/RULE.md` | [qualidade][ex-quality] orienta los cuidados de la entrega. |
| Comando | Entrada de un caso de uso. | `commands/<nombre>/COMMAND.md` | [validar-entrega][ex-validar] reúne las pruebas. |
| Agente | Responsable de una tarea. | `agents/<nombre>/AGENT.md` | [revisor][reviewer] examina el cambio en modo de solo lectura. |
| Plantilla | Base para rellenar. | `templates/<nombre>/TEMPLATE.md` | [spec][ex-spec-template] de un incremento. |
| Tool | Configuración y entrada de una CLI. | `tools/<nombre>/TOOL.json` | [agent-browser][ex-browser] ejercita una interfaz web. |
| Script | Automatización ejecutable reutilizable. | `scripts/<nombre>/SCRIPT.mjs` | [sincronizar-agentes][ex-sync] recrea las referencias. |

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

Los [perfiles disponibles](../../../.pbai4devs/agents/README.md) (en portugués)
cubren arquitectura, backend, frontend, QA, validación, seguridad, rendimiento y
revisión; la tabla de allí indica qué entrega cada uno.

Usa solo los perfiles relevantes para la tarea y la fase del proyecto. Cuando el
cliente lo permita, reparte las tareas independientes entre subagentes con
archivos de escritura exclusivos, dependencias explícitas y evidencias
esperadas. El principal integra los resultados. Sin delegación, ejecuta de forma
secuencial e informa de lo que no tuvo revisión independiente; los enlaces no
garantizan una ejecución automática.

## Crear o evolucionar

Empieza por [criar-recurso][recurso] para localizar un flujo ya existente. Usa
el creador específico cuando sepas el tipo:

- [criar-skill][skill]: procedimiento reutilizable.
- [criar-regra][regra]: convención con contexto y activación definidos.
- [criar-comando][comando]: caso de uso y remisión.
- [criar-agente][agente]: perfil especializado, como la revisión de solo
  lectura.

```text
Usa criar-skill para orientar la revisión de contratos de API. Comprueba si hay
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

Los metadatos específicos de un cliente quedan en YAML junto a la fuente, como
`agents/revisor/claude.yaml`. El manifiesto registra su aplicación. Para hacer
evolucionar los adaptadores de AgentDevKit, edita
`templates/clients/ADAPTERS.json` en el hub. Consulta la
[compatibilidad][compatibilidade] antes de prometer el descubrimiento.

El agrupamiento varía según el formato que el cliente realmente admite. Una
referencia correcta no demuestra que la aplicación la haya cargado
automáticamente. No uses symlinks para sustituir las referencias Markdown.

## Sincronizar y comprobar

Después de cambiar una fuente, usa la [CLI](cli.md) en la raíz del proyecto
instalado:

```sh
npx @pathbit/agentdevkit sync --dry-run --json
npx @pathbit/agentdevkit sync
npx @pathbit/agentdevkit sync --check
node .pbai4devs/scripts/verificar-recursos/SCRIPT.mjs
```

Usa el mismo paquete, versión y registro de la instalación y revisa el plan
antes de aplicar. La CLI recalcula el manifiesto, incluso cuando se creó o
cambió un YAML nativo; el
[script directo](../../../.pbai4devs/scripts/sincronizar-agentes/README.md)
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
`sincronizar-agentes` con `--check` avisan de que aún pueden estar activas.

No edites ni versiones `catalog.json`, `skills.json`, `rules.json` o
`agents.json`: son derivados locales. Las configuraciones nativas y los
documentos del proyecto no deben sustituirse por copias de esos índices. En una
instalación existente, `verificar-recursos` comprueba el hub y las derivaciones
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

[recurso]: ../../../.pbai4devs/skills/projeto/criar-recurso/SKILL.md
[skill]: ../../../.pbai4devs/skills/projeto/criar-skill/SKILL.md
[regra]: ../../../.pbai4devs/skills/projeto/criar-regra/SKILL.md
[comando]: ../../../.pbai4devs/skills/projeto/criar-comando/SKILL.md
[agente]: ../../../.pbai4devs/skills/projeto/criar-agente/SKILL.md
[compatibilidade]: ../../../.pbai4devs/COMPATIBILIDADE.md
[externas]: ../../../.pbai4devs/external-skills/README.md
[ignore]: ../../../.pbai4devs/templates/gitignore/TEMPLATE.md
[reviewer]: ../../../.pbai4devs/agents/revisor/AGENT.md

[ex-spec]: ../../../.pbai4devs/skills/specs/criar-spec/SKILL.md
[ex-quality]: ../../../.pbai4devs/rules/qualidade/RULE.md
[ex-validar]: ../../../.pbai4devs/commands/validar-entrega/COMMAND.md
[ex-spec-template]: ../../../.pbai4devs/templates/spec/TEMPLATE.md
[ex-browser]: ../../../.pbai4devs/tools/agent-browser/README.md
[ex-sync]: ../../../.pbai4devs/scripts/sincronizar-agentes/README.md
[start]: ../../../.pbai4devs/INSTRUCTIONS.md

[reading-pt]: ../../guides/resources.md
[reading-en]: ../../en/guides/resources.md
[reading-es]: resources.md
