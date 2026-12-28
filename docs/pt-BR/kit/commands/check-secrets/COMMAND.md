---
description: Procura sinais de credenciais expostas com scanner local.
language: pt-BR
---

# Verificar segredos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: projeto autorizado. Confira os
[pré-requisitos de coleta](../audit-security/COMMAND.md) e execute o
script offline usando as ferramentas já preparadas:

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks secrets
```

Leia os retornos e a cobertura no [guia do script](../../scripts/audit-security/README.md).
Para triagem, use [review-security](../../skills/security/review-security/SKILL.md)
com o relatório e o escopo de segredos.
Um sinal não prova que a credencial é ativa; não tente autenticá-la.
Não copie o valor encontrado para a conversa. Encaminhe segredo real ao
responsável e use
[fix-vulnerability](../../skills/security/fix-vulnerability/SKILL.md).
Remover o texto não revoga o segredo nem apaga cópias no histórico.

[reading-en]: ../../../../../.pbai4devs/commands/check-secrets/COMMAND.md
[reading-pt]: COMMAND.md
[reading-es]: ../../../../es/kit/commands/check-secrets/COMMAND.md
