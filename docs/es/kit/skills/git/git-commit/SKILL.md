---
name: git-commit
description: Crea un commit con los cambios que el usuario haya seleccionado.
language: es
---

# git-commit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba el estado, el diff, los cambios preparados y las identidades efectivas
con `git var GIT_AUTHOR_IDENT` y `git var GIT_COMMITTER_IDENT`. Para una
consulta de solo lectura que deba conservar exactamente los bytes del índice, no
des por hecho que status o diff son seguros: usa un método probado para el
repositorio o indica la limitación. No ejecutes comandos de escritura cuando la
solicitud sea solo una consulta.
Sigue la regla compartida
`.pbai4devs/rules/git/RULE.md` para la identidad, el mensaje y la firma.
El autor y el committer deben ser el usuario; no atribuyas autoría ni coautoría
a agentes de programación ni añadas su identificación al mensaje.
Prepara solo los archivos autorizados y evaluados en la revisión de la entrega;
no quites cambios del índice sin autorización. Una edición sin preparar puede
quedar fuera del commit sin eliminar la versión preparada. Consulta el comando
`.pbai4devs/commands/review-delivery/COMMAND.md` y, después de preparar los
archivos, ejecuta `review-delivery check-commit <informe> [otros-informes...]`
mediante el selector:

```sh
node .pbai4devs/scripts/review-delivery/SCRIPT.mjs check-commit <informe>
```

Sustituye `<informe>` por la ruta del archivo y añade otros informes como
argumentos. Cada archivo preparado debe tener una revisión sellada.
Si no has consultado los informes o el historial, di que no se verificaron.
Si falla o el índice cambia, detente y repite la verificación. Crea el commit
solo con los criterios, la documentación y la revisión aprobados. Comprueba el
autor, el committer y el mensaje; no incluyas trabajo incompleto ni cambios de
otras personas.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-commit/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/git/git-commit/SKILL.md
[reading-es]: SKILL.md
