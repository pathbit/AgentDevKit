---
description: Instala y comprueba skills externas del catálogo revisado.
language: es
---

# Gestionar skills externas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Usa Node.js 24+ y prepara la CLI con
`node .pbai4devs/tools/skills/SCRIPT.mjs install`. Los comandos reciben un ID
del [catálogo](../../../../../.pbai4devs/external-skills/CATALOG.json):

```console
node .pbai4devs/scripts/manage-external-skills/SCRIPT.mjs list
node .pbai4devs/scripts/manage-external-skills/SCRIPT.mjs discover cloudflare-web-perf
node .pbai4devs/scripts/manage-external-skills/SCRIPT.mjs install cloudflare-web-perf
node .pbai4devs/scripts/manage-external-skills/SCRIPT.mjs check cloudflare-web-perf
node .pbai4devs/scripts/manage-external-skills/SCRIPT.mjs read cloudflare-web-perf
```

`list`, `check` y `read` no acceden a la red. `discover` lista la fuente fijada
usando la CLI oficial. `install` reutiliza la copia verificada; `update <id>`
aplica el pin revisado del catálogo o restaura el contenido modificado en local.
Revisa el origen, la licencia y las instrucciones antes de cambiar una entrada a
`reviewed`.

En la CLI del kit instalado, prepara el requisito previo con
`agentdevkit plugins install skills`. Usa `plugins info <id>` para ver el origen
y el estado de revisión, y `plugins install <id>` o `plugins check <id>` para
trabajar con la entrada revisada. Las entradas candidatas son para evaluación.

Las descargas usan `skills add` con `--agent universal --copy --yes`, en una
carpeta aislada. El gestor comprueba origen, SHA, ruta y contenido; conserva la
instalación anterior cuando falla la preparación. No llama a `skills update`, no
ejecuta scripts de la skill y no cambia el catálogo ni los espejos.
La subcarpeta `.agents/skills` dentro de la descarga es el formato de la CLI
universal; permanece en la caché de `.pbai4devs` y no ocupa el espejo `.agents`
del proyecto.

[reading-en]: ../../../../../.pbai4devs/scripts/manage-external-skills/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/manage-external-skills/README.md
[reading-es]: README.md
