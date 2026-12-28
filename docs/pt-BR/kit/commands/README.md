---
description: Casos de uso para acionar skills, scripts e ferramentas compartilhadas.
language: pt-BR
---

# Comandos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Escolha o primeiro comando pelo resultado no [guia de uso](../INSTRUCTIONS.md).
As etapas seguintes e o que repassar ficam no próprio caso de uso.

Cada `<nome>/COMMAND.md` é a entrada de um caso de uso: informa entrada,
pré-requisitos, execução e saída. A skill orienta as decisões; o script executa
a automação; a ferramenta fornece a capacidade. Referencie-os sem copiar suas
instruções ou implementação. Pastas indicam onde ler ou salvar arquivos.

- [diagnose](diagnose/COMMAND.md): identificar ambiente e projeto.
- [prepare-dev](prepare-dev/COMMAND.md): preparar ou reparar a máquina.
- [install-tools](install-tools/COMMAND.md): conferir Node/npm,
  instalar e validar ferramentas em um fluxo.
- [update-tools](update-tools/COMMAND.md): atualizar ferramentas.
- [sync](sync/COMMAND.md): manter os apontamentos dos agentes.
- [check-agents](check-agents/COMMAND.md): conferir recursos e testes.
- [review-delivery](review-delivery/COMMAND.md): fechar documentação e provas.
- [test-browser](test-browser/COMMAND.md): provar um fluxo web real.
- [roadmap-status](roadmap-status/COMMAND.md): consultar o andamento.
- [next-steps](next-steps/COMMAND.md): orientar a próxima ação útil.

## Fluxos de entrega e segurança

- [plan-delivery](plan-delivery/COMMAND.md): reunir dúvidas e planejar.
- [implement-delivery](implement-delivery/COMMAND.md): executar o plano aprovado.
- [validate-delivery](validate-delivery/COMMAND.md): produzir provas por critério.
- [update-documentation](update-documentation/COMMAND.md): manter os guias.
- [prepare-security](prepare-security/COMMAND.md): preparar scanners e bases.
- [audit-security](audit-security/COMMAND.md): executar e triar a análise.
- [check-secrets](check-secrets/COMMAND.md): limitar a busca a segredos.
- [check-dependencies](check-dependencies/COMMAND.md): conferir pacotes.

Use `create-command` e o [modelo](../templates/command/TEMPLATE.md) para novos
casos. Para automações, use [run-script](../skills/project/run-script/SKILL.md)
com o nome do script e seus argumentos, conforme o [guia](../scripts/README.md).
Argumentos vêm do usuário; `$ARGUMENTS` só existe quando a ferramenta o oferece.

O Markdown orienta o agente; não executa scripts sozinho. Peça a leitura pelo
caminho ou use o atalho nativo quando descoberto pela ferramenta.
Cada comando tem entrada e saída; não precisa corresponder a uma skill nova.
Um fluxo pode combinar vários perfis e procedimentos sem duplicar conteúdo.

[reading-en]: ../../../../.pbai4devs/commands/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/commands/README.md
