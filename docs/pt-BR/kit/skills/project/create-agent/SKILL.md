---
name: create-agent
description: Cria ou atualiza perfis compartilhados de agentes e apontamentos.
language: pt-BR
---

# Criar agente

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Edite `.pbai4devs/agents/<nome>/AGENT.md` como fonte única. Preserve as
instruções e permissões existentes. Defina a entrada e quem recebe o
resultado. Veja o [revisor](../../../agents/reviewer/AGENT.md), que
precisa do diff fornecido e trabalha sem acesso ao terminal.

1. No cabeçalho YAML, defina `name` e use `description` para indicar quando
   delegar. Para o Claude, liste o mínimo de ferramentas em `tools`, bloqueie
   as desnecessárias em `disallowedTools` e escolha `model` e `color`. Só
   pré-carregue as skills necessárias. O implementador usa
   `skills: [implement-spec]`.
2. Após o H1, deixe uma linha em branco e escreva um parágrafo
   autossuficiente em texto simples, com até 500 caracteres. Indique o
   papel, os limites e a saída esperada. Coloque procedimentos e links
   para skills nos parágrafos seguintes. O Claude recebe o primeiro
   parágrafo e um link para a fonte.
3. Preserve o `claude.yaml` do usuário ao lado da fonte. Ele substitui o
   cabeçalho inteiro do Claude, por isso confira suas permissões à parte.
   Os 11 perfis do kit dispensam esse arquivo. Mantenha os YAMLs dos demais
   clientes, inclusive do Antigravity. Cabeçalhos genéricos usam apenas
   `name` e `description`.
   Mantenha a política registrada por instalações anteriores ao atualizar.
4. Deixe os hooks desativados por padrão. Revise cada hook solicitado antes
   de configurá-lo explicitamente. Confira a configuração local offline com
   `node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe`.
5. Atualize o índice e o guia. Execute `sync` e `sync --check` pela CLI,
   inclusive após renomear ou remover um perfil. Deixe a CLI recriar o
   manifesto. Confira as permissões, o prompt e os links gerados para cada
   cliente escolhido. Se o cliente não encontrar o perfil, peça a leitura
   explícita da fonte.

[reading-en]: ../../../../../../.pbai4devs/skills/project/create-agent/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/create-agent/SKILL.md
