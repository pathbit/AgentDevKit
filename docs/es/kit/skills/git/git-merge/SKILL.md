---
name: git-merge
description: Integra ramas cuyo trabajo esté completo y verificado.
language: es
---

# git-merge

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba el origen, el destino, el historial, las identidades, los mensajes,
los cambios locales y los resultados de las comprobaciones; integra solo tareas
completas según AGENTS.md. Si los commits que se van a integrar nombran a
agentes como autores o coautores, infórmalo y no los integres.

Cuando haya una implementación o un control obligatorio, ejecuta esto por
separado en la rama de origen:

```sh
node .pbai4devs/scripts/review-delivery/SCRIPT.mjs check-merge \
  --target-branch refs/heads/<rama> <review.json> [otros...]
```

La comprobación exige un fast-forward, cobertura de todo el diff y snapshots que
correspondan al commit de origen; cualquier fallo bloquea la integración.
Registra los hashes de origen y destino devueltos y confirma ambos justo antes
del merge, con comandos que detengan la ejecución ante cualquier fallo; no
enmascares el estado.
Confirma también que `git symbolic-ref HEAD` es la ref de destino y que HEAD
coincide con el hash de destino validado. Si alguna confirmación falla, detente;
si cambian los hashes, repite la revisión y la comprobación. Integra con
`git merge --ff-only <hash-de-origen-validado>`. Estas comprobaciones no son
atómicas. La comprobación rechaza enlaces, submódulos, archivos ejecutables y
salidas de Git de más de 64 MiB; informa los bloqueos sin esquivarlos. Conserva
el trabajo fuera del alcance.
Si el resultado integrado difiere del contenido revisado, haz una nueva revisión
y nuevas comprobaciones antes de terminar. Sin una implementación, sigue los
criterios aplicables.

Si se crea un commit de merge, comprueba las identidades efectivas y sigue
`.pbai4devs/rules/git/RULE.md` para la identidad, el mensaje y la firma.
Conserva los cambios, resuelve los conflictos dentro del alcance autorizado y
respeta las protecciones de rama.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-merge/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/git/git-merge/SKILL.md
[reading-es]: SKILL.md
