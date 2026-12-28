---
description: Pacote nomeado como forma de instalação e atualização.
status: aprovado
version: 0.0.5
---

# Instalação pelo registro

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Instalar o pacote publicado no npm público por nome e versão, sem login.
O usuário escolheu esse canal para instalar com `npx`, sem baixar a release.

Dependências: [publicação no GitHub Packages](../github-packages/SPEC.md),
[estrutura padrão](../v0.0.4/SPEC.md), [PRD](../../product/prd.md) e
[design](../../product/design.md). Mudança solicitada e execução autorizada.

## Contrato

- CLI, notas e guias usam `npx` com nome, versão e registro do pacote.
- Não exigir login para instalar e ligar a página pública do pacote.
- Manter o TGZ como artefato técnico aprovado, com checksum e procedência.
- Depois de publicar, instalar pelo registro em projeto temporário e testar
  versão, `init`, `doctor` e `sync --check` em cache novo, sem credenciais.
- Priorizar o secret `NPMJS_TOKEN`, mapeado para `NPM_TOKEN` na publicação;
  usar OIDC quando ele estiver ausente. Autenticação é só para o mantenedor.
- Preservar credenciais fora do Git, arquivos humanos e versões anteriores.

## Critérios de aceite

| ID | Resultado | Prova |
| --- | --- | --- |
| AC-001 | CLI sugere pacote nomeado em todos os sistemas. | Testes e saída. |
| AC-002 | Notas e guias usam o registro e apontam o pacote. | Lint e revisão. |
| AC-003 | Publicação valida o consumidor e recusa falhas. | Testes negativos. |
| AC-004 | Pacote instala pelo npm público sem login. | Actions real. |
| AC-005 | Versões e dados anteriores são preservados. | Distribuição e Git. |

Evidências em `.agent-tests/registry-installation/`. A CLI e os arquivos são
o escopo; não há interface web ou desktop para validar nesta mudança.

[Specs](../README.md) · [Pacote npm](../../maintainers/packages.md)

[reading-en]: ../../../specs/v0.0.5/SPEC.md
[reading-pt]: SPEC.md
[reading-es]: ../../../es/specs/v0.0.5/SPEC.md
