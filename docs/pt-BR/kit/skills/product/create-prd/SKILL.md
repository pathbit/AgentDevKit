---
name: create-prd
description: Define com o usuário o problema, o público, o escopo e os critérios de sucesso do produto.
language: pt-BR
---

# Criar PRD

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Confira a preparação e suas evidências em
`.pbai4devs/state/configuration/STATE.md`. Uma instalação atualizada de uma versão anterior continua usando
`.pbai4devs/state/configuracao/ESTADO.md` quando esse arquivo existe; nunca
crie os dois arquivos. Se a preparação não estiver comprovada,
encaminhe a `configure-project` antes de escrever ou perguntar sobre o produto.
A configuração técnica pode ficar pendente. Use clientes e idioma salvos,
salvo escolha no pedido. Confira os arquivos antes de relatar lacunas.

Use `update-documentation` e reaproveite o que existe. Reúna dúvidas sobre
problema, público, objetivos, escopo, requisitos, restrições, prioridades e
critérios de sucesso. Use fatos, decisões do usuário e suposições explícitas.
Crie o documento quando o produto começar. Preencha lacunas em `documents.prd`
pelo [modelo de PRD](../../../templates/prd/TEMPLATE.md).

PRD novo ou alterado materialmente fica em `status: draft`. Resolva as
decisões essenciais, confirme o responsável se houver dúvida, obtenha aprovação
explícita e registre a evidência com `status: approved`. Preserve aprovações
válidas. Reavalie UX/UI, design e specs e reabra apenas com impacto material
comprovado e autorização. Registre pendência quando o impacto for incerto.
Atualize README e roadmap quando afetados.

Com PRD aprovado, use `next-steps` para encaminhar a UX/UI ou identificar
a etapa seguinte se a experiência já estiver aprovada ou dispensada com
justificativa aprovada. Siga a regra de qualidade. Sincronize somente se
recursos dos agentes mudarem.

[reading-en]: ../../../../../../.pbai4devs/skills/product/create-prd/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/product/create-prd/SKILL.md
