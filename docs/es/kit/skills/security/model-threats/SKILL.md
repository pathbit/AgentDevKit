---
name: model-threats
description: Identifica los activos, las fronteras de confianza y las amenazas del alcance aprobado.
language: es
---

# Modelar amenazas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Lee los documentos de producto, el diseño y el código relacionados. Reúne
primero las preguntas sobre datos, actores, operaciones privilegiadas y límites
del entorno. Registra qué es un hecho, una hipótesis o información que falta;
no inventes arquitectura.

Mapea los activos, las entradas, los flujos y las fronteras de confianza. Para
cada amenaza, describe la precondición, la ruta de abuso, el impacto, el control
y la prueba observable.
Prioriza lo que el diseño permite realmente: acceso entre usuarios, escalada de
privilegios, fugas de datos, inyección y abuso de recursos.

Usa la [plantilla de revisión](../../../templates/security-review/TEMPLATE.md)
como apoyo y al [auditor](../../../agents/security-auditor/AGENT.md) para la
revisión. Si el proyecto necesita un documento permanente, acuerda su ubicación
con el usuario y sigue
[update-documentation](../../project/update-documentation/SKILL.md).
Los borradores y las evidencias permanecen en `.agent-tests/security/`.

Salida: amenazas priorizadas, controles existentes, lagunas y criterios de
prueba.
El modelo de amenazas orienta
[review-security](../review-security/SKILL.md); no demuestra que los controles
se hayan implementado o probado.

[reading-en]: ../../../../../../.pbai4devs/skills/security/model-threats/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/security/model-threats/SKILL.md
[reading-es]: SKILL.md
