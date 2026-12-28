---
name: git-diff
description: Examina y resume los cambios de Git.
language: es
---

# git-diff

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Examina los diffs preparados y sin preparar según lo solicitado, incluidos los
archivos sin seguimiento cuando sean relevantes. Usa `GIT_OPTIONAL_LOCKS=0` en
las consultas, pero no des por hecho que eso conserva los bytes del índice:
`git diff` todavía puede actualizarlo. Si se exige una conservación exacta, no
ejecutes una consulta sin un método que haya demostrado ser seguro para el
repositorio; indica la limitación.
Una copia del índice no demuestra por sí sola que se conserve `sharedindex` en
repositorios con split-index.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-diff/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/git/git-diff/SKILL.md
[reading-es]: SKILL.md
