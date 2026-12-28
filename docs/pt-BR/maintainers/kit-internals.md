---
description: Notas de implementação dos scripts e das ferramentas do kit, para quem mantém o AgentDevKit.
---

# Notas de implementação do kit

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Texto de manutenção que saiu dos guias instalados nos projetos. O uso de cada
script continua no README da sua pasta, em `.pbai4devs/scripts/`.

## Utilitários de `scripts/lib`

`runtime.mjs` centraliza o requisito Node.js 24+, a raiz do repositório e a
identificação do arquivo executado. Não instala runtimes nem configura a
máquina.
Também procura executáveis opcionais no PATH sem iniciar um shell.

`managed-content.mjs` delimita os blocos Markdown que o kit pode gerenciar.
`managed-toml.mjs` lê blocos de instalações antigas do Gemini CLI para validar
e retirar referências cuja propriedade foi registrada.
`managed-toml-parser.mjs` usa `smol-toml.cjs` para validar o documento antes
de localizar o prompt e reconhecer seu bloco gerenciado. O bundle é
[smol-toml 1.9.1](https://github.com/squirrelchat/smol-toml),
distribuído com `smol-toml.LICENSE` (BSD-3-Clause), sem dependência do
projeto-alvo. A retirada de um bloco pode reserializar o valor do prompt TOML.

`gitignore.mjs` detecta regras conflitantes e coordena a migração local.
`legacy-exclude.mjs` reconhece o bloco exato da versão 0.0.21 com uma única
worktree. `legacy-exclude-write.mjs` grava uma cópia privada do original antes
de publicar as regras preservadas. Conflitos ficam pendentes para revisão.

`collectErrorDiagnostics`, em `error-reporting.mjs`, coleta dados próprios sem
executar getters ou traps de proxies; dados inseguros ou além do limite são
sinalizados como truncados. Outros acessos a erros não estão cobertos.

`recovery-effects.mjs` classifica as opções analisadas para que a CLI aplique
a barreira de recuperação antes de despachar. `plugins list` e `plugins info`
são consultas. `tools` e as ações `plugins install` e `plugins check` são
opacas. O planejamento pode usar estágio privado.

`project-recovery.mjs` inspeciona, inicia, conclui e resolve operações no diário
compartilhado pela CLI e pelo sync direto. Os módulos `recovery-store.mjs`,
`recovery-records.mjs` e `recovery-backup.mjs` cuidam do armazenamento,
dos registros e da verificação dos backups.

`adapters.mjs` lê a política de clientes e gera `mirrors.conf`.
`adapter-manifest.mjs` fornece o cabeçalho canônico que o inspetor também
usa para reconhecer a seleção sem clientes.

`claude-legacy-exact.mjs` reconhece apenas um formato legado exato de referência
Claude. O reconhecimento não atribui propriedade nem comprova ativação da regra.

`catalog.mjs` identifica erros de sintaxe de JSON externo pelo caminho, sem
incluir trechos do conteúdo. Outros diagnósticos não são abrangidos.
Em erros de sintaxe, os leitores JSON locais de `prepare-tools` e
`manage-external-skills` informam o tipo do arquivo sem copiar seu conteúdo
ou caminho. Erros de leitura mantêm seu código e mensagem; outros parsers não
estão abrangidos.

`xattr-probe.mjs` consulta atributos e ACLs específicos no macOS e detecta
atributos listáveis no Linux. Resultados inconclusivos não provam ausência.
`native-metadata.mjs` trata o preparo, a verificação e a publicação de
substituições com metadados, inclusive DACL e fluxos alternativos em NTFS.

`file-owner.mjs` identifica arquivos POSIX cujo proprietário mudaria ou cuja
leitura pelo proprietário não pode ser presumida. Grupos, ACLs e mudanças
concorrentes exigem verificações adicionais.

`state-path.mjs` identifica o estado atual ou legado sem dividir dados; duas
pastas simultâneas ou links simbólicos exigem resolver o conflito antes do uso.

## Módulos do sincronizador

- [SCRIPT.mjs][SCRIPT.mjs] fornece a CLI, as exportações públicas e a entrada
  para o estágio privado. [private-stage.mjs][private-stage.mjs] confere a
  identidade do estágio antes de permitir operações nesse modo.
  [synchronize.mjs][synchronize.mjs] monta o plano, verifica as pré-condições
  e produz o relatório de `--check`.
- [manifest.mjs][manifest.mjs] resolve a seleção de clientes e os destinos.
  [references.mjs][references.mjs] trata os formatos das referências.
  [projections.mjs][projections.mjs] deriva os catálogos e entradas raiz,
  incluindo a retirada de arquivos de propriedade comprovada.
- [workspace.mjs][workspace.mjs] confere limites e identidade dos caminhos.
  [operations.mjs][operations.mjs] ordena as escritas e remoções, captura
  os bytes esperados e usa [git-safety.mjs][git-safety.mjs] nas consultas Git.
  [derived-state.mjs][derived-state.mjs] preserva os registros de propriedade.
- [metadata.mjs][metadata.mjs] concentra as verificações de metadados.
  [apply.mjs][apply.mjs] aplica o plano e registra a recuperação.
  [backup.mjs][backup.mjs] verifica as cópias adicionais pedidas por `--force`.

## Ferramentas candidatas

Outras candidatas ficam condicionadas à necessidade, com adoção após definir
produto e arquitetura; esta configuração não adiciona dependências à aplicação.

| Candidata | Quando considerar |
| --- | --- |
| [emulate][emulate] | Emular serviços usados pelas integrações e pelo CI. |
| [agent-eval][eval] | Comparar agentes com credenciais e infraestrutura. |
| [issue-graph][issues] | Consultar issues via `gh` ou Linear autenticado. |
| [konsistent][consistency] | Aplicar padrões estruturais num projeto TS. |
| [phase][performance] | Analisar performance de um frontend existente. |
| [dev3000][debug] | Depurar servidor/browser com runtime e proxy preparados. |
| [bash-tool][sdk], [AI SDK][ai] | Implementar agentes na stack aprovada. |

`next-browser` está arquivado. `before-and-after` é uma skill no código atual;
o antigo CLI npm não representa esse formato. As coleções `agent-skills` são
fontes de skills, não CLIs adicionais. Importe recursos pelo fluxo do projeto.

[Voltar à manutenção](README.md)

[SCRIPT.mjs]: ../../../.pbai4devs/scripts/sync-agents/SCRIPT.mjs
[private-stage.mjs]: ../../../.pbai4devs/scripts/sync-agents/private-stage.mjs
[synchronize.mjs]: ../../../.pbai4devs/scripts/sync-agents/synchronize.mjs
[manifest.mjs]: ../../../.pbai4devs/scripts/sync-agents/manifest.mjs
[references.mjs]: ../../../.pbai4devs/scripts/sync-agents/references.mjs
[projections.mjs]: ../../../.pbai4devs/scripts/sync-agents/projections.mjs
[workspace.mjs]: ../../../.pbai4devs/scripts/sync-agents/workspace.mjs
[operations.mjs]: ../../../.pbai4devs/scripts/sync-agents/operations.mjs
[git-safety.mjs]: ../../../.pbai4devs/scripts/sync-agents/git-safety.mjs
[derived-state.mjs]: ../../../.pbai4devs/scripts/sync-agents/derived-state.mjs
[metadata.mjs]: ../../../.pbai4devs/scripts/sync-agents/metadata.mjs
[apply.mjs]: ../../../.pbai4devs/scripts/sync-agents/apply.mjs
[backup.mjs]: ../../../.pbai4devs/scripts/sync-agents/backup.mjs
[emulate]: https://github.com/vercel-labs/emulate
[eval]: https://github.com/vercel-labs/agent-eval
[issues]: https://github.com/vercel-labs/issue-graph
[consistency]: https://github.com/vercel-labs/konsistent
[performance]: https://github.com/vercel-labs/phase
[debug]: https://github.com/vercel-labs/dev3000
[sdk]: https://github.com/vercel-labs/bash-tool
[ai]: https://github.com/vercel/ai

[reading-en]: ../../maintainers/kit-internals.md
[reading-pt]: kit-internals.md
[reading-es]: ../../es/maintainers/kit-internals.md
