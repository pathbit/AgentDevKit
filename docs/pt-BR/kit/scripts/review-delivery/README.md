---
description: Verificação dos documentos, da revisão e das evidências da entrega.
language: pt-BR
---

# Revisar entrega

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Referência do script. A sequência de uso está no
[comando](../../commands/review-delivery/COMMAND.md) e os campos do relatório,
no [modelo](../../templates/delivery-review/TEMPLATE.md).

```sh
node .pbai4devs/scripts/review-delivery/SCRIPT.mjs prepare --id minha-mudanca
```

## `prepare`

- `--spec caminho/SPEC.md` extrai os critérios `AC-001` da spec.
- `--scope arquivo` limita a revisão; sem ele, o snapshot reúne as alterações
  Git.
- `--document arquivo` inclui PRD, design e outros documentos.
- README, AGENTS, CLAUDE e GEMINI versionáveis na raiz entram na revisão,
  mesmo sem alterações. Saídas locais ignoradas fora do índice não são
  documentos obrigatórios; documentos rastreados continuam cobertos mesmo
  quando uma regra de ignore corresponde ao nome.
- A coleta automática bloqueia submódulos, índice esparso, flags que ocultam
  mudanças e filtros Git aplicados; use `--scope` quando o escopo for
  conhecido. Índice dividido e clone parcial são recusados em qualquer modo.
- As consultas Git desativam o fsmonitor só no subprocesso; nenhuma
  configuração é alterada.
- O relatório fica em `.agent-tests/<id>/<execução>/`, com o escopo
  preservado em `baseline.json`.

## `seal` e `check`

- `seal <caminho/review.json>` registra os hashes do relatório e das provas
  em `seal.json`.
- `check <caminho/review.json>` valida somente o escopo dos relatórios.
  Recusa resultados pendentes, evidências ausentes ou versionadas e arquivos
  alterados depois da revisão.
- Mudanças posteriores exigem nova execução, preservando as evidências
  anteriores.
- Uma deleção staged com arquivo ainda presente e ignorado é registrada como
  `indexAction: untrack`. O snapshot preserva seu hash físico; alterações no
  arquivo, no ignore ou nessa ação do índice invalidam a revisão. Diferenças
  entre índice e conteúdo testado continuam bloqueadas, inclusive com
  `--scope`.
- As saídas bem-sucedidas trazem `reviewVerification: "not-verified"`: o
  script confere o registro, não autentica o revisor nem confirma que a
  revisão ocorreu. A revisão semântica continua com o revisor.

## `check-commit` e `check-merge`

- `check-commit <relatorio> [outros-relatorios...]`: a união das revisões
  seladas deve cobrir todos os arquivos preparados, inclusive as duas pontas
  de renomeações. Aceita somente arquivos regulares com modo Git `100644` e
  compara os bytes preparados aos revisados; normalizações por filtros ou CRLF
  que mudem os bytes são bloqueadas. Cada blob preparado está limitado a
  64 MiB. Não é atômico.
- `check-merge --target-branch refs/heads/<branch> <relatorio>
  [outros-relatorios...]`, na origem, antes de um merge fast-forward: compara
  o commit e todo o diff com as revisões seladas. Bloqueia históricos
  divergentes, links, submódulos, arquivos executáveis e operações Git acima
  de 64 MiB.

[reading-en]: ../../../../../.pbai4devs/scripts/review-delivery/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/scripts/review-delivery/README.md
