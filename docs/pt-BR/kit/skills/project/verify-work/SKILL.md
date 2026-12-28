---
name: verify-work
description: Valida uma alteração pronta por critério de aceite com testes, execução real e evidências.
language: pt-BR
---

# Verificar trabalho

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Mapeie critérios, riscos e provas disponíveis. Reaproveite evidências do mesmo
estado e ambiente que cubram o critério. Use [plan-qa][qa] para escolher
casos e [validate-adversarially][adversarial] para investigar uma falha específica.
[run-script][execucao] identifica os comandos reais do projeto.

- **Comportamento.** Rode os testes do projeto que cubram os aceites.
  Confira lint, tipos e build quando aplicáveis.
- **Recursos agênticos.** Rode [check-resources][recursos]. Em divergências,
  [revise o plano][sync] e aplique só se a correção estiver no escopo.
- **Automações do hub.** Com suítes em `scripts/<nome>/tests/`, rode
  [test-infrastructure][infra]. Para catálogo, sync, instalação ou cópia,
  rode também [`test-maturity run`][maturidade].
- **Interface web.** [Abra a aplicação real][navegador], percorra os fluxos
  afetados e confira tela, console e rede na matriz do projeto.
- **Desktop ou artefato.** Abra ou renderize e inspecione o resultado.
  Execute o fluxo afetado quando houver aplicação.
- **Catálogo Vercel.** Rode o [teste funcional e confira seus limites][vercel].

Confirme resultados e códigos de saída. Marque cada critério como **passou**,
**falhou** ou **não verificado**. Um aceite de comportamento exige uma execução
que cubra o critério inteiro. Registre ambiente, comando, evidência e lacunas.
Quando faltar uma ferramenta ou acesso, indique o pré-requisito e siga com
as provas viáveis.

Arquive as saídas em `.agent-tests/<referencia>/<execucao>/` e vincule-as a
IDs como AC-001. Testes e fixtures podem ser versionados. Devolva falhas ao
implementador e encaminhe as provas ao fluxo que pediu a verificação.
Critério pendente ou revisão independente em aberto impede concluir a entrega.

[execucao]: ../run-script/SKILL.md
[qa]: ../../quality/plan-qa/SKILL.md
[adversarial]: ../../quality/validate-adversarially/SKILL.md
[recursos]: ../../../scripts/check-resources/README.md
[sync]: ../../../commands/sync/COMMAND.md
[infra]: ../../../scripts/README.md#script-de-infraestrutura
[maturidade]: ../../../scripts/test-maturity/README.md
[navegador]: ../../../commands/test-browser/COMMAND.md
[vercel]: ../../../scripts/prepare-tools/README.md#operações-individuais

[reading-en]: ../../../../../../.pbai4devs/skills/project/verify-work/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/verify-work/SKILL.md
