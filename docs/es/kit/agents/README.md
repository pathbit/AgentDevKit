---
description: Finalidad y creación de los perfiles de agentes.
language: es
---

# Agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El perfil compartido usa metadatos portables. Los archivos YAML junto a la
fuente adaptan campos y permisos a cada cliente. La integración usa
`templates/clients/`, fuera de las instrucciones distribuidas a los proyectos.
Consulta la [compatibilidad](../COMPATIBILITY.md) antes de prometer
descubrimiento.

Los perfiles definen rol, entrada, resultado, herramientas y límites. Usa
`create-agent` cuando una tarea justifique revisión o delegación especializada.
Cada perfil usa `<nombre>/AGENT.md`.

El [revisor](reviewer/AGENT.md) examina los cambios sin editarlos. Cada cliente
recibe el formato que define su adaptador. Cuando una entrada no se descubra
automáticamente, pide que se lea de forma explícita la fuente compartida.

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

El agente principal distribuye el contexto, limita los archivos de cada tarea
y reúne los resultados. Un perfil no necesita llamar a otro directamente:
cuando el cliente prohíba la delegación anidada, devuelve el próximo paso al
agente principal.
Consulta el [catálogo de comandos](../commands/README.md) para saber qué flujo
llama a cada rol y qué resultados recibe.

Los archivos complementarios limitan las herramientas donde el formato lo
permite. El planificador usa acceso de lectura; los validadores tienen una
terminal para producir evidencia, sin editar las fuentes. Permitir una terminal
no crea aislamiento por directorio. Respeta los permisos del entorno y no
trates las instrucciones como sustituto de un sandbox.

[reading-en]: ../../../../.pbai4devs/agents/README.md
[reading-pt]: ../../../pt-BR/kit/agents/README.md
[reading-es]: README.md
