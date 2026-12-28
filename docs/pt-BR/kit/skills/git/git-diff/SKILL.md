---
name: git-diff
description: Examina e resume alterações Git.
language: pt-BR
---

# git-diff

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Examine os diffs preparados e não preparados conforme o pedido, incluindo
arquivos não rastreados quando relevantes. Use `GIT_OPTIONAL_LOCKS=0` nas
consultas, mas não presuma que preserve os bytes do índice: `git diff` ainda
pode atualizá-lo. Se a preservação exata for exigida, não execute uma consulta
sem método comprovadamente seguro para o repositório; informe a limitação.
Uma cópia do índice, por si só, não comprova preservação de `sharedindex` em
repositórios com split-index.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-diff/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/git/git-diff/SKILL.md
