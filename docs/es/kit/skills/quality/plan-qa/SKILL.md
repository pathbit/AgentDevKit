---
name: plan-qa
description: Planifica y ejecuta comprobaciones de QA guiadas por riesgos y criterios de aceptación.
language: es
---

# Planificar QA

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Revisa los documentos de producto aprobados pertinentes y registra los
conflictos con el escenario antes de tratar criterios derivados como decisiones
aprobadas.
Para cada criterio de aceptación, identifica el comportamiento observable, los
riesgos, los datos, los requisitos previos y el entorno. Si una decisión bloquea
la prueba, acláralo; no inventes accesos, datos ni resultados. Continúa las
comprobaciones que no dependan de esa decisión.
No generalices el comportamiento de entradas no verificadas, ni siquiera cuando
leas el código: registra hipótesis y propón pruebas con datos representativos.

Elige casos positivos, negativos, de límite, de transición y de regresión
relevantes. Combina pruebas unitarias, de integración, de API, de navegador o de
escritorio según el producto y el riesgo; usa las herramientas existentes y
fixtures aislados. Las pruebas de contrato o los mocks no sustituyen una
integración real que no se haya ejecutado.

Para cada criterio, registra el comando o la acción, el resultado observado y el
estado **superado**, **fallido** o **no verificado**, con evidencias y
limitaciones.
Márcalo como superado solo cuando los datos y las aserciones demuestren el
criterio; el nombre y el éxito de una prueba no muestran por sí solos esa
cobertura.
Si solo pasaron algunos ejemplos del criterio, infórmalos y mantén el criterio
entero como no verificado hasta que se demuestre el resto.
Versiona el código de prueba y guarda los resultados en `.agent-tests/` o en un
directorio ignorado. Deriva las hipótesis de fallo a la
[validación adversaria](../validate-adversarially/SKILL.md).

[reading-en]: ../../../../../../.pbai4devs/skills/quality/plan-qa/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/quality/plan-qa/SKILL.md
[reading-es]: SKILL.md
