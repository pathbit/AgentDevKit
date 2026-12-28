---
description: Modelos dos arquivos de configuração compartilhados da raiz.
language: pt-BR
status: template
---

# Configuração da raiz

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Copie apenas na fase de configuração e preserve decisões existentes:

| Modelo | Destino | Ajustar quando |
| --- | --- | --- |
| [EditorConfig][editor] | `.editorconfig` | Formatação mudar. |
| [Atributos Git][atributos] | `.gitattributes` | Texto/binário mudar. |
| [Ambiente](../../../../../.pbai4devs/templates/root-config/env.example.template) | `.env.example` | Configuração mudar. |

Use o [gitignore](../gitignore/TEMPLATE.md) e o
[ambiente local](../local-environment/TEMPLATE.md) para os demais arquivos.
Versione exemplos sem credenciais; documente variáveis, obrigatoriedade e
valores padrão reais. Teste que o setup funciona a partir do exemplo.

[editor]: ../../../../../.pbai4devs/templates/root-config/editorconfig.template
[atributos]: ../../../../../.pbai4devs/templates/root-config/gitattributes.template

[reading-en]: ../../../../../.pbai4devs/templates/root-config/TEMPLATE.md
[reading-pt]: TEMPLATE.md
[reading-es]: ../../../../es/kit/templates/root-config/TEMPLATE.md
