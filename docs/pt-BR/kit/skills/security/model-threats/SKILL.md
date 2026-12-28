---
name: model-threats
description: Identifica ativos, fronteiras de confiança e ameaças do escopo aprovado.
language: pt-BR
---

# Modelar ameaças

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Leia produto, design e código relacionados. Reúna primeiro as dúvidas sobre
dados, atores, operações privilegiadas e limites do ambiente. Registre o que
é fato, hipótese ou informação ausente; não invente arquitetura.

Mapeie os ativos, entradas, fluxos e fronteiras de confiança. Para cada ameaça,
descreva pré-condição, caminho de abuso, impacto, controle e teste observável.
Priorize o que o desenho realmente permite: acesso entre usuários, elevação
de privilégio, vazamento, injeção e abuso de recursos.

Use o [modelo de revisão](../../../templates/security-review/TEMPLATE.md)
como apoio e o [auditor](../../../agents/security-auditor/AGENT.md) para revisão.
Se o projeto precisar de um documento permanente, combine seu destino com o
usuário e siga [update-documentation](../../project/update-documentation/SKILL.md).
Rascunhos e evidências ficam em `.agent-tests/security/`.

Saída: ameaças priorizadas, controles existentes, lacunas e critérios de teste.
O modelo orienta [review-security](../review-security/SKILL.md); não comprova
que os controles foram implementados ou testados.

[reading-en]: ../../../../../../.pbai4devs/skills/security/model-threats/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/security/model-threats/SKILL.md
