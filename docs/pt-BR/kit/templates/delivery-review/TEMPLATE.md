---
description: Contrato do relatório executável de revisão de uma entrega.
language: pt-BR
status: template
---

# Revisão de entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O relatório é um único JSON em
`.agent-tests/<referencia>/<execucao>/review.json`, sem cópia em Markdown.
O comando [review-delivery](../../commands/review-delivery/COMMAND.md) dá a
sequência que o gera, preenche, sela e confere; aqui está o que cada campo
aceita.

| Campo | Contrato |
| --- | --- |
| `version` | `1`. |
| `reference`, `execution` | Identificadores da mudança e da execução. |
| `spec` | Caminho da spec ou `null` para mudança sem spec. |
| `snapshot` | Modo, HEAD, hashes, spec e documentos obrigatórios revisados. Gerado pelo script: preserve. |
| `baseline` | Caminho e hash do escopo original gerado por `prepare`. |
| `documentation` | Caminho, decisão e justificativa por documento. |
| `validation` | Critério (ID como AC-001, também sem spec), método, pré-requisito, assertiva e provas. |
| `review` | Revisor, estado e achados do estado final. |

- Decisão de documentação: `pending`, `updated`, `no-impact` ou
  `not-applicable`. Ausência de impacto ou de aplicação exige justificativa.
- Status de validação: `pending`, `passed`, `failed`, `not-run` ou
  `not-applicable`. O gate só aprova critério `passed` e com evidência.
- Um aceite não aplicável exige rever o escopo aprovado; marcar
  `not-applicable` não o dispensa.
- Evidências ficam em caminhos relativos sob a pasta ignorada da execução;
  código de teste permanece versionado.
- `review.status` só passa de `pending` a `approved` com todos os achados
  `open` fechados como `resolved` e o estado final revisado.

[reading-en]: ../../../../../.pbai4devs/templates/delivery-review/TEMPLATE.md
[reading-pt]: TEMPLATE.md
[reading-es]: ../../../../es/kit/templates/delivery-review/TEMPLATE.md
