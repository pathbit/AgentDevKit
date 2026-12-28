---
description: Descubrimiento de skills externas con la CLI oficial.
language: es
---

# Skills

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [Vercel Labs](https://github.com/vercel-labs/skills). MIT; Node 24+.
Configuración y canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/skills/TOOL.json).

```console
node .pbai4devs/tools/skills/SCRIPT.mjs install
node .pbai4devs/tools/skills/SCRIPT.mjs run find testing
node .pbai4devs/tools/skills/SCRIPT.mjs run add vercel-labs/agent-skills --list
```

Usa `find` y `add <origen> --list` para el descubrimiento. Las importaciones
siguen `create-skill` y `sync-agents`, y conservan el origen en `.pbai4devs`.
`use <origen>@<skill>` sin `--agent` imprime el prompt sin instalar ni lanzar
otro agente.
`add` sin `--list`, `update` y `sync` cambian skills, enlaces, copias o locks;
requieren una petición específica. La telemetría está desactivada con
`DISABLE_TELEMETRY=1`; el estado está en `.local/state/` mediante
`XDG_STATE_HOME`.

[Operaciones comunes y plataformas](../README.md).

[reading-en]: ../../../../../.pbai4devs/tools/skills/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/skills/README.md
[reading-es]: README.md
