---
description: Compatibilidad con repositorios públicos y ejemplos incrementales.
status: approved
version: 0.0.13
---

# Proyectos reales y ejemplos incrementales

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Validar la instalación y el mantenimiento del paquete en commits fijos de
proyectos reales, preservando sus configuraciones y su índice Git. Demostrar el
flujo de producto, diseño y tres specs en dos proyectos nuevos, con resultados
locales ignorados.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | Probar los siete repositorios, con los commits registrados. |
| AC-002 | Probar init repetido, update, sync y preservación en los clones. |
| AC-003 | Proteger las cachés ante excepciones de Git, preservando texto e índice. |
| AC-004 | Producto y diseño antes de las tres specs de cada proyecto nuevo. |
| AC-005 | Documentar la reproducción, los límites y las salidas ignoradas. |
| AC-006 | Pasan las pruebas de regresión, el paquete y la revisión independiente. |

Las pruebas de compatibilidad no ejecutan ni compilan las aplicaciones
externas. Las aprobaciones de producto y la revisión en los ejemplos son
simuladas. El código de prueba se versiona; los clones, los proyectos generados
y las evidencias quedan fuera de Git.

[reading-en]: ../../../specs/real-projects/SPEC.md
[reading-pt]: ../../../pt-BR/specs/real-projects/SPEC.md
[reading-es]: SPEC.md
