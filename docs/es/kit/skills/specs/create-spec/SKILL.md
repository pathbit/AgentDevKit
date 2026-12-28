---
name: create-spec
description: Define con el usuario el alcance de un incremento y los criterios verificables para su aprobación.
language: es
---

# Crear una spec

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba las evidencias de la preparación en
`.pbai4devs/state/configuration/STATE.md`.
Una instalación actualizada desde una versión anterior sigue usando
`.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo existe; nunca crees
los dos. El PRD y el diseño requieren aprobación. UX/UI requiere aprobación o
una justificación aprobada de que no aplica. Antes de crear o cambiar la spec,
ejecuta:

```sh
node .pbai4devs/scripts/check-configuration/SCRIPT.mjs --preparation
```

El comando debe pasar, y las evidencias y decisiones deben ser válidas para el
incremento. Si falta una verificación o una aprobación, señala el primer paso
pendiente con `next-steps` y deja de escribir, incluidos los borradores.

Usa `update-documentation` para reutilizar lo que existe. Reúne preguntas sobre
el nombre (hasta 50 caracteres), el objetivo, los requisitos, los límites y las
dependencias, con los predecesores y su estado o “Ninguna”. Comprueba el
incremento en el roadmap y usa `manage-roadmap` si falta. Acuerda la
actualización si el slug ya existe.

Completa la [plantilla de spec](../../../templates/spec/TEMPLATE.md) en
`<documents.specs>/<slug>/SPEC.md`, con el nombre en el H1 y un slug en
minúsculas sin acentos, en el que se permiten números y guiones. Enlaza el PRD,
UX/UI, el diseño, el roadmap y las referencias externas. Indica los pendientes,
los elementos que no aplican y los documentos afectados. Para cada criterio de
aceptación, registra el ID (como AC-001), el requisito previo, los datos, el
método o comando, la aserción y la ruta de la prueba en
`.agent-tests/<spec>/<ejecucion>/`.
Comprueba los enlaces relativos y marca los comandos que todavía son solo
propuestas.

Una spec nueva o con cambios sustanciales queda en `status: draft`. Resuelve las
preguntas esenciales y obtén una aprobación explícita antes de registrar
`status: approved` y la evidencia. Mantén una aprobación válida si el cambio no
es sustancial. Tras la aprobación, acuerda la release si hace falta y actualiza
sus enlaces, dependencias y estado, conservando los demás elementos. Actualiza
los índices afectados y deriva el incremento aprobado a
[plan-delivery](../../../commands/plan-delivery/COMMAND.md).

[reading-en]: ../../../../../../.pbai4devs/skills/specs/create-spec/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/specs/create-spec/SKILL.md
[reading-es]: SKILL.md
