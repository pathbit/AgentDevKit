---
description: Inglês, português do Brasil e espanhol na documentação do AgentDevKit.
language: pt-BR
---

# Idiomas da documentação

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O inglês é a fonte da documentação. Todo documento também tem uma versão em
português do Brasil e uma em espanhol:

| Inglês | Português (Brasil) | Espanhol |
| --- | --- | --- |
| `README.md` em qualquer pasta | `README.pt-BR.md` | `README.es.md` |
| `docs/` | `docs/pt-BR/` | `docs/es/` |
| `CHANGELOG.md`, `CONTRIBUTING.md` | `docs/pt-BR/` | `docs/es/` |
| `.github/PULL_REQUEST_TEMPLATE.md` | `.github/PULL_REQUEST_TEMPLATE/pt-BR.md` | `.github/PULL_REQUEST_TEMPLATE/es.md` |
| `.pbai4devs/` (o kit) | `docs/pt-BR/kit/` | `docs/es/kit/` |

O kit é instalado só em inglês. As traduções dele servem para leitura e nunca
são instaladas.

Altere as três versões juntas e mantenha as mesmas instruções e exemplos. Nas
traduções, aponte os links internos para a página do mesmo idioma. Preserve os
caminhos e identificadores que a CLI, o Git ou os clientes leem.

Use inglês no código, nos comentários e nos nomes internos. As mensagens
traduzidas ficam nas tabelas de idioma usadas pela CLI. Nomes de comandos,
opções e chaves persistidas seguem o contrato da versão.

`npm run check` exige as três versões e recusa tradução sem fonte em inglês.
Também confere a estrutura Markdown e os caminhos e âncoras dos links locais.
Cada tradução precisa ter os títulos (mesmo nível) e os blocos de código (mesma
linguagem) da fonte, na mesma ordem.

Ele também roda a conferência de idioma, `scripts/check-language.mjs`, que o CI
repete em toda mudança. Ela falha com português em nomes e textos fora das
traduções. Registre uma exceção intencional, com o motivo, em
`scripts/language-config.json`; para um nome antigo que o código precisa
manter, um comentário `legacy-name:` cobre a própria linha e a seguinte. A
conferência usa uma lista de palavras e pode não ver uma palavra em português
isolada.

[reading-en]: ../../maintainers/languages.md
[reading-pt]: languages.md
[reading-es]: ../../es/maintainers/languages.md
