---
name: create-ux-ui
description: Define recorridos y criterios de experiencia e interfaz, o documenta que UX/UI no aplica.
language: es
---

# Crear UX/UI

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba la preparación y sus evidencias en
`.pbai4devs/state/configuration/STATE.md`, y que el PRD esté aprobado con
evidencia. Una instalación actualizada desde una versión anterior sigue usando
`.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo existe; nunca crees
los dos. Si hay lagunas, deriva la primera a `configure-project` o `create-prd`
antes de escribir. Reutiliza los documentos existentes con
`update-documentation`.

Reúne preguntas sobre usuarios, recorridos, interfaces, accesibilidad,
plataformas, estados, referencias y cómo validar la experiencia. Completa las
lagunas en `documents.ux_ui` con la
[plantilla](../../../templates/ux-ui/TEMPLATE.md)
y enlaza el PRD. Si la interfaz parece fuera del alcance, confírmalo con el
usuario y registra el motivo. Distingue lo que existe en el proyecto del
contenido de la plantilla.

Un documento nuevo o con cambios sustanciales queda en `status: draft`.
Resuelve las decisiones esenciales, obtén una aprobación explícita y registra la
evidencia con `status: approved` o `status: not-applicable`, según la decisión.
Conserva las aprobaciones válidas. Evalúa el diseño y las specs dependientes, y
reábrelos solo con un impacto sustancial probado y con autorización. En caso de
duda, registra un pendiente. Actualiza el roadmap, el README y los documentos
afectados según el impacto.

Tras la aprobación, deriva el paso pendiente con `next-steps`. Sigue la regla
de calidad. Sincroniza solo si cambian los recursos de los agentes.

[reading-en]: ../../../../../../.pbai4devs/skills/product/create-ux-ui/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/product/create-ux-ui/SKILL.md
[reading-es]: SKILL.md
