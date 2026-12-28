---
name: next-steps
description: Identifica o estado atual e orienta a próxima ação útil do projeto.
language: pt-BR
---

# Próximos passos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Leia o pedido, o estado salvo e os documentos existentes. Use o idioma pedido
em `AGENTS.md`. Sem essa indicação, veja o campo `language` no começo de
`.pbai4devs/state/agentdevkit.json`, sem ler o arquivo inteiro, ou use português.
Se a CLI estiver disponível, consulte `agentdevkit next --target . --json`.
Para produto ou funcionalidade, acrescente `--intent product`; para preparar a
execução de um projeto existente, use `--intent run`. Para documentar o que
já existe, use `--intent document` e encaminhe a
[document-legacy](../document-legacy/SKILL.md). Trate a resposta como
orientação e confira documentos e evidências. Se o comando falhar, não estiver
disponível ou não for permitido, informe a lacuna e inspecione os arquivos.
Para produto, confira `.pbai4devs/state/configuration/STATE.md` e as evidências:
se a preparação estiver pendente, encaminhe a `configure-project` antes do PRD;
se não estiver comprovada, peça a confirmação necessária. Uma instalação atualizada de uma versão anterior continua usando
`.pbai4devs/state/configuracao/ESTADO.md` quando esse arquivo existe; nunca crie os
dois arquivos. Preserve documentos e
decisões existentes. Para executar projeto existente, use `prepare-dev`.
Quando `next` indicar referências externas, consulte `next --integrations`
com a mesma intenção. Use somente os artefatos pertinentes como insumo e
confira aprovações na fonte que o projeto adotou.

Ao finalizar uma etapa, destaque: resultado, pendências/bloqueios e próxima
ação com comando ou skill, no formato da
[regra de próximos passos](../../../rules/next-steps/RULE.md).
Faça apenas as perguntas que impedem avançar.
Continue o trabalho já autorizado; não reinicie fases concluídas nem apresente
suposições como aprovações.

Projeto novo segue preparação → PRD → UX → design (arquitetura e tecnologia) →
roadmap → spec aprovada → plano aprovado → configuração técnica → implementação
→ revisão. UX pode ser não aplicável com justificativa aprovada.
Projeto existente parte de suas evidências atuais;
instalar o kit não autoriza recriar documentos ou substituir decisões.
Se não houver pendências no escopo, diga isso claramente.

[reading-en]: ../../../../../../.pbai4devs/skills/project/next-steps/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/next-steps/SKILL.md
