---
description: Nombre en inglés para la carpeta de estado compartido.
---

# Carpeta de estado

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

La carpeta de primer nivel pasa de `.pbai4devs/estado` a `.pbai4devs/state`.
Contiene estado de instalación y configuración, no memoria de conversaciones.
Los nombres internos no cambian.

## Criterios de aceptación

- AC-001: Las instalaciones nuevas usan `state`, y los recursos, la
  documentación, las exclusiones y el paquete apuntan a ella, sin exponer el
  estado local en el paquete ni en Git.
- AC-002: La actualización de instalaciones antiguas preserva la selección, el
  idioma, las decisiones, el contenido humano y los permisos; los conflictos y
  los enlaces inseguros no causan pérdidas ni sobrescrituras silenciosas.
- AC-003: La simulación, la repetición, los fallos y la recuperación preservan
  los archivos, el índice Git y el `.gitignore` del proyecto. Los scripts
  independientes identifican de forma coherente las instalaciones antiguas y
  las nuevas.
- AC-004: Las pruebas locales, el CI en Linux, Windows y macOS y la revisión
  independiente verifican el comportamiento y los límites de la migración.

[reading-en]: ../../../specs/state-directory/SPEC.md
[reading-pt]: ../../../pt-BR/specs/state-directory/SPEC.md
[reading-es]: SPEC.md
