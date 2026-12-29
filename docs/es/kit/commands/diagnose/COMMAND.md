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

Usa `--no-docker-probe` para consultar los
[hooks de Claude Code](https://code.claude.com/docs/en/hooks) sin red.
En `claudeHooks`, `project` y `local` cuentan las acciones reconocidas por
evento en `.claude/settings.json` y `.claude/settings.local.json` por separado.
`disabled` indica que ese archivo solicita `disableAllHooks`. Consulta la
configuración de la sesión en `/hooks` en Claude Code. El diagnóstico no combina
configuraciones, registra o ejecuta hooks ni muestra comandos o argumentos.

`agents.markers` cuenta los archivos Markdown directamente en `.claude/agents`
con una línea que empieza por la clave `hooks` en la cabecera de metadatos.
La búsqueda es textual y puede omitir otras formas de YAML. La lectura omite
enlaces y limita cada archivo a 64 KiB y el directorio a 64 entradas. Si aparece
`unverified`, revisa localmente el origen y el motivo indicados. El recuento
puede ser parcial. Omite los valores privados en los informes.

Salida: tipo de proyecto, SO, herramientas disponibles y pendientes. Resume los
resultados; guarda los informes en `.agent-tests/` cuando haga falta. Usa
[prepare-dev](../prepare-dev/COMMAND.md) si la solicitud incluye reparación o
preparación.

[reading-en]: ../../../../../.pbai4devs/commands/diagnose/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/diagnose/COMMAND.md
[reading-es]: COMMAND.md
