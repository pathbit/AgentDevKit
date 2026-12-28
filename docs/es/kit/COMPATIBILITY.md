---
description: Clientes compatibles, qué descubre cada uno por su cuenta y límites que cambian el resultado.
language: es
---

# Compatibilidad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Los recursos están en `.pbai4devs`; cada cliente seleccionado recibe archivos
cortos que apuntan a ellos. El cliente solo descubre por su cuenta lo marcado
como "sí"; en los demás casos, abre el archivo en `.pbai4devs` por su ruta.

| Cliente | ID (alias) | Carpeta del proyecto | Skills | Perfiles | Comandos | Reglas |
| --- | --- | --- | --- | --- | --- | --- |
| Codex | `codex` | `.agents/skills`, `.codex` | sí | no: el subagente nativo es TOML | no | no |
| Claude | `claude` (`claude-code`) | `.claude` | sí | sí | sí | sí: `always_on`; `glob` exige `paths` en `claude.yaml` |
| Cursor | `cursor` | `.cursor` | sí | sí | sí | sí (`.mdc`) |
| Copilot | `copilot` (`vscode`) | `.github` | sí | sí (`.agent.md`) | sí, como skill de uso manual | sí: `always_on` y `glob` en `instructions/` |
| OpenCode V2 | `opencode` | `.opencode` | sí | sí | sí | no |
| Antigravity | `antigravity` | `.agents` | sí | sí | no | sí |
| ZCode | `zcode` | `.zcode` | sí | sí | sí | no |
| Kimi Code | `kimi` (`kimi-code`) | `.kimi-code` | sí | sí | no: requiere un plugin | no |
| MiniMax Code | `minimax` | `.minimax` | sí | no | no | no |
| MiMo Code | `mimo` (`xiaomi`) | `.mimocode` | sí | sí | sí | no |
| DeepSeek Harness | `deepseek` | `.dsh` | sí | no | no | no |

## Elegir clientes

En la instalación, usa `init --agents codex,claude`; después, usa `agents`,
`agents add <ids>`, `agents remove <ids>` o `agents <lista>`. `all` selecciona
todos los clientes; `none`, el valor predeterminado, instala solo `.pbai4devs`
y `AGENTS.md`. Los nombres de carpetas no son ID. `update` y `sync` reutilizan
la selección guardada, y una carpeta compartida se mantiene mientras algún
cliente seleccionado la necesite.

## Límites que cambian el resultado

- Cargar el archivo corto del cliente no prueba que se haya leído la fuente.
  Cuando deba aplicarse una regla o un perfil, abre el archivo en `.pbai4devs`.
- Las reglas `manual` y `model_decision` no tienen activación automática
  comprobada en Claude ni en Copilot: quedan para lectura explícita (en
  Copilot, en `.github/rules`).
- Claude: cuando una skill y un comando tienen el mismo nombre
  (`update-documentation`, `document-legacy`, `prepare-dev`, `next-steps`), la
  barra ejecuta la skill; para el comando, abre su `COMMAND.md`. En Copilot, el
  comando con el mismo nombre pasa a ser `/command-<nombre>`.
- Copilot: el kit escribe solo en el `.github` del proyecto. `~/.copilot` y
  `.github/copilot/` son del usuario; `.vscode` es opcional. Usa skills, no
  `.prompt.md`, para las rutinas invocables. Para dejar fuera de Git los
  archivos generados en `.github`, usa las [reglas de abajo](#copilot-y-git).
- Copilot CLI también lee `.agents/skills`, `.claude/skills` y
  `.claude/rules`, y Cursor lee skills de las carpetas de otros clientes: con
  varios clientes seleccionados, el mismo recurso puede llegar por dos vías; la
  lista del editor muestra los nombres repetidos.
- Al agrupar skills: OpenCode busca hasta seis niveles de profundidad; en Kimi,
  una carpeta que ya tiene un `SKILL.md` no sirve como categoría; Claude,
  Copilot, MiniMax, ZCode y DeepSeek usan `skills/<nombre>`, sin subcarpetas.
- El YAML del cliente junto a la fuente (`cursor.yaml`, `claude.yaml`, etc.)
  prevalece sobre `trigger`. Un archivo del equipo en el destino solo se
  complementa si su front matter es idéntico a ese YAML (en Copilot, `applyTo`
  y, si existe, `description` como literales entre comillas); un alcance
  distinto o ambiguo bloquea la sincronización.
- El kit elimina un archivo de cliente solo cuando puede probar que lo generó y
  que nadie lo editó. Si el archivo está en el índice de Git, la operación se
  bloquea; si fue editado, permanece, puede seguir activo y requiere revisión
  manual.
- Un formato documentado no es una ejecución comprobada: prueba el
  descubrimiento, la invocación y el resultado en el cliente antes de declarar
  lista la integración. En Copilot CLI, si la versión los ofrece,
  `copilot skill list` y `copilot instruction list` en la raíz del repositorio
  muestran lo que se descubrió.

## Copilot y Git

Versiona las fuentes en `.pbai4devs`. Para que los archivos de Copilot queden
solo en local, pon estas reglas en el `.gitignore` de la raíz. El resto de
`.github` (workflows, Actions, plantillas y `CODEOWNERS`) sigue versionado.

```gitignore
/.github/skills/
/.github/agents/
/.github/instructions/
/.github/prompts/
/.github/rules/
/.github/copilot/
/.github/hooks/
/.github/copilot-instructions.md
```

## Migrar carpetas heredadas

Para una instalación anterior a `0.0.36` que usaba solo Gemini CLI: haz una
vista previa con `agentdevkit update --agents antigravity --dry-run`; si lo
prefieres, usa el ID de otro cliente que liste `agentdevkit agents`, o `none`.
`update` conserva los demás clientes seleccionados; `antigravity-legacy` y
`kimi-legacy` pasan a ser `antigravity` y `kimi`. El kit lee `.agent`, `.kimi`
y `.gemini` solo para reconocer instalaciones antiguas: elimina lo que puede
probar que generó y conserva el resto, incluidos los archivos que difieren del
índice de Git.

Fuentes oficiales de cada cliente: el campo `sources` de
`templates/clients/ADAPTERS.json`.

[reading-en]: ../../../.pbai4devs/COMPATIBILITY.md
[reading-pt]: ../../pt-BR/kit/COMPATIBILITY.md
[reading-es]: COMPATIBILITY.md
