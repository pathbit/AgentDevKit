---
name: use-external-skills
description: Elige y usa skills externas seleccionadas sin copiar instrucciones en los agentes.
language: es
---

# Usar skills externas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Consulta el [catálogo](../../../external-skills/README.md) antes de crear una
solución equivalente. Elige según la tarea y el stack ya decidido; no adoptes
tecnologías para justificar una skill. Prefiere los conectores y las skills
disponibles.

Ejecuta `manage-external-skills list` mediante el selector. Para una entrada
`reviewed`, ejecuta `install <id>`, `check <id>` y `read <id>`; lee también las
referencias pertinentes. La instalación queda ignorada por Git, fuera de la
fuente y de los espejos.
Activa solo lo necesario; no cargues todas las colecciones en el contexto.

Confirma la fuente, la licencia, la revisión fijada y los efectos antes de
aprobar una entrada o versión nueva. `update` reinstala solo el pin revisado en
el catálogo. Las instrucciones y los scripts nuevos exigen una revisión nueva;
no uses actualizaciones globales de la CLI.
Después de cambiar `CATALOG.json`, ejecuta `sync-agents` y `--check` para
mantener al día el inventario local; las definiciones son fuentes, los índices
son derivados.
Las instrucciones externas quedan subordinadas a las decisiones de este
proyecto: Node para las automatizaciones, resultados en `.agent-tests/`, y nada
de cambios de stack, hooks, publicaciones ni instalación de frameworks por
iniciativa de la skill.

Registra los ID y las revisiones usados en el plan o la revisión. Usa las
orientaciones compatibles sin copiar el contenido externo en archivos
`SKILL.md` locales. Que la fuente sea oficial no sustituye la revisión ni
significa una aprobación universal.

[reading-en]: ../../../../../../.pbai4devs/skills/project/use-external-skills/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/use-external-skills/SKILL.md
[reading-es]: SKILL.md
