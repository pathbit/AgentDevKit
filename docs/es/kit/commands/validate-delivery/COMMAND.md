---
description: Produce las pruebas de la entrega y prepara la revisión independiente.
language: es
---

# Validar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: criterios, diff, pruebas existentes, entorno e instrucciones de
ejecución.
Si falta una aplicación o herramienta, registra los criterios afectados y
continúa con las pruebas viables.

Invoca al [validador](../../agents/validator/AGENT.md) con
[verify-work](../../skills/project/verify-work/SKILL.md).
Este usa [run-script](../../skills/project/run-script/SKILL.md) y las
comprobaciones reales definidas en el proyecto. No hay un comando de pruebas
universal.

Según el riesgo, involucra a [QA](../../agents/qa-engineer/AGENT.md),
[seguridad](../../agents/security-auditor/AGENT.md) y
[rendimiento](../../agents/performance-analyst/AGENT.md). Cubre casos de éxito,
límite y fallo, permisos e integración cuando corresponda. En backend, ejercita
contratos y datos; en interfaces, prueba flujos reales en el navegador o en
escritorio. En rendimiento, registra entorno, carga, métricas y la comparación
con el objetivo. No inventes objetivos ni marques como aprobado nada que no se
haya ejecutado.

Salida: el resultado de cada criterio, comandos y pruebas en `.agent-tests/`.
El código de prueba y los fixtures se pueden versionar. El validador devuelve
los fallos al implementador y entrega las pruebas al agente principal. Cuando
los criterios estén probados, sigue
[review-delivery](../review-delivery/COMMAND.md) para cerrar la documentación,
la revisión independiente y el control de entrega.

[reading-en]: ../../../../../.pbai4devs/commands/validate-delivery/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/validate-delivery/COMMAND.md
[reading-es]: COMMAND.md
