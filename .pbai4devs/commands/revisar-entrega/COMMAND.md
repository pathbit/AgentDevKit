---
description: Revisa documentação, critérios e provas antes de commit ou merge.
---

# Revisar entrega

Obrigatório após qualquer implementação, com ou sem spec. Exige mudança
pronta, Node.js 24+ e `.agent-tests/` ignorado no Git e fora do índice; se
faltar a regra, use o [modelo de ignore][ignore]. Sem spec (documentação ou
ajuste avulso autorizado), defina critérios próprios como AC-001 e registre o
motivo. Funcionalidade nova segue o fluxo de spec aprovada.

1. Reúna o diff, as decisões de documentação e as provas por critério. Para
   lacunas, use [atualizar-documentacao][documentacao] e
   [verificar-trabalho](../../skills/projeto/verificar-trabalho/SKILL.md).
2. Gere o relatório com o [script](../../scripts/revisar-entrega/README.md):
   `prepare --id <referencia>`, com `--spec`, `--scope` e `--output` quando
   aplicáveis. Se a coleta automática recusar o repositório, repita com
   `--scope <caminhos>`.
3. Complete o JSON conforme o [modelo](../../templates/revisao-entrega/TEMPLATE.md),
   com provas reais e decisões de documentação justificadas.
4. Acione o [revisor](../../agents/revisor/AGENT.md), ou outra pessoa ou
   agente independente, em leitura, sobre o mesmo snapshot. Peça que conteste
   premissas e procure regressões, falhas e lacunas nas provas. Registre os
   achados com evidência e localização e aplique os pertinentes. Se algum
   arquivo mudar, gere novo snapshot, repita as verificações afetadas e
   revise de novo.
5. Registre `review.status: approved` só depois de ler a resposta real do
   revisor: o script não confere quem aprovou
   (`reviewVerification: "not-verified"`). Sem revisão independente
   disponível, com erro de delegação ou sem resposta, informe a limitação e
   mantenha a revisão pendente.
6. Execute `seal <relatorio>` e depois `check <relatorio>`. Falha, critério
   sem prova ou revisão pendente bloqueiam commit e merge.
7. Antes do commit, execute `check-commit <relatorio> [outros-relatorios...]`
   e repita se o índice ou os arquivos mudarem. Antes de um merge
   fast-forward, na origem, execute `check-merge --destino
   refs/heads/<destino> <relatorio> [outros-relatorios...]` e confirme os
   hashes retornados antes de integrar.

Saída: resultado por critério, pendências e o caminho do único `revisao.json`
em `.agent-tests/<referencia>/<execucao>/`. Não edite `baseline.json` nem
`seal.json`.

[documentacao]: ../../skills/projeto/atualizar-documentacao/SKILL.md
[ignore]: ../../templates/gitignore/TEMPLATE.md
