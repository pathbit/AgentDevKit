---
description: Especificación de un incremento.
language: es
status: draft
---

# Nombre de la spec

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Por definir.

## Requisitos funcionales

Por definir.

## Requisitos no funcionales

Por definir.

Cuando haya un requisito de rendimiento, acuerda antes de implementar la carga,
el entorno, la métrica y el límite de aceptación. Registra las tolerancias de
corrección, errores y recursos; en el plan de verificación, indica la línea
base, el comando, las repeticiones y cómo comparar los resultados. Usa
percentiles solo cuando sean pertinentes.

## Alcance y fuera de alcance

Por definir.

## Restricciones técnicas

Por definir.

## Criterios de aceptación

| Criterio | Resultado observable |
| --- | --- |
| AC-001 | Por definir. |

## Plan de verificación

Define la prueba antes de implementar. La evidencia queda en
`.agent-tests/<spec>/<ejecucion>/`; el código de las pruebas se versiona.

| Criterio | Método/comando | Requisito previo | Aserción | Evidencia | Estado |
| --- | --- | --- | --- | --- | --- |
| AC-001 | Por definir | Por definir | Por definir | Por definir | pending |

Indica la URL o el flujo para web, la aplicación y la acción para escritorio, o
el comando real para lógica o API. La aserción describe qué prueba el resultado;
un código de salida por sí solo no prueba el comportamiento. Registra `passed`,
`failed`, `not-run` o `not-applicable` en el único informe de revisión.
`not-applicable` no aprueba un criterio de aceptación: revisa el alcance con el
usuario antes de eliminarlo. Todo criterio que se mantenga exige `passed` y
evidencia antes de terminar.

## Impacto en la documentación

[Documentos y ejemplos que tendrán que cambiar; si no hay impacto, regístralo en
la revisión con su justificación.]

## Dependencias de otras specs

Por definir.

## Referencias y aprobación

PRD, UX/UI, diseño y configuración vigentes: Por definir. Aprobación: pendiente.

[reading-en]: ../../../../../.pbai4devs/templates/spec/TEMPLATE.md
[reading-pt]: ../../../../pt-BR/kit/templates/spec/TEMPLATE.md
[reading-es]: TEMPLATE.md
