---
description: Servidores MCP del proyecto y sincronización para clientes de código.
language: es
---

# MCP en el proyecto

## Empezar en el directorio del proyecto

Abre una terminal en la raíz del espacio de trabajo. Si el kit aún no está
instalado en el proyecto, ejecuta `init` con la versión que vas a usar
para MCP. La CLI guarda las declaraciones en `.pbai4devs/mcp/servers.json`,
incluso cuando `agentdevkit` está instalado globalmente. El archivo contiene
`schemaVersion: 1` y un objeto `servers` con el ID de cada servidor como
clave. También puedes editar este JSON directamente.

Usa `@latest` cuando la versión publicada muestre `mcp` en la ayuda.
Para reproducir el flujo, sustituye `latest` por el número de una versión
compatible. Si quieres probarlo antes de la publicación, pasa a `npx`
la ruta del tarball candidato. Sustituye la ruta de ejemplo por la del
archivo que recibiste.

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

Si ya tienes `agentdevkit` en el `PATH`, ejecuta el mismo flujo con
`agentdevkit mcp add …`, `agentdevkit mcp list` y `agentdevkit sync`.
En ambos casos, `mcp set` sustituye la declaración de un ID existente
y `mcp remove` la retira. Ejecuta `sync` después de cada cambio que quieras
aplicar y `sync --check` para comprobar si quedan cambios pendientes.
Para usar `npx` en los ejemplos siguientes, sustituye `agentdevkit` por
`npx --yes @pathbit/agentdevkit@latest` o por la invocación con tu tarball.

## Declarar un servidor local o con autenticación

Si tu proyecto ya tiene un servidor MCP por stdio, pon el comando y los
argumentos después de `--`. Usa `--from` para importar una definición JSON,
por ejemplo, al sustituir la declaración de `project-tools`.

```console
agentdevkit mcp add project-tools -- node ./scripts/mcp-server.mjs
agentdevkit mcp list
agentdevkit mcp set project-tools --from ./project-mcp.json
agentdevkit mcp remove openai-docs
agentdevkit sync
agentdevkit sync --check
```

Por ejemplo, para un servidor HTTP que requiere un token y un proyecto que
tiene Codex seleccionado, guarda esta definición en `project-mcp.json`
con la URL de tu servidor. Proporciona `MCP_TOKEN` en el entorno del cliente.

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

Una declaración HTTP usa `type: "http"` con `url`. Una declaración stdio
usa `type: "stdio"` con `command` y admite `args` y `env`. El campo opcional
`clients` limita la proyección a los IDs indicados entre los clientes
seleccionados en el proyecto. Consulta `sync` o `doctor` para comprobar
qué campos y filtros de herramientas son compatibles.

## Trabajar en otro espacio de trabajo

Pasa `--target` en cada comando cuando la terminal esté en otro directorio.
La ruta de `--from` se calcula desde el directorio de la terminal. Coloca
las opciones de AgentDevKit para un servidor stdio antes de `--`.

```console
agentdevkit mcp list --target "../otro-proyecto"
agentdevkit mcp add project-tools --target "../otro-proyecto" -- node ./scripts/mcp-server.mjs
agentdevkit sync --target "../otro-proyecto"
agentdevkit sync --check --target "../otro-proyecto"
```

## Dónde se guarda la configuración

El manifiesto, los archivos nativos y el estado de sincronización quedan en
el espacio de trabajo elegido. Si Claude Code u OpenCode 2 está instalado y
admite el registro en el ámbito del proyecto, el kit puede usar
`claude mcp add-json --scope project` u `opencode mcp add` en un directorio
temporal privado. Las entradas verificadas se aplican junto con los demás
cambios del proyecto. Si el cliente está ausente, es incompatible o solo
dispone de un comando global, el kit usa el archivo nativo del proyecto.
`sync --dry-run` y `sync --check` consultan el plan sin invocar clientes nativos.

Codex lee `.codex/config.toml` y Claude lee `.mcp.json`. Copilot CLI lee
`.mcp.json` cuando existe y recurre a `.github/mcp.json` en otros proyectos.
La sincronización informa de conflictos si el archivo raíz ocultaría entradas
propias de Copilot o impediría aplicar el alcance o los filtros declarados.
VS Code usa `.vscode/mcp.json` para servidores gestionados por el editor y
OpenCode 2 lee `mcp.servers` en `opencode.json(c)`. La sincronización conserva
la configuración existente y registra sus entradas en
`.pbai4devs/mcp/managed.local.json`. El cliente gestiona la confianza del
proyecto, el inicio del servidor, la autenticación y las llamadas MCP.

[Compatibilidad](../COMPATIBILIDADE.md)
