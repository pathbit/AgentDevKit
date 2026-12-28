---
description: Verificação dos recursos compartilhados e de seus apontamentos.
language: pt-BR
---

# Verificar recursos

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

```sh
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
node .pbai4devs/scripts/check-resources/SCRIPT.mjs --source-only
```

Exige Node 24+. Confere espelhos, frontmatter/H1, links locais e guias das
ferramentas. O README da raiz pode dispensar o frontmatter. Ignora pacotes
baixados e resultados temporários, inclusive Playwright em qualquer caixa.
Fixtures comuns continuam verificadas.
Inclui Markdown da raiz, de `docs/`, `src/`, `bin/`, `tests/`, `scripts/`,
`examples/` e templates de contribuição do GitHub. Exclui `examples/generated/`.
Essa coleta usa somente o diretório informado, sem buscar outro repositório Git.
Usa o Markdown lint local
quando instalado e informa sua ausência. Não instala nem sincroniza recursos.
Testes e fixtures são versionados; temporários ficam em `.agent-tests/`.

A conferência dos espelhos tem limite de 60 s. Em máquina lenta ou ocupada,
aumente-o com `AGENTDEVKIT_SYNC_CHECK_TIMEOUT_MS` (milissegundos).

`--source-only` valida as fontes sem exigir catálogos, manifesto ou clientes
gerados. Referências aos índices derivados são conferidas pelo catálogo em
memória; links para fontes inexistentes continuam sendo erros.
Quando o checkout tem `docs/maintainers/languages.md`, exige também as versões
em português do Brasil e em espanhol de todos os documentos fora de
`.pbai4devs/`.

[reading-en]: ../../../../../.pbai4devs/scripts/check-resources/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/scripts/check-resources/README.md
