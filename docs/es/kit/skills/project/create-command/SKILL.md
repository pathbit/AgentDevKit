---
name: create-command
description: Crea o actualiza comandos compartidos y sus referencias.
language: es
---

# Crear un comando

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Trata los comandos como puntos de entrada de casos de uso. Crea o actualiza
`.pbai4devs/commands/<nombre>/COMMAND.md` a partir de la
[plantilla](../../../templates/command/TEMPLATE.md): ajusta la descripción y el
H1, quita `status: template` y define la entrada, los valores por defecto, los
requisitos previos, la ejecución y la salida. Antes de ejecutar, reúne las
preguntas que cambiarían estos contratos.

Reutiliza skills para las decisiones y perfiles para las responsabilidades.
Indica quién recibe la salida, con qué prueba y en qué condición. Da los nombres
y argumentos de los scripts `.mjs` y usa `run-script` con Node.js 24+.
El selector directo no requiere npm por sí solo; comprueba por separado los
requisitos previos del bootstrap y del script objetivo.
Referencia las herramientas y carpetas necesarias; no copies código, binarios ni
instrucciones. Comprueba los contratos de los scripts y skills referenciados
antes de restringir argumentos; no afirmes que hay rechazos sin haberlos
verificado.
Comprueba la salida completa, incluidos los mensajes del runner, `stdout`,
`stderr`, el código de salida y el efecto de `--raw`; no describas solo la
salida del script como si fuera toda la salida del comando. `--raw` y `--plan`
antes del objetivo son opciones del runner; después del objetivo, son argumentos
del script. `--plan` no ejecuta el objetivo. Documenta esta distinción sin
prohibir opciones válidas; no generalices sobre el canal de errores más allá de
lo verificado. Conserva argumentos y documentos.

En Copilot, comprueba la skill de comando en `.github/skills/<nombre>/SKILL.md`.
Contiene metadatos, un título y el enlace a la fuente. El kit genera el
manifiesto. No prometas importación ni ejecución automática mediante Markdown.

Actualiza el índice y la guía, sigue las reglas de estructura y calidad y
termina con `sync-agents`, también después de renombrar o eliminar comandos.
Comprueba los argumentos y el descubrimiento; indica cuándo hay que leer la
fuente de forma explícita.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-command/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-command/SKILL.md
[reading-es]: SKILL.md
