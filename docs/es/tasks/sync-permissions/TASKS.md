---
description: Tareas de preservación de permisos de temporales del sync.
status: in progress
---

# Permisos de temporales del sync

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Spec: [sync-permissions](../../specs/sync-permissions/SPEC.md). Release:
pendiente.

- [x] Reproducir el modo `666` en una fixture con destino `600` en macOS y
  Linux.
- [x] Corregir la creación del temporal sin cambiar la política de los archivos
  nuevos.
- [x] Probar 26 casos de modo, contenido y comprobaciones concurrentes en macOS
  y Linux. En la línea base, 18 de esos casos fallaron.
- [x] Repetir 12 suites de infraestructura en una copia aislada, ocho
  escenarios de madurez y pruebas de preservación; registrar un caso NTFS
  omitido.
- [-] Revisar el diff y actualizar la documentación y las evidencias.
- [ ] Validar Windows y la recuperación concurrente antes de una release.

Las pruebas quedan en `.agent-tests/sync-permissions/execucao-XZqfCZ/`. El
paquete candidato local superó seis operaciones en una fixture aislada; esto no
cambia la versión publicada. Las once pruebas estrictas de preservación siguen
fallando.

[reading-en]: ../../../tasks/sync-permissions/TASKS.md
[reading-pt]: ../../../pt-BR/tasks/sync-permissions/TASKS.md
[reading-es]: TASKS.md
