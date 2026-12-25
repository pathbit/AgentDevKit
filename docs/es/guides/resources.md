---
description: "Tipos de recursos, fuentes compartidas y ciclo de mantenimiento."
language: es
---

# Recursos compartidos

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

Edite el origen en `.pbai4devs`. Las carpetas de los clientes contienen
referencias y metadatos de descubrimiento; editar una copia generada crea
divergencia. El catálogo `.pbai4devs/catalog.json` permite encontrar recursos
por tipo. El hub permanece completo incluso con pocos clientes seleccionados.
Sólo los apuntamientos necesarios son generados; consulte o modifique la
selección con `agents` la [CLI](cli.md). Carpetas compartidas pueden atender a
más de un cliente.

## Elegir el tipo correcto

Los caminos abajo son relativos a `.pbai4devs/`.

| Tipo | Responsabilidad | Fuente | Ejemplo |
| --- | --- | --- | --- |
| Skill | Procedimiento y decisiones. | `skills/<grupo>/<nome>/SKILL.md` | [criar-spec][ex-spec] reúne dudas y criterios. |
| Regla | Convención aplicada a un contexto. | `rules/<nome>/RULE.md` | [qualidade][ex-quality] orienta los cuidados de la entrega. |
| Comando | Entrada de un caso de uso. | `commands/<nome>/COMMAND.md` | [validar-entrega][ex-validar] reúne las pruebas. |
| Agente | Responsable de una tarea. | `agents/<nome>/AGENT.md` | [revisor][reviewer] examina el cambio en lectura. |
| Plantilla | Base para rellenar. | `templates/<nome>/TEMPLATE.md` | [spec][ex-spec-template] de un incremento. |
| Tool | Configuración y entrada de una CLI. | `tools/<nome>/TOOL.json` | [agent-browser][ex-browser] ejercita una interfaz web. |
| Script | Automatización ejecutable reutilizable. | `scripts/<nome>/SCRIPT.mjs` | [sincronizar-agentes][ex-sync] recrea las referencias. |

La [guía instalada][start] ayuda a elegir por intención. Si el cliente no
muestra un comando o perfil, pide al agente que lea la fuente en `.pbai4devs` y
siga las instrucciones pertinentes al pedido.

Una skill explica cómo decidir; un script ejecuta la operación. Una orden
encamina a esas fuentes, sin repetir sus instrucciones. Una regla mantiene un
convenio recurrente; un agente define quién revisa o ejecuta un papel
determinado.

Una skill puede orientar el uso de otras skills, órdenes y agentes. Quien hace
estas llamadas es el cliente de IA, dentro de las herramientas y permisos
disponibles. Un workflow es la secuencia de pasos y entregas descrita en la
orden; no necesita ser otro tipo de archivo o un programa en segundo plano.

El agente principal reúne resultados y mantiene el contexto. Cuando un cliente
no permite delegación aninhada, el experto devuelve el siguiente paso al
principal. Markdown y enlaces no crean procesos ni ejecutan código solos.

## Expertos y colaboración

Los [perfiles disponibles](../../../.pbai4devs/agents/README.md) (en portugués)
cubren arquitectura, backend, frontend, QA, validación, seguridad, rendimiento y
revisión; la tabla de allí indica qué entrega cada uno.

Utilice sólo los perfiles relevantes a la tarea y a la fase del proyecto. Cuando
el cliente permita, distribuya tareas independientes entre subagentes con
archivos de escritura exclusivos, dependencias explícitas y evidencias
esperadas. El principal integra los resultados. Sin delegación, ejecute
secuencialmente e informe lo que no tuvo revisión independiente; enlaces no
garantizan ejecución automática.

## Crear o evolucionar

Empecemos por [crear curso][recurso] Para localizar un flujo ya existente.
Utilice el creador específico cuando sepa el tipo:

- [crear-skill][skill]: procedimiento reutilizable.
- [crear-regra][regra]: convenio con contexto y activación definidos.
- [crear comando][comando]: caso de uso y encaminamiento.
- [crear agente][agente]: perfil especializado, como revisión en lectura.

```text
Use criar-skill para orientar a revisão de contratos de API.
Confira se há algo equivalente, reúna dúvidas e proponha uma fonte concisa.
Reutilize scripts e ferramentas existentes; não copie instruções nos clientes.
```

Establezca finalidad, entrada, salida, prerrequisitos y lo que comprueba la
conclusión. Introduzca quién recibe la salida y en qué situación. Una orden
puede reutilizar varias skills y un perfil puede contribuir a flujos diferentes.
Herramientas usan su `SCRIPT.mjs` Para delegar al instalador común. Reúna dudas
antes de tomar decisiones. Detalles opcionales pueden permanecer en referencias
cercanas; el archivo principal debe continuar fácil de encontrar.

## Metadados y formatos

Markdown usa frontmatter YAML y un H1. Skills necesitan `name` e `description`.
Reglas definen `trigger`: `always_on`, `model_decision`, `glob` o `manual`;
`glob` exige `globs`, y decisión del modelo exige una descripción útil.

Los metadatos específicos de un cliente se quedan en YAML al lado de la fuente,
como `agents/revisor/claude.yaml`. El manifiesto registra su aplicación. Para
evolucionar los adaptadores del AgentDevKit, edite
`templates/clients/ADAPTERS.json` No hub. Consulte a
[compatibilidad][compatibilidade] Antes de prometer el descubrimiento.

La agrupación varía según el formato realmente soportado por el cliente. Una
referencia correcta no prueba que la aplicación la cargó automáticamente. No use
symlinks para reemplazar los apuntamientos Markdown.

## Sincronizar y conferir

Después de cambiar una fuente, use la [CLI](cli.md) la raíz del proyecto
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
[conflictos y copias de seguridad](troubleshooting.md#conflictos-y-copias-de-seguridad).

Las reglas Claude `manual` y `model_decision` quedan en el origen para lectura
explícita. Para `glob`, configura `claude.yaml` con `paths` explícitos; un glob
de otro cliente no se trata como equivalente. Al desmarcar Claude, las reglas
antiguas se conservan, y `doctor` y los dos checks avisan de que aún pueden
estar activas.

No edite o versione `catalog.json`, `skills.json`, `rules.json` o `agents.json`:
son derivados locales. Configuración nativa y documentos del proyecto no deben
ser sustituidos por copias de esos índices. En una instalación existente,
`verificar-recursos` confiere el hub y las derivaciones registradas, sin exigir
frontmatter en los documentos humanos del proyecto.

## Lo que permanece fuera de los espejos

Solo los cuatro tipos agénticos tienen referencias: skills, reglas, comandos y
agentes. Plantillas, scripts, tools, pruebas, estado y guías quedan en el
origen. Las descargas de tools y las [skills externas][externas] permanecen
locales e ignoradas. El código de pruebas y las fixtures necesarias son fuentes
versionables; los resultados no. Consulta los [modelos de ignore][ignore] y
comprueba con Git que el cambio no ocultó archivos necesarios ni incluyó
artefactos. Mantén un README conciso al crear una carpeta de primer nivel en el
hub.

**[ Siguiente paso ]** Elija el creador, edite la fuente y use sync/check. Para
pruebas reales, consulte [herramientas y pruebas](tools-and-testing.md).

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
