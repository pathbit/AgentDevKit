---
description: Orientación y verificación del orden previo a la implementación.
---

# Orden previo a la implementación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El proyecto debe partir de decisiones de producto y diseño, pasar por roadmap y
spec y terminar la configuración técnica antes del código de la aplicación.

## Criterios de aceptación

- AC-001: `next` orienta el roadmap y la spec antes de la configuración técnica
  y no presupone la aprobación ni elige una spec ambigua.
- AC-002: La verificación previa informa de un bloqueo si el estado de
  preparación o de configuración falta, no es válido o está pendiente; no
  modifica Git.
- AC-003: Las skills exigen pruebas de la infraestructura antes de implementar
  y registran como pendientes las pruebas de una aplicación que todavía no
  existe.
- AC-004: Los proyectos existentes, los archivos humanos, los enlaces y el
  índice se preservan; las pruebas y la revisión cubren decisiones, lagunas y
  reanudación.

El estado registrado no demuestra por sí solo la evidencia. Las instrucciones y
los scripts no impiden que un agente que los ignore escriba de forma
arbitraria; esa protección depende de los permisos o hooks del cliente usado.

[reading-en]: ../../../specs/preimplementation-order/SPEC.md
[reading-pt]: ../../../pt-BR/specs/preimplementation-order/SPEC.md
[reading-es]: SPEC.md
