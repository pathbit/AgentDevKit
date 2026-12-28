---
description: Validación y archivado de deltas con la CLI de OpenSpec.
language: es
---

# OpenSpec

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El plugin instala la [CLI de OpenSpec, de Fission AI][source], bajo la
[licencia MIT][license]. El instalador obtiene `@fission-ai/openspec` y
comprueba el binario `openspec` con `--version`. La instalación requiere
selección explícita.

En la raíz de un proyecto que tenga AgentDevKit instalado:

```console
npx @pathbit/agentdevkit plugins install openspec
npx @pathbit/agentdevkit plugins check openspec
```

En un proyecto con un cambio de OpenSpec terminado, sustituye `my-change` por el
ID del cambio y revisa el delta antes de ejecutar el archivado.

```console
node .pbai4devs/tools/bin/openspec.mjs validate my-change --type change --strict
node .pbai4devs/tools/bin/openspec.mjs archive my-change --yes
```

El archivado aplica los deltas aprobados a las specs actuales y mueve el cambio
a `openspec/changes/archive/`. `--yes` confirma la escritura sin preguntar.
Para adoptar OpenSpec en un proyecto nuevo, elige y ejecuta su flujo de
preparación por separado. El plugin deja la configuración de OpenSpec en manos
del proyecto.

[Documentación de la CLI][cli] · [Herramientas](../README.md)

[source]: https://github.com/Fission-AI/OpenSpec
[license]: https://github.com/Fission-AI/OpenSpec/blob/v2.1.1/LICENSE
[cli]: https://github.com/Fission-AI/OpenSpec/blob/v2.1.1/docs-lab/reference/cli.md

[reading-en]: ../../../../../.pbai4devs/tools/openspec/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/openspec/README.md
[reading-es]: README.md
