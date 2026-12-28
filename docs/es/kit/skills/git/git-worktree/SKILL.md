---
name: git-worktree
description: Crea o inspecciona worktrees para trabajar en paralelo.
language: es
---

# git-worktree

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Comprueba los worktrees y las ramas existentes. Para agentes en paralelo, crea
worktrees con ramas auxiliares separadas; conserva los cambios e integra solo el
trabajo completo y verificado.

Inspecciona sin editar contenido y sigue la
[regla de Git](../../../rules/git/RULE.md): incluso las consultas pueden cambiar
el índice.
Crear otro worktree en un directorio adecuado y en una rama disponible no exige
hacer commit, stash ni generar parches de los cambios existentes.
Los diffs simples no incluyen los archivos sin seguimiento.
Conserva el índice y el contenido, y no recomiendes esas acciones sin evaluar la
intención.
En `git status --short`, `AM` significa un archivo añadido al índice y después
modificado en el árbol de trabajo.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-worktree/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/git/git-worktree/SKILL.md
[reading-es]: SKILL.md
