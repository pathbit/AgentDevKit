---
description: Especialistas, colaboração e provas para desenvolvimento de software.
---

# Ecossistema de desenvolvimento

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O kit orienta equipes e agentes em arquitetura, backend, frontend, QA,
segurança, revisão e performance, sem determinar a tecnologia do projeto.
Os recursos são instruções: sua existência não executa agentes ou ferramentas.

## Critérios de aceite

- AC-001: Skills e perfis especializados são descobertos pelos clientes
  selecionados e apontam para as fontes compartilhadas.
- AC-002: O fluxo distribui tarefas independentes quando há subagentes
  permitidos e disponíveis, define responsabilidades e integra os resultados.
  Sem delegação ou revisão independente, informa a limitação.
- AC-003: As orientações selecionam provas reais por risco e critério,
  incluindo falhas, acessibilidade e análise adversarial quando aplicáveis;
  distinguem resultados observados e verificações não executadas.
- AC-004: A instalação preserva configurações, conteúdo existente, o índice
  Git e o `.gitignore` da raiz do projeto.
- AC-005: Documentação e catálogos explicam o uso dos recursos e seus limites;
  as verificações de fontes, integração e distribuição são executadas.
- AC-006: O perfil de revisão do OpenCode V2 nega edição, shell e delegação
  no frontmatter gerado.

## Verificação

Execute os testes de integração e a pipeline local completa. Verifique os
adaptadores gerados, a preservação de conteúdo e o resultado da revisão
independente. Registre provas e pendências conforme o gate de entrega.

[reading-en]: ../../../specs/development-ecosystem/SPEC.md
[reading-pt]: SPEC.md
[reading-es]: ../../../es/specs/development-ecosystem/SPEC.md
