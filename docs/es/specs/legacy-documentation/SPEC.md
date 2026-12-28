---
description: Descubrimiento y documentación del comportamiento de un sistema existente.
status: draft
---

# Documentar un sistema heredado

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El equipo necesita recuperar conocimiento del código y de las pruebas y
registrar el resultado en los documentos que ya usa. El objetivo inicial decide
si conviene mapear el comportamiento, preparar el entorno o planificar una
evolución.

## Criterios de aceptación

- **AC-001** La opción `--purpose document` encamina el propósito de
  documentación. `next --intent document` indica el relevamiento y, cuando está
  instalada, la skill responsable. La ejecución no interactiva sigue siendo
  posible.
- **AC-002** La CLI genera un borrador en Markdown y datos en JSON antes o
  después de instalar el kit. Registra evidencias y lagunas dentro de los
  límites de búsqueda.
  Preserva el código, los documentos y el estado de Git. Respeta la
  recuperación.
- **AC-003** La skill, el comando y el perfil `documenter` reutilizan los
  documentos y las plantillas nativos. Un flujo heredado se documenta con
  referencias cruzadas entre comportamiento, código y pruebas. Las inferencias
  quedan identificadas.
- **AC-004** El paquete pasa la revisión de recursos, las pruebas de la CLI,
  ensayos en proyectos existentes y nuevos y la verificación de distribución.

[reading-en]: ../../../specs/legacy-documentation/SPEC.md
[reading-pt]: ../../../pt-BR/specs/legacy-documentation/SPEC.md
[reading-es]: SPEC.md
