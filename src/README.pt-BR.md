---
description: Código da CLI e do instalador do AgentDevKit.
---

# Código do pacote

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

CLI, instalação, idioma e próximos passos usam os recursos compartilhados.
Este diretório não faz parte dos recursos instalados nos projetos.

| Módulo | Responsabilidade |
| --- | --- |
| `cli.mjs` | Entrada estável para a CLI. |
| `cli/` | Argumentos, execução, saída, avisos e relatório de recuperação. |
| `install.mjs` | API de instalação, sync e diagnóstico usada pela CLI. |
| `installation/` | Plano, estágio, arquivos gerenciados e transação. |
| `config.mjs` | Caminhos, versão e metadados do pacote. |
| `adapters/` | Acesso aos layouts compartilhados dos agentes. |
| `i18n.mjs` e `next.mjs` | Idiomas e orientação da próxima ação. |
| `legacy-documentation.mjs` | Evidências e jornada para documentar um sistema existente. |
| `plugins.mjs` | Catálogo opcional e encaminhamento aos gerenciadores locais. |
| `installed-language.mjs` | Idioma de um comando executado sem `--lang`. |

Em `installation/`, `plan.mjs` coordena o plano. `prepare-stage.mjs`
prepara a cópia privada e `stage-cleanup.mjs` trata sua limpeza e seus
diagnósticos. `plan-state.mjs` concilia a proposta com o estado registrado
e `native-outputs.mjs` concilia referências com os destinos do projeto.
`apply.mjs` revalida o plano antes de escrever e usa `publish-file.mjs`
para publicar arquivos. `state.mjs`, `legacy-state.mjs`, `ownership.mjs`
e `git-index.mjs` concentram leitura, migração, propriedade e verificações
do índice. `filesystem.mjs` reúne as operações seguras com caminhos e
arquivos, e `source-lock.mjs` registra as fontes do hub de um projeto
versionado.

Para um hub instalado por uma versão anterior, `earlier-hub.mjs` o
reconhece, `legacy-layout.mjs` move seus recursos para os nomes atuais e
`earlier-mirrors.mjs` gera de novo os arquivos de cliente em um estágio
privado, para que os não editados possam ser removidos. Os controles
compartilhados de Git, metadados e recuperação moram em
`.pbai4devs/scripts/lib/`.

O que o instalador garante diante de hardlinks, ACLs e falhas de limpeza do
estágio está em
[garantias e limites](https://github.com/pathbit/AgentDevKit/blob/main/docs/pt-BR/maintainers/limits.md).

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
