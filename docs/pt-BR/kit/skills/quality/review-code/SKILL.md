---
name: review-code
description: Examina um diff e suas provas para apontar defeitos, regressões e lacunas de cobertura.
language: pt-BR
---

# Revisar código

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Leia o diff, contratos, aceites e testes pertinentes. Atue em leitura quando
for o [reviewer](../../../agents/reviewer/AGENT.md). Confira a cobertura antes de
afirmar que falta um teste e preserve alterações de outras pessoas.

Priorize defeitos concretos e regressões da mudança. Considere dados,
concorrência, falhas, segurança e implantação conforme o risco. Use
[validate-adversarially](../validate-adversarially/SKILL.md) quando houver uma
hipótese específica a refutar.

Para cada achado, informe arquivo, linha, cenário, impacto e evidência.
Distinga hipóteses de fatos e limite a afirmação aos casos demonstrados.
Informe o que consultou, o que executou e os limites da revisão.

[reading-en]: ../../../../../../.pbai4devs/skills/quality/review-code/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/quality/review-code/SKILL.md
