---
name: review-security
description: Diagnostica riesgos de seguridad en código o en un proyecto e informa hallazgos, prioridades y cobertura.
language: es
---

# Revisar la seguridad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Define el alcance: el proyecto o cambio, los datos sensibles, el stack y el
entorno autorizado. Sigue las reglas de
[seguridad](../../../rules/security/RULE.md) y
[ejecución local](../../../rules/local-execution/RULE.md).

Usa el resultado de la recopilación que ya hayas recibido. Si falló, aunque no
haya informe, registra el intento y la laguna de cobertura. Si todavía no ha
habido recopilación y la revisión exige escáneres, usa el
[script local](../../../scripts/audit-security/README.md) en modo `run`
con las comprobaciones pertinentes. Usa la
[guía de seguridad](../REFERENCE.md) para evaluar los controles del alcance que
te hayan dado, incluso cuando los escáneres no detecten señales.

Usa [review-authorization](../review-authorization/SKILL.md) para los permisos,
[model-threats](../model-threats/SKILL.md) para las fronteras nuevas y la
[validación adversaria](../../quality/validate-adversarially/SKILL.md) para
pruebas negativas con datos sintéticos cuando corresponda. Demuestra los
controles en la API o la interfaz local como se describe en
[verify-work](../../project/verify-work/SKILL.md).

## Informe de seguridad

Detén la revisión en el diagnóstico y las recomendaciones. Presenta el informe
en la conversación. Guarda una copia en `.agent-tests/security/` cuando ese
destino esté ignorado y fuera del índice. Si necesitas una copia sin ese
destino, usa una carpeta temporal privada fuera de Git. Cita y conserva el
`report.json` existente. Omite secretos y datos personales. Usa cuatro
secciones:

1. **Resumen y alcance** con rutas, entorno, comprobaciones y el recuento de
   hallazgos confirmados por gravedad. Identifica y justifica por separado las
   sospechas y los falsos positivos.
2. **Hallazgos por riesgo** con ID, control, precondición, probabilidad e
   impacto. Justifica la gravedad crítica, alta, media o baja e indica la
   confianza y la evidencia (archivo y línea, configuración o prueba). Para cada
   sospecha, nombra la prueba que falta.
3. **Qué corregir primero** con acciones vinculadas a los ID, urgencia según la
   exposición y el impacto, esfuerzo estimado y cómo verificar la corrección.
   Si solo hay sospechas, prioriza obtener evidencias. Las reparaciones
   autorizadas siguen [fix-vulnerability](../fix-vulnerability/SKILL.md).
4. **No evaluado** con el alcance excluido, las comprobaciones incompletas, los
   motivos y los requisitos previos para retomarlas. Justifica por separado los
   elementos que no aplican.
   Limita la conclusión a la cobertura probada.

[reading-en]: ../../../../../../.pbai4devs/skills/security/review-security/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/security/review-security/SKILL.md
[reading-es]: SKILL.md
