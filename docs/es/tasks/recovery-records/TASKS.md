---
description: Tareas del componente de validación de registros de recuperación.
status: in progress
---

# Registro de recuperación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Spec: [recovery-records](../../specs/recovery-records/SPEC.md).
Release: pendiente.

- [x] Definir el formato y los límites de los registros inmutables.
- [x] Implementar y probar el validador puro en macOS y Linux, incluido un
  historial sintético de mil operaciones y entradas corruptas.
- [x] Verificar la creación exclusiva concurrente en el sistema de archivos
  local.
- [-] Revisar el diff y validar el componente en Windows.
- [-] Clasificar los comandos para la futura barrera: el componente aislado
  cubre opciones de la CLI, pero no bloquea las mutaciones ni clasifica el sync
  directo.
- [ ] Integrar la publicación, la lectura segura, el respaldo y el bloqueo en
  la CLI y en el sync.
- [ ] Corregir y probar los once escenarios estrictos de recuperación y
  limpieza.

Evidencias locales: `.agent-tests/recovery-records/prova-5bq7Fj/`.
Las pruebas locales no demuestran el comportamiento en sistemas de archivos de
red.

[reading-en]: ../../../tasks/recovery-records/TASKS.md
[reading-pt]: ../../../pt-BR/tasks/recovery-records/TASKS.md
[reading-es]: TASKS.md
