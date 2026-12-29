---
name: create-agent
description: Crea o actualiza perfiles de agentes compartidos y sus referencias.
language: es
---

# Crear un agente

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Edita `.pbai4devs/agents/<nombre>/AGENT.md` como fuente única. Conserva
las instrucciones y los permisos existentes. Define la entrada y quién
recibe el resultado. Consulta el [revisor](../../../agents/reviewer/AGENT.md),
que necesita el diff proporcionado y trabaja sin acceso a la terminal.

1. En la cabecera YAML, define `name` y usa `description` para indicar
   cuándo delegar. Para Claude, enumera las herramientas imprescindibles
   en `tools`, bloquea las innecesarias en `disallowedTools` y elige `model`
   y `color`. Precarga solo las skills necesarias. El implementador usa
   `skills: [implement-spec]`.
2. Tras el H1, deja una línea en blanco y escribe un párrafo autónomo en
   texto plano de hasta 500 caracteres. Indica el rol, los límites y el
   resultado esperado. Coloca los procedimientos y los enlaces a las
   skills en los párrafos siguientes. Claude recibe el primer párrafo y
   un enlace a la fuente.
3. Conserva el archivo `claude.yaml` del usuario junto a la fuente.
   Sustituye la cabecera completa de Claude, así que comprueba sus
   permisos por separado. Los 11 perfiles del kit prescinden de ese
   archivo. Mantén los YAML de los demás clientes, incluido Antigravity.
   Las cabeceras genéricas solo usan `name` y `description`.
   Mantén la política registrada por instalaciones anteriores al actualizar.
4. Deja los hooks desactivados de forma predeterminada. Revisa cada hook
   solicitado antes de configurarlo explícitamente. Comprueba la
   configuración local sin conexión con
   `node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe`.
5. Actualiza el índice y la guía. Ejecuta `sync` y `sync --check` con la
   CLI, también después de cambiar el nombre de un perfil o eliminarlo.
   Deja que la CLI regenere el manifiesto. Comprueba los permisos, el
   prompt y los enlaces generados para cada cliente seleccionado. Si el
   cliente no encuentra el perfil, pide que se lea la fuente.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-agent/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-agent/SKILL.md
[reading-es]: SKILL.md
