---
description: Catálogo de CLIs e ferramentas condicionais para os agentes.
language: pt-BR
---

# Ferramentas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Cada pasta mantém `TOOL.json`, `SCRIPT.mjs` e um guia.
O catálogo local `catalog.json` relaciona essas definições aos comandos
de instalação, atualização, verificação e execução. Ao editar definições,
rode `sync-agents` e `--check`; versões instaladas ficam no estado local.
Para npm, o instalador consulta `latest` e usa `--ignore-scripts`.
Scanners nativos usam versões e SHA-256 revisados em `TOOL.json`; `update`
aplica esse pin. Pacotes e estado ficam em `<nome>/.local/`; cache em
`.cache/` e atalhos em `bin/`, todos ignorados. Tools ficam só em `.pbai4devs`.

| CLI | Grupo | Uso |
| --- | --- | --- |
| [agent-browser][browser] | base | Automação web. |
| [markdownlint-cli2][lint] | base | Lint de Markdown. |
| [agent-desktop][desktop] | desktop | Automação desktop. |
| [skills][skills] | discovery | Descoberta de skills. |
| [just-bash][bash] | shell | Shell em sistema virtual. |
| [opensrc][source] | source | Fontes de dependências. |
| [webreel][video] | video | Roteiros e vídeos do navegador. |
| [portless][proxy] | proxy | Proxy e URLs locais estáveis. |
| [gitleaks](gitleaks/README.md) | security | Segredos em arquivos e Git. |
| [osv-scanner](osv-scanner/README.md) | security | Dependências com base local. |
| [opengrep](opengrep/README.md) | security | Código com regras locais. |
| [openspec](openspec/README.md) | workflow | Validação e arquivamento de deltas. |
| [dotcontext-mcp](dotcontext-mcp/README.md) | workflow | Servidor local MCP via stdio. |

`setup` instala e verifica os CLIs compatíveis da seleção geral. O grupo
`base` seleciona navegador e lint. O grupo `security` seleciona os três
scanners. As ferramentas do grupo `workflow` exigem seleção explícita pelo
nome ou pelo grupo. A seleção geral `all` pula essas entradas.

```console
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup workflow
```

As bases de vulnerabilidades são preparadas separadamente; instalar o CLI
não transforma uma base ausente em resultado limpo.
Confira Node/npm pelo [primeiro uso][manager] antes de executar os scripts.
O instalador usa o mesmo Node 24+ com npm em todos os sistemas. Plataformas aceitas
ficam em cada `TOOL.json`; ausência de restrição npm não comprova teste do SO.

```console
node .pbai4devs/tools/skills/SCRIPT.mjs install
node .pbai4devs/tools/skills/SCRIPT.mjs update
node .pbai4devs/tools/skills/SCRIPT.mjs check
node .pbai4devs/tools/skills/SCRIPT.mjs run --version
```

Use os mesmos comandos no macOS, Linux e Windows. `install` reutiliza
uma instalação saudável; `update` consulta `latest`; `check` verifica sem rede;
`run` executa sem instalar; `info` mostra a configuração. Sem ação, há ajuda.
`unlock <nome>` no instalador recupera somente locks locais de processos
comprovadamente encerrados; preserva locks ativos ou de origem incerta.
O [instalador comum][manager] aceita nomes ou grupos, como `setup`, `install base`,
`update video`, `check source` e `list`.

O preparo verifica o CLI; fluxos de aplicação precisam de provas específicas.
O [fluxo de segurança](../commands/audit-security/COMMAND.md) usa análise
offline e relatórios redigidos. Downloads públicos exigem rede, não conta.
Skills usa descoberta sem importação automática ou symlinks. Portless é opt-in:
o preparo não inicia proxy. Webreel exige executáveis explícitos para gravar
sem baixar recursos em `~/.webreel`; seu guia lista os overrides. Use caminhos
de estado suportados por `envPaths`, sem alterar `HOME`. Versione testes e
roteiros; resultados, vídeos e capturas ficam em `.agent-tests/`.

[browser]: agent-browser/README.md
[lint]: markdownlint-cli2/README.md
[desktop]: agent-desktop/README.md
[skills]: skills/README.md
[bash]: just-bash/README.md
[source]: opensrc/README.md
[video]: webreel/README.md
[proxy]: portless/README.md
[manager]: ../scripts/prepare-tools/README.md

[reading-en]: ../../../../.pbai4devs/tools/README.md
[reading-pt]: README.md
[reading-es]: ../../../es/kit/tools/README.md
