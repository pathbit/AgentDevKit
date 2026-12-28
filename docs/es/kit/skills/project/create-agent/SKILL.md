---
name: create-agent
description: Crea o actualiza perfiles de agentes compartidos y sus referencias.
language: es
---

# Crear un agente

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Define el rol, cuándo delegar, la entrada, el resultado, las herramientas y los
límites. Crea o actualiza `.pbai4devs/agents/<nombre>/AGENT.md`, con metadatos
adecuados y un perfil conciso. Conserva las instrucciones y los permisos
existentes.
Enlaza las skills pertinentes e indica al perfil a quién devolver los
resultados.

Mapea el modo y los permisos en los archivos YAML nativos junto a la fuente;
mantén portable la cabecera compartida. Donde haya soporte, valídalos e informa
las diferencias de descubrimiento. Cuando no se reconozca un formato, pide que
se lea la fuente de forma explícita.
Para Antigravity, mantén sus archivos YAML específicos junto a `AGENT.md`.
El manifiesto se genera: no lo edites a mano. La sincronización genera las
referencias.

Actualiza el índice y la guía, sigue las reglas de estructura y calidad y
termina con `sync-agents` mediante la CLI, también después de renombrar o
eliminar perfiles; comprueba los metadatos nativos generados para cada cliente
seleccionado.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-agent/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-agent/SKILL.md
[reading-es]: SKILL.md
