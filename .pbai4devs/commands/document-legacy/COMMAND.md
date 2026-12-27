---
description: Encaminha o levantamento de um sistema existente e sua documentação.
---

# Documentar um sistema existente

Receba o objetivo, o repositório e os fluxos ou módulos relevantes. Esclareça
somente dúvidas que mudem o escopo. Comece pelo inventário local com
`agentdevkit document --json` ou pela saída de rascunho com
`agentdevkit document --markdown`.

Acione o [documenter][perfil] com a [skill document-legacy][skill]. Passe o
inventário e os documentos existentes. Para um pedido de leitura, devolva o
levantamento e suas limitações na resposta. Quando o pedido incluir edição,
complete os documentos autorizados e verifique os links e as evidências.

Entregue ao responsável o levantamento em rascunho, as referências por fluxo,
as lacunas e, se houver mudanças, o diff e as provas para
[review-delivery][revisao].

[perfil]: ../../agents/documenter/AGENT.md
[skill]: ../../skills/project/document-legacy/SKILL.md
[revisao]: ../review-delivery/COMMAND.md
