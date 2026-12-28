---
description: Contrato del informe ejecutable de la revisión de una entrega.
language: es
status: template
---

# Revisión de entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El informe es un único archivo JSON en
`.agent-tests/<referencia>/<ejecucion>/review.json`, sin copia en Markdown.
El comando [review-delivery](../../commands/review-delivery/COMMAND.md) da la
secuencia que lo genera, lo completa, lo sella y lo comprueba; esta página
enumera lo que acepta cada campo.

| Campo | Contrato |
| --- | --- |
| `version` | `1`. |
| `reference`, `execution` | Identificadores del cambio y de la ejecución. |
| `spec` | Ruta de la spec, o `null` para un cambio sin spec. |
| `snapshot` | Modo, HEAD, hashes, spec y documentos obligatorios que se revisaron. Lo genera el script: consérvalo. |
| `baseline` | Ruta y hash del alcance original, generados por `prepare`. |
| `documentation` | Ruta, decisión y justificación de cada documento. |
| `validation` | Criterio (ID como AC-001, también sin spec), método, requisito previo, aserción y prueba. |
| `review` | Revisor, estado y hallazgos sobre el estado final. |

- Decisión de documentación: `pending`, `updated`, `no-impact` o
  `not-applicable`. Declarar que no hay impacto o que no aplica exige una
  justificación.
- Estado de validación: `pending`, `passed`, `failed`, `not-run` o
  `not-applicable`. El gate solo aprueba un criterio que esté en `passed` y
  tenga evidencia.
- Un criterio de aceptación que no aplique exige revisar el alcance aprobado;
  marcarlo como `not-applicable` no lo dispensa.
- La evidencia queda en rutas relativas bajo la carpeta ignorada de la
  ejecución; el código de las pruebas sigue versionado.
- `review.status` pasa de `pending` a `approved` solo después de cerrar como
  `resolved` todos los hallazgos `open` y de revisar el estado final.

[reading-en]: ../../../../../.pbai4devs/templates/delivery-review/TEMPLATE.md
[reading-pt]: ../../../../pt-BR/kit/templates/delivery-review/TEMPLATE.md
[reading-es]: TEMPLATE.md
