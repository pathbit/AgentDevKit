---
name: create-rule
description: Crea o actualiza reglas compartidas y sus referencias.
language: es
---

# Crear una regla

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Define la finalidad, el contexto y la activación. Crea o actualiza
`.pbai4devs/rules/<nombre>/RULE.md` con `description` y una activación
explícita.
Conserva los alcances y mapea las diferencias sin ampliar la activación en
silencio.
Elige el `trigger` de la fuente compartida según su alcance:
`always_on`, `model_decision`, `glob` o `manual`. La descripción orienta
`model_decision`, y `glob` requiere `globs`.
Mantén las adaptaciones para otros clientes en archivos YAML junto a la fuente.
El manifiesto se genera; no lo edites a mano. Comprueba los valores en la
[guía de compatibilidad](../../../COMPATIBILITY.md).

Actualiza el índice y la guía, sigue la regla de calidad y termina con
`sync-agents`, también después de renombrar o eliminar reglas. Comprueba la
activación cuando sea posible e indica cuándo hay que leer la fuente de forma
explícita.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-rule/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-rule/SKILL.md
[reading-es]: SKILL.md
