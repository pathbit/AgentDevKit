---
name: manage-roadmap
description: Informa el estado y organiza specs y entregas en releases.
language: es
---

# Gestionar el roadmap

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Lee el estado del proyecto (`.pbai4devs/state/configuration/STATE.md`) y sus
rutas. Una instalación actualizada desde una versión anterior sigue usando
`.pbai4devs/state/configuracao/ESTADO.md` cuando ese archivo existe; nunca crees
los dos. Al responder a una consulta, no cambies archivos: muestra la
preparación, las releases, las specs y las tareas con sus dependencias y
bloqueos.
Usa `[ ]`, `[-]` y `[x]` según las evidencias; informa los estados desconocidos.
Si la preparación solo está declarada, no la marques como hecha: informa la
prueba que falta y remite a `configure-project` antes del PRD, UX/UI o diseño.
Sin roadmap, di que todavía no se ha creado. No marques entregas como hechas sin
pruebas. Una tarea pendiente no demuestra que falten la implementación o las
pruebas. No afirmes que faltan artefactos o evidencias sin comprobarlo; informa
la laguna.
Para iniciar un producto sin preparación probada, remite a `configure-project`
antes de crear un PRD o un diseño. En un proyecto existente, comprueba las
evidencias y la intención: usa `prepare-dev` para ejecutarlo en local y conserva
las decisiones y documentos existentes al planificar el producto.
Consulta los campos `clients` y `language` de `state/agentdevkit.json`, sin leer
el archivo entero. En las consultas del roadmap, usa los valores guardados sin
pedir al usuario que los confirme o cambie; ocúpate de los cambios solo si el
usuario los solicita.

Antes de cambiar documentos, aplica el inventario de `update-documentation`.
Al planificar o actualizar, usa la plantilla solo para las lagunas de la ruta
acordada.
Registra objetivos, prioridades, etapas, dependencias y pendientes del PRD,
UX/UI y diseño. Mantén coherentes las referencias y los estados cuando apruebes
o revises documentos; no inventes alcance, fechas ni releases. Identifica las
specs del primer entregable por sus dependencias y pregunta por las decisiones
que falten.

Para una release planificada, acuerda el nombre, las prioridades y las
dependencias. Usa un slug en minúsculas sin acentos, con números y guiones, y la
plantilla de release en `<documents.releases>/<slug>/RELEASE.md`. Enlaza las
specs y las tareas, conserva los demás elementos y márcala como hecha solo
cuando todas las entregas y comprobaciones estén completas. La preparación
inicial no exige definir una release.

Sigue la regla de calidad e informa los archivos y los pendientes. Usa
`sync-agents` solo si cambian los recursos de los agentes; los cambios limitados
al roadmap, las releases o las tareas no requieren sincronizar.

[reading-en]: ../../../../../../.pbai4devs/skills/specs/manage-roadmap/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/specs/manage-roadmap/SKILL.md
[reading-es]: SKILL.md
