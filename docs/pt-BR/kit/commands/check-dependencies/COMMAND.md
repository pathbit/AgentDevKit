---
description: Verifica dependências usando bases locais de vulnerabilidades.
language: pt-BR
---

# Verificar dependências

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: projeto e seus manifests/lockfiles. Se faltar base dos ecossistemas
presentes, registre a lacuna. Downloads solicitados seguem
[prepare-security](../prepare-security/COMMAND.md).
Confira os [pré-requisitos de coleta](../audit-security/COMMAND.md)
e execute o script offline:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks dependencies
```

Leia os retornos e a cobertura no [guia do script](../../scripts/audit-security/README.md).
Para triagem, use [review-security](../../skills/security/review-security/SKILL.md)
com o relatório e o escopo de dependências.
Sem base adequada ou pacote reconhecido, não declare dependências aprovadas.
Triagem considera versão, alcance e mitigação. Não execute `audit fix --force`
nem atualize tudo automaticamente; proponha a menor correção verificável.

[reading-en]: ../../../../../.pbai4devs/commands/check-dependencies/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/check-dependencies/COMMAND.md
