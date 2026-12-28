---
description: Configuración de servidores MCP por proyecto y sincronización por cliente.
language: es
---

# MCP en el proyecto

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Empezar en el directorio del proyecto

Abre la terminal en la raíz del espacio de trabajo. Si el kit aún no está
instalado en el proyecto, ejecuta `init` con la versión que vas a usar para
MCP. La CLI escribe las declaraciones en `.pbai4devs/mcp/servers.json`, incluso
cuando el ejecutable `agentdevkit` se instaló de forma global. El archivo tiene
`schemaVersion: 1` y un objeto `servers` indexado por el ID de cada servidor.
También puedes editar este JSON directamente.

Usa `@latest` cuando la versión publicada ya muestre `mcp` en su ayuda. Para
reproducir el flujo, usa el número de una versión compatible en lugar de
`latest`. Para probarlo antes de la publicación, pasa a `npx` la ruta del
tarball candidato. Sustituye la ruta de ejemplo por el archivo que recibiste.

```console
npx --yes @pathbit/agentdevkit@latest --help
npx --yes --package="/ruta/agentdevkit-candidate.tgz" -- agentdevkit mcp list
```

Con `npx`, añade el servidor y revisa el plan antes de sincronizar.

```console
npx --yes @pathbit/agentdevkit@latest mcp add openai-docs --url https://developers.openai.com/mcp
npx --yes @pathbit/agentdevkit@latest mcp list
npx --yes @pathbit/agentdevkit@latest sync --dry-run --json
npx --yes @pathbit/agentdevkit@latest sync
npx --yes @pathbit/agentdevkit@latest sync --check
```

Si ya tienes `agentdevkit` en tu `PATH`, puedes ejecutar el mismo flujo con
`agentdevkit mcp add …`, `agentdevkit mcp list` y `agentdevkit sync`.
En cualquiera de los dos modos, `mcp set` sustituye la declaración de un ID
existente y `mcp remove` elimina la declaración. Ejecuta `sync` después de cada
cambio que quieras aplicar y `sync --check` para ver si queda algo pendiente.
Para usar `npx` en los ejemplos siguientes, sustituye `agentdevkit` por
`npx --yes @pathbit/agentdevkit@latest` o por la llamada que use tu tarball.

## Declarar un servidor local o autenticado

Si tu proyecto ya tiene un servidor MCP por stdio, pon el comando y los
argumentos después de `--`. Usa `--from` para importar una definición JSON, por
ejemplo al sustituir la declaración de `project-tools`.

```console
agentdevkit mcp add project-tools -- node ./scripts/mcp-server.mjs
agentdevkit mcp list
agentdevkit mcp set project-tools --from ./project-mcp.json
agentdevkit mcp remove openai-docs
agentdevkit sync
agentdevkit sync --check
```

Por ejemplo, para un servidor HTTP que usa un token, en un proyecto con Codex
seleccionado, guarda esta definición en `project-mcp.json` con la URL de tu
servidor. Proporciona `MCP_TOKEN` en el entorno del cliente.

```json
{
  "type": "http",
  "url": "https://mcp.example.com/mcp",
  "headers": {
    "Authorization": "Bearer ${MCP_TOKEN}"
  },
  "clients": ["codex"]
}
```

Una declaración HTTP usa `type: "http"` con `url`. Una declaración stdio usa
`type: "stdio"` con `command` y admite `args` y `env`. El campo opcional
`clients` limita la proyección a los ID indicados entre los clientes
seleccionados en el proyecto. Ejecuta `sync` o `doctor` para comprobar qué
campos y filtros de herramientas son compatibles.

## Trabajar en otro espacio de trabajo

Pasa `--target` en cada comando cuando la terminal esté en otra carpeta. La
ruta de `--from` es relativa al directorio de la terminal, y las opciones de
AgentDevKit para un servidor stdio van antes de `--`.

```console
agentdevkit mcp list --target "../otro-proyecto"
agentdevkit mcp add project-tools --target "../otro-proyecto" -- node ./scripts/mcp-server.mjs
agentdevkit sync --target "../otro-proyecto"
agentdevkit sync --check --target "../otro-proyecto"
```

## Dónde escribe la sincronización

El manifiesto, los archivos nativos y el estado de sincronización quedan en el
espacio de trabajo elegido. Cuando Claude Code u OpenCode 2 está instalado y
admite registrar la declaración en el ámbito del proyecto, el kit puede usar el
comando nativo `claude mcp add-json --scope project` u `opencode mcp add` en un
directorio temporal privado. Solo las entradas verificadas se aplican junto con
los demás cambios del espacio de trabajo. Si el cliente no está, es
incompatible o solo tiene un comando global, el kit usa el archivo nativo del
proyecto. `sync --dry-run` y `sync --check` leen el plan sin llamar a los
clientes nativos.

Codex lee `.codex/config.toml`, Claude lee `.mcp.json` y Copilot CLI lee
`.mcp.json` cuando existe, o `.github/mcp.json` en los demás proyectos.
La sincronización informa de conflictos si el archivo de la raíz fuera a ocultar
entradas propias de Copilot o a impedir que se apliquen el alcance y los filtros
declarados.
VS Code usa `.vscode/mcp.json` para los MCP del editor, y OpenCode 2 lee
`mcp.servers` en `opencode.json(c)`. La sincronización conserva los ajustes
existentes y registra las entradas gestionadas en
`.pbai4devs/mcp/managed.local.json`. El cliente decide si confía en el proyecto
y se encarga del arranque del servidor, la autenticación y las llamadas MCP.

[Compatibilidad](../COMPATIBILITY.md)

[reading-en]: ../../../../.pbai4devs/mcp/README.md
[reading-pt]: ../../../pt-BR/kit/mcp/README.md
[reading-es]: README.md
