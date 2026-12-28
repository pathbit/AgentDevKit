---
description: Reúne preguntas y produce un plan verificable para la entrega.
language: es
---

# Planificar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: el objetivo o la ruta de la spec, las restricciones y las decisiones
existentes.
Sin este contexto, reúne las preguntas antes de proponer una implementación.

Invoca al [planificador](../../agents/planner/AGENT.md). Este usa
[next-steps](../../skills/project/next-steps/SKILL.md) para identificar
la fase y derivar el trabajo a las skills de producto, diseño o spec. En un
proyecto existente, lee los documentos reales antes de usar plantillas.

Cuando el alcance lo justifique, consulta al
[arquitecto](../../agents/architect/AGENT.md) sobre límites, alternativas,
riesgos y decisiones de diseño. Identifica tareas independientes, dependencias,
responsables de archivos y pruebas necesarias; incluye backend, frontend, QA,
seguridad y rendimiento cuando corresponda. Planifica los subagentes según la
capacidad del cliente, sin adelantar fases posteriores del producto.

Salida: alcance, preguntas, tareas, dependencias, archivos y pruebas de cada
criterio. Envíalo al agente principal para obtener las aprobaciones pendientes.
Con la spec y el plan aprobados, entrégalos junto con los criterios de
aceptación a [implement-delivery](../implement-delivery/COMMAND.md).

[reading-en]: ../../../../../.pbai4devs/commands/plan-delivery/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/plan-delivery/COMMAND.md
[reading-es]: COMMAND.md
