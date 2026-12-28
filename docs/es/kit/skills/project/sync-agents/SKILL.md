---
name: sync-agents
description: Actualiza o comprueba catálogos y referencias tras cambios en los recursos compartidos.
language: es
---

# Sincronizar agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Después de crear, cambiar, mover o eliminar una fuente de agentes, usa la CLI de
la versión instalada con Node.js 24+. El [comando sync][command] explica
cuándo usar el plan de la CLI, y el [manual del script][script] cubre el uso
directo.

```sh
agentdevkit sync --dry-run --json
agentdevkit sync --json
agentdevkit sync --check --json
```

Revisa el plan, los conflictos y `preserved` antes de aplicar. Conserva los
archivos que pertenecen al usuario, los enlaces opacos, las reglas de ignore y
el índice de Git. `--force` respeta los mismos límites. Revisa la copia de
seguridad antes de restaurar cualquier archivo.

Las fuentes están en `.pbai4devs`. La sincronización genera los catálogos y las
referencias para los clientes guardados. Para cambiar la selección, usa
`agents`. Trata los archivos JSON derivados y el manifiesto generado como
salidas. Las plantillas, scripts, herramientas, estado, pruebas y documentos
permanecen en el hub o en el proyecto, fuera de los espejos.

[command]: ../../../commands/sync/COMMAND.md
[script]: ../../../scripts/sync-agents/README.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/sync-agents/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/sync-agents/SKILL.md
[reading-es]: SKILL.md
