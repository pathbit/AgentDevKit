---
description: Wiki do AgentDevKit, do primeiro uso à manutenção do kit.
language: pt-BR
---

# Documentação do AgentDevKit

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

O AgentDevKit guarda instruções para agentes de código em `.pbai4devs` e
gera apontamentos para os clientes escolhidos.

## Consulte por objetivo

| Objetivo | Caminho |
| --- | --- |
| Fazer o primeiro pedido | [Começo rápido](../README.md#começo-rápido) |
| Preparar a máquina | [Pré-requisitos](guides/prerequisites.md) |
| Instalar com Node.js e npm | [Instalação](guides/installation.md#instalar) |
| Conferir os arquivos gerados antes do Git | [O que fica no projeto][install] |
| Atualizar o kit ou mudar clientes | [Atualizar e escolher agentes][update] |
| Planejar produto, rodar uma aplicação ou revisar entregas | [Fluxo de trabalho][flow] |
| Levantar ou evoluir a documentação existente | [Inventariar e complementar](guides/documentation.md) |
| Já uso outro fluxo de planejamento ou contexto | [Comparar funcionalidades](guides/comparacao.md) |
| Personalizar agentes | [Recursos][resources] → [compatibilidade][clients] |
| Entender cada peça com um exemplo | [Tipos de recurso](guides/resources.md#escolher-o-tipo-certo) |
| Escolher especialistas e distribuir trabalho | [Perfis e colaboração](guides/resources.md#especialistas-e-colaboração) |
| Registrar servidores MCP | [MCP no kit](../.pbai4devs/mcp/README.md) |
| Escolher e verificar ferramentas para uma tarefa | [Plugins e créditos](guides/plugins.md) · [Ferramentas e testes][tests] |
| Revisar segurança | [Scanners locais e controles](guides/security.md) |
| Consultar comandos e respostas JSON | [Referência da CLI](guides/cli.md) |
| Corrigir uma dificuldade | [Soluções e recuperação](guides/troubleshooting.md) |

## Entenda os termos

| Termo | Significado |
| --- | --- |
| Skill | Procedimento que orienta decisões e ações de uma tarefa. |
| Regra | Orientação aplicável a um contexto de trabalho. |
| Comando | Entrada de um caso de uso com passos, argumentos e saída. |
| Perfil de agente | Responsável por uma tarefa completa. |
| Agente | Modelo em execução no cliente; lê e segue as instruções. |
| Cliente | Aplicativo de IA que lê os apontamentos, como Claude Code, Codex ou Copilot. |
| Adaptador | Traduz referências para o formato de cada cliente. |
| Espelho | Apontamento gerado para um recurso da origem. |
| Template | Modelo que será preenchido com decisões do projeto. |
| Spec | Escopo de uma entrega com critérios verificáveis. |
| Evidência | Registro de uma verificação realmente executada. |

A CLI instala, sincroniza e diagnostica arquivos; o agente lê e executa as
instruções conforme as capacidades de seu cliente. Um apontamento correto não
comprova que o cliente carregou ou executou a skill.

## Produto e manutenção

- [PRD](product/prd.md): problema, público, requisitos e limites.
- [Experiência da CLI](product/ux-ui.md): interação, idiomas e saídas.
- [Design técnico](product/design.md): componentes, estado e preservação de arquivos.
- [Roadmap](product/roadmap.md) e [specs](specs/README.md): escopo das entregas.
- [Tarefas](tasks/README.md): trabalho e evidências por incremento.
- [Changelog](../CHANGELOG.md): mudanças por versão.
- [Contribuir][contrib] · [Desenvolvimento][development] · [Exemplos][examples].
- [Manutenção](maintainers/README.md) · [Releases](maintainers/maintenance.md) ·
  [Publicação](maintainers/packages.md) · [Comunidade](maintainers/community.md).

Esta wiki documenta **o AgentDevKit** e não é copiada para o projeto atendido,
que usa os [templates](../.pbai4devs/templates/README.md) para seus próprios
documentos. O README, este índice e os guias estão em
[português do Brasil][reading-pt], [inglês][reading-en] e
[espanhol][reading-es]; os demais documentos, só em português. O idioma salvo na
CLI orienta as mensagens da ferramenta e a comunicação dos agentes.

[Voltar ao projeto](../README.md)

[install]: guides/installation.md#o-que-fica-no-projeto
[update]: guides/installation.md#atualizar-e-escolher-agentes
[flow]: guides/workflow.md
[clients]: ../.pbai4devs/COMPATIBILIDADE.md
[tests]: guides/tools-and-testing.md
[contrib]: ../CONTRIBUTING.md
[examples]: https://github.com/pathbit/AgentDevKit/tree/main/examples
[resources]: guides/resources.md
[development]: maintainers/development.md

[reading-pt]: README.md
[reading-en]: en/README.md
[reading-es]: es/README.md
