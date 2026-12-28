---
trigger: always_on
description: La documentación y la revisión forman parte de toda entrega implementada.
language: es
---

# Documentación de la entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Antes de crear, organizar o cambiar documentación, usa `update-documentation`:
haz inventario de lo que ya existe y léelo. Reutiliza rutas y formatos;
completa las lagunas sin borrar, mover ni reemplazar archivos con plantillas.
En las instrucciones de agentes existentes, añade solo la referencia del kit;
conserva el texto, los nombres y los metadatos humanos, incluso ante colisiones
de nombres.

Después de implementar, sigue `update-documentation` y el comando
`review-delivery` antes del commit o del merge. Usa las plantillas de la fase
actual; registra con su justificación las decisiones de «sin impacto» y resuelve
los hallazgos de la revisión independiente. Un cambio sin spec también necesita
criterios y evidencias verificables; esto no exime de los requisitos previos
para implementar funcionalidades.

[reading-en]: ../../../../../.pbai4devs/rules/documentation/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/documentation/RULE.md
[reading-es]: RULE.md
