---
description: Mantiene documentos y ejemplos coherentes con un cambio verificado.
language: es
---

# Actualizar la documentación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: el cambio, las evidencias y los documentos relacionados.
Invoca al [documentador](../../agents/documenter/AGENT.md) con la
[skill](../../skills/project/update-documentation/SKILL.md) correspondiente.

Este inventaría y lee el material, propone adiciones para cada ruta, actualiza
solo los hechos confirmados y verifica enlaces y ejemplos. Los scripts pasan por
[run-script](../../skills/project/run-script/SKILL.md).

Salida: decisiones sobre cada documento, diff y pruebas locales para el agente
principal.
Si ya hay una entrega o una revisión en curso, devuelve el resultado a ese
flujo. Para una tarea de documentación suelta, usa el
[control de entrega](../review-delivery/COMMAND.md) para la revisión
independiente.

[reading-en]: ../../../../../.pbai4devs/commands/update-documentation/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/update-documentation/COMMAND.md
[reading-es]: COMMAND.md
