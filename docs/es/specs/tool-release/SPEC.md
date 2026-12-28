---
description: Actualización segura de agent-browser y recuperación por versión.
---

# Actualización de herramienta y versiones

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

agent-browser pasó a distribuir los ejecutables en paquetes opcionales por
plataforma. La actualización debe funcionar sin perder las instalaciones
existentes.

## Criterios de aceptación

- AC-001: El instalador acepta las estructuras anterior y actual de
  agent-browser, valida los ejecutables adecuados a la plataforma y comprueba
  la versión instalada.
- AC-002: Las rutas no válidas o incompletas se rechazan antes del cambio; los
  fallos preservan la instalación anterior y no atraviesan enlaces inseguros.
- AC-003: Cada release y cada paquete del flujo apunta al tag de la misma
  versión; la documentación explica cómo consultar una versión y simular su
  uso.
- AC-004: Las pruebas automatizadas cubren las estructuras y los fallos, y el
  CI verifica Linux, Windows y macOS en la matriz configurada antes de la
  publicación.

[reading-en]: ../../../specs/tool-release/SPEC.md
[reading-pt]: ../../../pt-BR/specs/tool-release/SPEC.md
[reading-es]: SPEC.md
