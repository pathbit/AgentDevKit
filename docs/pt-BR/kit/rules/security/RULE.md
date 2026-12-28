---
trigger: always_on
description: Preserva controles de acesso, dados e entradas durante alterações.
language: pt-BR
---

# Segurança

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Ao tocar autenticação, permissões, dados, entradas ou dependências, use
[review-security](../../skills/security/review-security/SKILL.md).
Decisões de acesso pertencem ao servidor e ao recurso, não apenas à interface.
Revise RLS/policies em PostgreSQL e Security Rules em Firebase conforme a stack.

Valide entradas, use consultas parametrizadas e codifique saídas pelo contexto.
Uploads e limites de abuso exigem regras próprias. Não trate toda chave pública
como segredo nem exponha credenciais reais em código, bundles, logs ou provas.

Scanners indicam sinais; não substituem análise e testes de autorização.
Não suprima achados sem triagem, não desative controles para fazer testes passar
e não declare segurança para um cenário não executado.

[reading-en]: ../../../../../.pbai4devs/rules/security/RULE.md
[reading-pt]: RULE.md
[reading-es]: ../../../../es/kit/rules/security/RULE.md
