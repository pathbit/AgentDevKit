---
name: create-resource
description: Encaminha criações e cria documentos, modelos ou novos recursos.
language: pt-BR
---

# Criar recurso

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Se o pedido for um modelo, trabalhe em `.pbai4devs/templates/` sem iniciar a
definição do produto. Encaminhe documentos reais à skill correspondente.
Para documentos, comece pelo inventário e plano de `update-documentation`.

Confira se o recurso já existe e use a skill específica quando disponível:
`create-skill`, `create-agent`, `create-command`, `create-rule`, `create-prd`,
`create-ux-ui`, `create-design-doc` ou `create-spec`. Preserve os pré-requisitos.
Para conhecimento de fornecedores, consulte `use-external-skills` e reutilize
o catálogo curado, mantendo downloads fora das instruções versionadas.

Para os demais tipos, esclareça finalidade, público, saída e dúvidas que afetam
as decisões. Crie só o necessário: `.pbai4devs/<tipo>/<nome>/<TIPO>.md` para
recursos dos agentes; `.pbai4devs/templates/<nome>/TEMPLATE.md` para modelos;
documentos reais no destino acordado, somente quando o projeto começar.
Em cada Markdown novo, inclusive modelos, inclua frontmatter YAML adequado e H1.
Scripts e configurações usam seu formato próprio na mesma organização por nome.
Scripts de suporte seguem `run-script`: escreva `.mjs` para Node.js 24+,
reutilizando o código comum, sem variantes por sistema operacional.
Código da aplicação segue `implement-spec`.

Ferramentas usam `.pbai4devs/tools/<nome>/TOOL.json` e um `SCRIPT.mjs` fino que
delegam a `prepare-tools`. Defina origem oficial, método de download,
atualização, plataformas e probe; não duplique o instalador. Só as definições,
scripts e guias são versionados; pacotes e registros ficam em `.local/`.
Use `envPaths` só para diretórios suportados pela aplicação, sem alterar `HOME`.

Mantenha instruções curtas e use referências para detalhes opcionais. Use
`verify-work` para escolher e executar as provas aplicáveis. Siga as
regras de estrutura e qualidade; atualize os índices se mudar o inventário.
Ao criar uma pasta de primeiro nível em `.pbai4devs`, inclua um README curto sobre
finalidade, itens e momento de uso. Espelhe apenas skills, agentes, comandos e
regras; modelos, scripts, ferramentas locais, estado e guias ficam em `.pbai4devs`.
Confira se as novas fontes são permitidas pelos `.gitignore` locais. Para novos
tipos ou arquivos nativos, atualize os [modelos](../../../templates/gitignore/TEMPLATE.md).
Finalize com `sync-agents` e `--check`. Documentos e recursos auxiliares
nunca são espelhados. Informe o arquivo e as pendências.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-resource/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/create-resource/SKILL.md
