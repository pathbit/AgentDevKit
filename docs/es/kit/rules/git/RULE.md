---
trigger: model_decision
description: Aplícala al inspeccionar, preparar, integrar o publicar cambios de Git.
language: es
---

# Reglas de Git

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

En las consultas que no cambian nada, define `GIT_OPTIONAL_LOCKS=0` en el
entorno del subproceso para reducir las actualizaciones opcionales. Esto no
garantiza que el índice se conserve exactamente: incluso `git diff` puede
actualizarlo. Cuando se exija esa conservación, usa solo métodos que hayan
demostrado ser seguros para el repositorio; sin ellos, no ejecutes la consulta e
informa la limitación. La variable no sustituye los bloqueos que necesitan las
operaciones que cambian Git.

Usa Conventional Commits (`tipo(alcance): descripción`, alcance opcional),
también en los checkpoints y merges; marca los cambios incompatibles con `!` o
`BREAKING CHANGE:`. El autor y el committer deben ser el usuario, nunca un
agente; comprueba las identidades efectivas y no añadas coautoría ni
identificación de agentes. Si la identidad del usuario no está clara, pregunta.
No cambies la configuración de Git ni reescribas autores humanos existentes. Los
agentes de programación nunca firman commits con GPG, SSH ni un trailer. Cuando
se exija una firma criptográfica, debe firmar la persona responsable.

Antes de publicar, revisa el contenido, los resultados de las comprobaciones y
el estado remoto; no hagas push de tareas incompletas ni uses push forzado.
Consulta la skill correspondiente en `.pbai4devs/skills/git/`.

[reading-en]: ../../../../../.pbai4devs/rules/git/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/git/RULE.md
[reading-es]: RULE.md
