---
description: Canaliza un plan aprobado hacia su implementación dentro del alcance.
language: es
---

# Implementar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: spec y plan aprobados, responsables y criterios de aceptación.
Revisa los requisitos previos de
[implement-spec](../../skills/specs/implement-spec/SKILL.md).
Si falta una aprobación o una definición, vuelve a
[plan-delivery](../plan-delivery/COMMAND.md) en el primer paso pendiente.

Invoca al [implementador](../../agents/implementer/AGENT.md) con los archivos de
los que es responsable. Este usa la skill y las pruebas y herramientas del
proyecto, y registra las preguntas pendientes antes de decidir requisitos.

Para las tareas independientes, reparte el trabajo entre los subagentes
disponibles y autorizados, como
[backend](../../agents/backend-specialist/AGENT.md) y
[frontend](../../agents/frontend-specialist/AGENT.md). Da a cada uno contexto,
objetivo, dependencias, los archivos que solo él puede escribir y la prueba
esperada.
El agente principal integra los cambios, resuelve las interfaces y comprueba los
resultados. Sin soporte de delegación, ejecuta las tareas en secuencia e informa
esa limitación.

Salida: diff, criterios, comandos de ejecución, pruebas preliminares y
pendientes. Pasa este conjunto a
[validate-delivery](../validate-delivery/COMMAND.md).
Los fallos vuelven al implementador con la prueba que falló.

[reading-en]: ../../../../../.pbai4devs/commands/implement-delivery/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/implement-delivery/COMMAND.md
[reading-es]: COMMAND.md
