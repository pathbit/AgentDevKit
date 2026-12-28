---
name: create-prd
description: Define con el usuario el problema, el público, el alcance y los criterios de éxito del producto.
language: es
---

# Crear el PRD

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba la preparación y sus evidencias en
`.pbai4devs/state/configuration/STATE.md`. Una instalación actualizada desde una
versión anterior sigue usando `.pbai4devs/state/configuracao/ESTADO.md` cuando
ese archivo existe; nunca crees los dos. Si la preparación no está probada,
deriva a `configure-project` antes de escribir o de preguntar sobre el producto.
La configuración técnica puede quedar pendiente. Usa los clientes y el idioma
guardados, salvo que la solicitud elija otra cosa. Revisa los archivos antes de
informar lagunas.

Usa `update-documentation` y reutiliza lo que existe. Reúne preguntas sobre el
problema, el público, los objetivos, el alcance, los requisitos, las
restricciones, las prioridades y los criterios de éxito. Usa hechos, decisiones
del usuario y supuestos explícitos.
Crea el documento cuando empiece el producto. Completa las lagunas en
`documents.prd` con la [plantilla de PRD](../../../templates/prd/TEMPLATE.md).

Un PRD nuevo o con cambios sustanciales queda en `status: draft`. Resuelve las
decisiones esenciales, confirma quién es el responsable si hay dudas, obtén una
aprobación explícita y registra la evidencia con `status: approved`. Conserva
las aprobaciones válidas. Vuelve a evaluar UX/UI, diseño y specs, y reábrelos
solo con un impacto sustancial probado y con autorización. Registra un pendiente
cuando el impacto sea incierto. Actualiza el README y el roadmap cuando se vean
afectados.

Con un PRD aprobado, usa `next-steps` para derivar a UX/UI o para identificar el
paso siguiente si la experiencia ya está aprobada o exenta con una
justificación aprobada. Sigue la regla de calidad. Sincroniza solo si cambian
los recursos de los agentes.

[reading-en]: ../../../../../../.pbai4devs/skills/product/create-prd/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/product/create-prd/SKILL.md
[reading-es]: SKILL.md
