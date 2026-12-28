---
name: review-code
description: Examina un diff y sus pruebas para señalar defectos, regresiones y lagunas de cobertura.
language: es
---

# Revisar código

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Lee el diff, los contratos, los criterios de aceptación y las pruebas
pertinentes. Trabaja en modo de solo lectura cuando seas el
[revisor](../../../agents/reviewer/AGENT.md). Comprueba la cobertura antes de
afirmar que falta una prueba, y conserva los cambios de otras personas.

Prioriza los defectos concretos y las regresiones del cambio. Considera datos,
concurrencia, fallos, seguridad y despliegue según el riesgo. Usa
[validate-adversarially](../validate-adversarially/SKILL.md) cuando haya una
hipótesis concreta que refutar.

Para cada hallazgo, indica el archivo, la línea, el escenario, el impacto y la
evidencia.
Distingue las hipótesis de los hechos y limita la afirmación a los casos
demostrados. Indica lo que consultaste, lo que ejecutaste y los límites de la
revisión.

[reading-en]: ../../../../../../.pbai4devs/skills/quality/review-code/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/quality/review-code/SKILL.md
[reading-es]: SKILL.md
