---
description: Resolución segura de los destinos de instalación.
---

# Destinos de instalación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El instalador debe mantener la ruta solicitada y preservar los proyectos
existentes, incluso cuando trabaja con directorios temporales en macOS.

## Criterios de aceptación

- AC-001: Los destinos inexistentes preservan todos los nombres y su orden,
  incluso cuando el primer componente está directamente bajo la raíz.
- AC-002: Los alias temporales del sistema esperados en macOS funcionan para la
  instalación y la consulta sin modificar el índice ni el `.gitignore` del
  proyecto.
- AC-003: Se rechazan los destinos que atraviesan enlaces humanos, incluidos
  los señalados por variables de entorno; las rutas reservadas siguen
  protegidas.
- AC-004: Las pruebas de regresión, la revisión independiente y el CI cubren
  los escenarios pertinentes en Linux, Windows y macOS.

[reading-en]: ../../../specs/target-paths/SPEC.md
[reading-pt]: ../../../pt-BR/specs/target-paths/SPEC.md
[reading-es]: SPEC.md
