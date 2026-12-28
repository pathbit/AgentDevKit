---
description: Exclusão local de clientes com escolha explícita do projeto.
---

# Ignore de clientes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Esta spec registra o contrato histórico da release. A decisão posterior é não
> editar `.git/info/exclude` nem criar ou alterar ignores na raiz ou nos clientes.
> Os ignores existentes no hub também são preservados, ainda que alguns arquivos
> fiquem visíveis. A revisão e a validação estão pendentes no
> [roadmap](../../product/roadmap.md).

O Git não aplica `../` no `.gitignore` do hub às pastas irmãs. O kit usa
exclusões locais do Git e o projeto escolhe exceções no seu `.gitignore`.

## Critérios de aceite

- AC-001: Pastas de clientes são ignoradas por padrão em repositórios Git,
  sem modificar o `.gitignore` da raiz.
- AC-002: Uma exceção literal da raiz, como `!/.claude/`, permite versionar
  o cliente e continua válida após instalação, atualização e sincronização.
- AC-003: Credenciais e artefatos continuam protegidos; exceções inseguras
  são informadas antes de qualquer mudança.
- AC-004: Arquivos humanos e o índice Git, incluindo alterações preparadas,
  são preservados. Arquivos já rastreados continuam rastreados.
- AC-005: Documentação e testes explicam e verificam precedência, limites,
  clones, clientes compartilhados, cenários sem Git e sistemas suportados.

[reading-en]: ../../../specs/client-ignore/SPEC.md
[reading-pt]: SPEC.md
[reading-es]: ../../../es/specs/client-ignore/SPEC.md
