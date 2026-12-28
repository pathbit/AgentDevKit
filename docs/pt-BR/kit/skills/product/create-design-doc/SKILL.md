---
name: create-design-doc
description: Define com o usuário a arquitetura e a tecnologia do produto e registra a decisão para aprovação.
language: pt-BR
---

# Criar design técnico

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Confira a preparação e suas evidências em
`.pbai4devs/state/configuration/STATE.md`, o PRD aprovado e UX/UI aprovado ou
não aplicável com justificativa aprovada. Uma instalação atualizada de uma
versão anterior continua usando `.pbai4devs/state/configuracao/ESTADO.md` quando
esse arquivo existe; nunca crie os dois arquivos. Se houver lacunas, encaminhe a
primeira com `next-steps` antes de escrever. Use `update-documentation` para
reaproveitar o que existe.

Reúna dúvidas sobre arquitetura, tecnologia, componentes, integrações, dados,
requisitos não funcionais, segurança, testes, implantação, opções e riscos.
Use `use-external-skills` para referências pertinentes. Registre decisões
e pendências em `documents.design` pelo [modelo](../../../templates/design/TEMPLATE.md),
com vínculos ao PRD e UX/UI. A instalação da stack fica para a configuração
técnica.

Documento novo ou alterado materialmente fica em `status: draft`.
Resolva decisões essenciais e registre `status: approved` com evidência só
após aprovação explícita. Preserve aprovações válidas. Avalie specs afetadas
e reabra apenas com impacto material comprovado e autorização. Registre
pendência na dúvida. Atualize README, roadmap e ADRs pertinentes.

Após a aprovação, use `next-steps` para encaminhar o planejamento dos
incrementos antes das specs. Siga a regra de qualidade. Sincronize somente
se recursos dos agentes mudarem.

[reading-en]: ../../../../../../.pbai4devs/skills/product/create-design-doc/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/product/create-design-doc/SKILL.md
