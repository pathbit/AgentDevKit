---
description: Canaliza el levantamiento de un sistema existente y su documentación.
language: es
---

# Documentar un sistema existente

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Recibe el objetivo, el repositorio y los flujos o módulos relevantes. Aclara
solo las preguntas que cambien el alcance. Empieza por el inventario local de
`agentdevkit document --json`, o por la salida en borrador de
`agentdevkit document --markdown`.

Invoca al [documentador][perfil] con la [skill document-legacy][skill]. Pásale el
inventario y los documentos existentes. Ante una solicitud de solo lectura,
devuelve el levantamiento y sus limitaciones en tu respuesta. Cuando la
solicitud incluya edición, completa los documentos autorizados y verifica los
enlaces y las evidencias.

Entrega a la persona responsable el borrador del levantamiento, las referencias
de cada flujo, las lagunas y, si algo cambió, el diff y las pruebas para
[review-delivery][revision].

[perfil]: ../../agents/documenter/AGENT.md
[skill]: ../../skills/project/document-legacy/SKILL.md
[revision]: ../review-delivery/COMMAND.md

[reading-en]: ../../../../../.pbai4devs/commands/document-legacy/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/document-legacy/COMMAND.md
[reading-es]: COMMAND.md
