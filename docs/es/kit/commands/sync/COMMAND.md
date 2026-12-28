---
description: Actualiza o comprueba las referencias compartidas de los agentes.
language: es
---

# Sincronizar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: `sync` de la CLI usa las fuentes locales y no implica `--force`;
`update` usa las fuentes de la versión del paquete que ejecutes.
Requisito previo: Node.js 24+.

Sigue [sync-agents](../../skills/project/sync-agents/SKILL.md):
revisa el plan de la CLI, aplícalo y compruébalo. La reconstrucción repara las
referencias y elimina las salidas obsoletas cuya pertenencia al kit esté
demostrada. Se conservan los recursos adicionales, los ajustes, las carpetas y
los enlaces humanos, incluso ante colisiones de nombres. La copia de seguridad
local no sustituye el historial de Git.
Después de reparar, ejecuta también `--check`. Si la CLI no está en el PATH, usa
la versión registrada en `.pbai4devs/state/agentdevkit.json`. Añade
`sync --dry-run`, `sync` o `sync --check` al siguiente comando.

```sh
npx --yes --ignore-scripts --package=@pathbit/agentdevkit@VERSION agentdevkit
```

El script directo usa el manifiesto existente y no incluye automáticamente los
archivos YAML nativos nuevos. Respeta los clientes seleccionados. Para cambiar
la selección guardada, usa `agentdevkit agents <lista>`; sincronizar no activa
todos los clientes.

Salida: referencias actualizadas o las diferencias encontradas. Las plantillas,
los scripts, las herramientas, el estado, las pruebas, los documentos y las
guías quedan fuera de los espejos.

## Migrar comandos de Copilot

El formato heredado `format|.github|commands|prompt` (`formato|...` en un
manifiesto de una versión anterior) genera skills de comando, que se activan
manualmente, en `.github/skills/<nombre>/SKILL.md`. En un manifiesto mantenido
por el proyecto, sustituye este formato por
`format|.github|commands|command-skill`.

Si la sincronización rechaza una asignación explícita
`native|.github/prompts/...` (`nativo|...` en un manifiesto de una versión
anterior), comprueba a qué comando apunta. Conserva la fuente del comando en
`.pbai4devs/commands/`, usa el formato `command-skill` y retira del manifiesto
solo la línea de asignación que has sustituido.

Antes de aplicar, revisa `preserved` en la salida de `sync --dry-run --json`.
Los prompts propios o editados permanecen en el proyecto y pueden mantener
visible el aviso de migración de VS Code. Comprueba las rutas mostradas antes de
moverlos.
Después de aplicar, ejecuta `sync --check` e invoca el comando en Copilot con el
proyecto abierto.

[reading-en]: ../../../../../.pbai4devs/commands/sync/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/sync/COMMAND.md
[reading-es]: COMMAND.md
