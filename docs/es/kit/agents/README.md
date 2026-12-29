---
description: Finalidad y creación de los perfiles de agentes.
language: es
---

# Agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cada perfil tiene una única fuente en `<nombre>/AGENT.md`. Usa
`create-agent` cuando una tarea requiera un especialista. Define cuándo
delegar, qué datos proporcionar, qué puede hacer el agente y qué debe
entregar.

El [revisor](reviewer/AGENT.md) lee los cambios recibidos y ordena los
problemas por impacto, con archivo, línea y pasos para verificarlos. Su
perfil en Claude permite `Read`, `Grep` y `Glob` y bloquea la terminal y la
edición. Proporciona el diff o los archivos que debe revisar.

Los 11 perfiles incluyen la configuración de Claude en la cabecera de la
fuente. El primer párrafo tras el título presenta el rol, los límites y el
resultado esperado. Claude recibe ese párrafo y un enlace a las
instrucciones detalladas. Los demás clientes usan sus propios archivos
YAML cuando están disponibles. Las referencias genéricas solo incluyen
`name` y `description` en la cabecera.

Las instalaciones nuevas usan la cabecera de Markdown. Si el proyecto
ya registraba un archivo `claude.yaml` aparte, la actualización usa la
cabecera del paquete para renovar el archivo intacto o restaurar el
ausente. Así se mantienen los límites de herramientas incluso para un
`AGENT.md` antiguo y personalizado. El YAML editado por el equipo se
conserva y tiene prioridad sobre la cabecera de Markdown.

Consulta la [compatibilidad](../COMPATIBILITY.md) para saber cómo encuentra
los perfiles cada cliente. Si un perfil no aparece, pide que se lea la
fuente de forma explícita. Los adaptadores están en `templates/clients/`.

| Perfil | Entrega |
| --- | --- |
| [Planificador](planner/AGENT.md) | Preguntas, alcance y un plan verificable. |
| [Implementador](implementer/AGENT.md) | Código, pruebas y documentación. |
| [Arquitecto de software](architect/AGENT.md) | Decisiones de arquitectura, contratos y riesgos. |
| [Especialista backend](backend-specialist/AGENT.md) | Implementación de servicios y contratos. |
| [Especialista frontend](frontend-specialist/AGENT.md) | Implementación de interfaces y flujos. |
| [Ingeniero de QA](qa-engineer/AGENT.md) | Estrategia de pruebas, más evidencia funcional y adversaria. |
| [Analista de rendimiento](performance-analyst/AGENT.md) | Mediciones comparables e investigación de cuellos de botella. |
| [Validador](validator/AGENT.md) | Resultado real de cada criterio de aceptación. |
| [Auditor de seguridad](security-auditor/AGENT.md) | Triaje y prueba de los controles. |
| [Documentador](documenter/AGENT.md) | Documentos coherentes con la entrega. |
| [Revisor](reviewer/AGENT.md) | Dictamen independiente sobre el estado final. |

El agente principal distribuye el contexto, asigna archivos a cada tarea
y reúne los resultados. Si el cliente impide la delegación anidada,
devuelve el siguiente paso al agente principal.
Consulta el [catálogo de comandos](../commands/README.md) para saber qué flujo
llama a cada rol y qué resultados recibe.

Concede solo las herramientas necesarias para cada rol. El planificador
lee archivos. Los validadores pueden usar la terminal para reunir pruebas
y deben preservar las fuentes. La terminal no aísla directorios. Aplica los
límites con los permisos del entorno y, si hace falta, un sandbox.

[reading-en]: ../../../../.pbai4devs/agents/README.md
[reading-pt]: ../../../pt-BR/kit/agents/README.md
[reading-es]: README.md
