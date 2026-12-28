---
name: implement-spec
description: Entrega um incremento com spec e plano aprovados e reúne provas por critério de aceite.
language: pt-BR
---

# Implementar spec

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Use a spec, o plano aprovado e os documentos configurados em
`.pbai4devs/state/configuration/STATE.md`. Uma instalação atualizada de uma
versão anterior continua usando `.pbai4devs/state/configuracao/ESTADO.md` quando
esse arquivo existe; nunca crie os dois arquivos. Confira os testes afetados, os
vínculos e as aprovações de PRD, design, UX/UI e spec. UX/UI pode ser dispensado
com justificativa aprovada. Use [gather-spec-context][contexto] se puder
executar comandos. Se a coleta for incompleta, confira as fontes diretamente.
Resolva a primeira pendência apontada por [next-steps][proximos].

Reaproveite decisões comprovadas. Se o plano faltar ou mudar materialmente,
leve ao usuário as decisões em aberto, os riscos, o escopo e a prova de cada
aceite. Aplique o plano após a aprovação e registre-a no roadmap. Com as
aprovações em dia, conclua [configure-project][configurar] e execute
[check-configuration][verificar] antes do primeiro patch de código.
Prossiga com saída 0, estado válido e provas obrigatórias de infraestrutura
conferidas.

Implemente dentro do escopo, usando as convenções e testes do projeto.
Confira o diff staged e unstaged e preserve o índice e as edições existentes
pela [regra Git][git]. Resolva sobreposições de responsabilidade antes de
editar. Use o [modelo de tarefas][tarefas] em
`<documents.tasks>/<slug-da-spec>/TASKS.md` e vincule spec, release,
dependências, aceites e provas. Consulte skills de domínio ou
`use-external-skills` quando a decisão exigir, registrando as fontes usadas.
Em delegação autorizada, atribua arquivos e provas claros e confirme o diff
integrado.

Entregue diff, evidências e pendências ao agente responsável. Use
[verify-work][provas] para provar os aceites e `update-documentation`
para os fatos afetados. Atualize tarefas, roadmap e release. Sincronize se
mudou recursos agênticos. Se liderar a entrega, encaminhe para
[validate-delivery][validar] e revisão independente. Checkpoints, integração,
push e publicação seguem a autorização e os gates do projeto.

[contexto]: ../../../scripts/gather-spec-context/README.md
[proximos]: ../../project/next-steps/SKILL.md
[configurar]: ../../project/configure-project/SKILL.md
[verificar]: ../../../scripts/check-configuration/README.md
[git]: ../../../rules/git/RULE.md
[tarefas]: ../../../templates/tasks/TEMPLATE.md
[provas]: ../../project/verify-work/SKILL.md
[validar]: ../../../commands/validate-delivery/COMMAND.md

[reading-en]: ../../../../../../.pbai4devs/skills/specs/implement-spec/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/specs/implement-spec/SKILL.md
