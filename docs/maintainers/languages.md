---
description: Português do Brasil, inglês e espanhol nos guias do AgentDevKit.
language: pt-BR
---

# Idiomas da documentação

O português do Brasil é a fonte da documentação. Inglês e espanhol existem
só para o que o usuário lê:

| Fonte | Inglês | Espanhol |
| --- | --- | --- |
| `README.md` | `README.en.md` | `README.es.md` |
| `docs/README.md` | `docs/en/README.md` | `docs/es/README.md` |
| `docs/guides/` | `docs/en/guides/` | `docs/es/guides/` |

O restante fica só em português: o kit em `.pbai4devs/`, planejamento,
manutenção, testes, exemplos, changelog e contribuição.

Atualize as três versões ao alterar um arquivo da tabela. Mantenha as mesmas
instruções e exemplos. Nas traduções, aponte os links internos para a página
do mesmo idioma; quando ela não existir, aponte para o original. Preserve os
caminhos e identificadores que a CLI, o Git ou os clientes leem.

Use inglês no código, nos comentários e nos nomes internos. As mensagens
traduzidas ficam nas tabelas de idioma usadas pela CLI. Nomes de comandos,
opções e chaves persistidas seguem o contrato da versão.

`npm run check` exige as três versões dos arquivos da tabela e recusa
tradução fora dela. Verifica também a estrutura Markdown, os caminhos e as
âncoras dos links locais. Cada tradução precisa ter os títulos (mesmo nível)
e os blocos de código (mesma linguagem) na ordem da fonte.
