---
name: next-steps
description: Identifica el estado actual y orienta la próxima acción útil del proyecto.
language: es
---

# Próximos pasos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Lee la solicitud, el estado guardado y los documentos existentes. Usa el idioma
que pida `AGENTS.md`. Sin esa indicación, mira el campo `language` al principio
de `.pbai4devs/state/agentdevkit.json`, sin leer el archivo entero, o usa
portugués.
Si la CLI está disponible, ejecuta `agentdevkit next --target . --json`.
Para un producto o una funcionalidad, añade `--intent product`; para preparar la
ejecución de un proyecto existente, usa `--intent run`. Para documentar lo que
ya existe, usa `--intent document` y deriva a
[document-legacy](../document-legacy/SKILL.md). Trata la respuesta como
orientación y comprueba los documentos y las evidencias. Si el comando falla, no
está disponible o no está permitido, informa la laguna e inspecciona los
archivos.
Para el trabajo de producto, revisa `.pbai4devs/state/configuration/STATE.md` y
las evidencias: si la preparación está pendiente, deriva a `configure-project`
antes del PRD; si no está probada, pide la confirmación necesaria. Una
instalación actualizada desde una versión anterior sigue usando
`.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo existe; nunca crees
los dos. Conserva los documentos y decisiones existentes. Para ejecutar un
proyecto existente, usa `prepare-dev`.
Cuando `next` apunte a referencias externas, ejecuta `next --integrations`
con la misma intención. Usa solo los artefactos pertinentes como insumo y
comprueba las aprobaciones en la fuente que el proyecto haya adoptado.

Cuando termines un paso, destaca el resultado, los pendientes o bloqueos y la
próxima acción con su comando o skill, en el formato de la
[regla de próximos pasos](../../../rules/next-steps/RULE.md).
Haz solo las preguntas que bloqueen el avance.
Continúa el trabajo ya autorizado; no reinicies fases completadas ni presentes
supuestos como aprobaciones.

Un proyecto nuevo sigue preparación → PRD → UX → diseño (arquitectura y
tecnología) → roadmap → spec aprobada → plan aprobado → configuración técnica →
implementación → revisión. UX puede marcarse como no aplicable, con una
justificación aprobada.
Un proyecto existente parte de sus evidencias actuales; instalar el kit no
autoriza a recrear documentos ni a reemplazar decisiones.
Si no queda nada pendiente en el alcance, dilo claramente.

[reading-en]: ../../../../../../.pbai4devs/skills/project/next-steps/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/next-steps/SKILL.md
[reading-es]: SKILL.md
