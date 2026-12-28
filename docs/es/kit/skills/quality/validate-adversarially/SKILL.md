---
name: validate-adversarially
description: Confirma o refuta hipótesis concretas de fallo en los requisitos, el cambio o las pruebas.
language: es
---

# Validar de forma adversaria

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Lee el alcance, el cambio y las evidencias. Prioriza las hipótesis de fallo
según su probabilidad e impacto. Considera datos no válidos, límites, permisos,
estados ausentes, dependencias y concurrencia cuando corresponda.

Prueba con datos y un entorno autorizados, prefiriendo el aislamiento y las
comprobaciones no destructivas. Usa una revisión independiente cuando esté
disponible y autorizada. Si no, haz una segunda lectura crítica e indica esa
limitación. Comprueba el código de salida de la prueba, también cuando filtres
la salida en un pipeline.
Deriva las cuestiones de seguridad a
[review-security](../../security/review-security/SKILL.md).

Informa el escenario, la observación, el impacto, la ubicación y la confianza.
Indica los fallos confirmados, las hipótesis y las pruebas pendientes.
Restringe la conclusión a la cobertura observada y trata como condicionales los
impactos sin exposición probada.
Repite la comprobación pertinente después de la corrección.

[reading-en]: ../../../../../../.pbai4devs/skills/quality/validate-adversarially/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/quality/validate-adversarially/SKILL.md
[reading-es]: SKILL.md
