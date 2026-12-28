---
description: Sincronización segura con recursos y cambios propios del proyecto.
---

# Sincronización segura

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Los proyectos pueden tener archivos propios y recursos adicionales a los del
paquete. Los comandos deben preservar ese contenido al instalar, actualizar y
sincronizar.

## Criterios de aceptación

- AC-001: Los recursos humanos o modificados en el hub y en los clientes se
  preservan, incluso en colisiones y con `--force`.
- AC-002: La limpieza elimina solo las salidas obsoletas con propiedad
  comprobada; no se eliminan las carpetas ni los archivos adicionales del
  equipo.
- AC-003: La sincronización no descarta un contenido divergente preparado en el
  índice; se preservan el `.gitignore` de la raíz y los datos humanos.
- AC-004: `init`, `update`, `sync`, las consultas y las opciones están
  documentados con sus efectos sobre archivos, respaldos, selección de clientes
  y Git.
- AC-005: Las pruebas ejercitan instalaciones existentes, obsolescencia,
  colisiones, ejecución repetida, Git y fallos; el CI cubre Linux, Windows y
  macOS.

[reading-en]: ../../../specs/safe-synchronization/SPEC.md
[reading-pt]: ../../../pt-BR/specs/safe-synchronization/SPEC.md
[reading-es]: SPEC.md
