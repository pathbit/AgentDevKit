---
name: create-skill
description: Crea o actualiza instrucciones compartidas para una tarea recurrente con decisiones propias.
language: es
---

# Crear una skill

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Busca primero una skill existente o una referencia seleccionada que cubra la
tarea. Crea o actualiza `.pbai4devs/skills/<grupo>/<nombre>/SKILL.md`. Usa un
`name` igual al nombre de la carpeta, con letras minúsculas, números y guiones.
En `description`, di cuándo usar la skill de forma que se distinga de las
opciones parecidas.

Incluye el resultado esperado, las decisiones y restricciones del proyecto y la
prueba que demuestra la calidad. Deja que el agente elija cómo hacer el trabajo
cuando haya alternativas válidas. Reutiliza las reglas, scripts y plantillas
existentes.
Enlaza las referencias más largas en el punto donde se necesiten.

Sigue la regla de calidad y usa `verify-work` para comprobar la estructura y el
comportamiento relevante. Actualiza las guías y los puntos de entrada afectados.
Genera los índices con `sync-agents` y ejecuta `--check` por separado.
Informa el código de salida, las advertencias y los límites. Una referencia
demuestra que el archivo está integrado. El descubrimiento real depende del
cliente. Presenta el resultado para su revisión, respetando las aprobaciones ya
dadas.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-skill/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/create-skill/SKILL.md
[reading-es]: SKILL.md
