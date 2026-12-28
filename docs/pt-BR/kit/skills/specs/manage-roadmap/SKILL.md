---
name: manage-roadmap
description: Consulta o status e organiza specs e entregas em releases.
language: pt-BR
---

# Gerenciar roadmap

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Leia o estado do projeto (`.pbai4devs/state/configuration/STATE.md`) e seus
caminhos. Uma instalação atualizada de uma versão anterior continua usando
`.pbai4devs/state/configuracao/ESTADO.md` quando esse arquivo existe; nunca
crie os dois arquivos. Numa consulta, não altere arquivos:
mostre preparação, releases, specs e tarefas com dependências e bloqueios.
Use `[ ]`, `[-]` e `[x]` conforme evidências; informe estados desconhecidos.
Se a preparação estiver apenas declarada, não a marque como concluída: informe
a falta de prova e indique `configure-project` antes de PRD, UX/UI ou design.
Sem roadmap, diga que ainda não foi criado. Não conclua entregas sem prova.
Uma tarefa pendente não comprova ausência de implementação ou testes. Não
afirme ausência de artefatos ou evidências sem verificá-los; informe a lacuna.
Para iniciar produto sem preparação comprovada, indique `configure-project`
antes de criar PRD ou design. Em projeto existente, confira as evidências e a
intenção: use `prepare-dev` para execução local e preserve decisões e
documentos existentes ao planejar produto.
Consulte os campos `clients` e `language` de `state/agentdevkit.json`, sem ler o
arquivo inteiro. Em consultas de roadmap, use os valores salvos sem pedir
confirmação ou mudança; trate alterações apenas se o usuário as solicitar.

Antes de alterar documentos, aplique o inventário de `update-documentation`.
Ao planejar ou atualizar, use o modelo só para lacunas no caminho acordado. Registre
objetivos, prioridades, etapas, dependências e pendências de PRD, UX/UI e design.
Mantenha referências e estados coerentes ao aprovar ou revisar documentos;
não invente escopo, datas ou releases. Identifique as specs do primeiro entregável
pelas dependências e pergunte por decisões faltantes.

Para uma release planejada, combine nome, prioridades e dependências. Use slug
em minúsculas sem acentos, números e hífens e o modelo de release em
`<documents.releases>/<slug>/RELEASE.md`. Vincule specs e tarefas, preserve
outros itens e só conclua após entregas e verificações completas. A preparação
inicial não exige definir uma release.

Siga a regra de qualidade e informe arquivos e pendências. Use
`sync-agents` somente se recursos agênticos mudarem; alterações apenas
no roadmap, releases ou tarefas não exigem sincronização.

[reading-en]: ../../../../../../.pbai4devs/skills/specs/manage-roadmap/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/specs/manage-roadmap/SKILL.md
