---
description: Identifica el entorno local y la estructura del proyecto sin hacer cambios.
language: es
---

# Diagnosticar

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: el proyecto actual. Con Node.js 24+ disponible, ejecuta directamente
[diagnose-environment](../../../../../.pbai4devs/scripts/diagnose-environment/)
y [inspect-project](../../../../../.pbai4devs/scripts/inspect-project/), sin
`--check`:

```sh
node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs
node .pbai4devs/scripts/inspect-project/SCRIPT.mjs
```

Si no se permite el acceso a la red y no está probado que el contexto de Docker
sea local, pasa `--no-docker-probe` al diagnóstico. Si falta un runtime, informa
el requisito previo. Este paso solo inspecciona y no inicia la aplicación.
Interpreta la disponibilidad informada; un código de salida cero no aprueba
dependencias ausentes ni herramientas aún sin verificar.

Salida: tipo de proyecto, SO, herramientas disponibles y pendientes. Resume los
resultados; guarda los informes en `.agent-tests/` cuando haga falta. Usa
[prepare-dev](../prepare-dev/COMMAND.md) si la solicitud incluye reparación o
preparación.

[reading-en]: ../../../../../.pbai4devs/commands/diagnose/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/diagnose/COMMAND.md
[reading-es]: COMMAND.md
