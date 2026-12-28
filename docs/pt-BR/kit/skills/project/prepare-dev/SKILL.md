---
name: prepare-dev
description: Faz um projeto existente rodar na máquina ou repara seu ambiente, seguindo a stack e os comandos atuais.
language: pt-BR
---

# Preparar desenvolvimento

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Inspecione somente este repositório. Reutilize o resultado atual de
[diagnose](../../../commands/diagnose/COMMAND.md) ou execute a consulta.
Confira README, arquivos ocultos, manifests, lockfiles, Makefile, Compose,
Dockerfiles, exemplos de configuração, CI e conectores. Identifique o comando
real e o que é obrigatório para o fluxo. Se a consulta ao Docker falhar, relate
**não verificado**. Sem rede permitida e sem contexto Docker comprovadamente
local, execute o script de diagnóstico com `--no-docker-probe`, conforme
o comando acima. O bootstrap faz seu próprio diagnóstico antes de encaminhar.

Só trate a seleção de clientes se o pedido envolver a instalação ou
configuração do kit. Reúna dúvidas sobre o erro, objetivo,
serviços, credenciais, versões, porta e dados a preservar.
Use o [modelo de ambiente](../../../templates/local-environment/TEMPLATE.md)
para as lacunas.

Execute reparos autorizados no ambiente. Preserve produto, stack e documentos.
Mudanças funcionais, de arquitetura, de versões da stack ou de dados exigem
decisão própria.
Para ferramentas do kit necessárias à tarefa, use `setup <seleção>` no
[preparo de ferramentas](../../../commands/install-tools/COMMAND.md).
Siga os lockfiles e os comandos da stack para preparar os serviços. Se o projeto
já usar Compose, siga a [regra de ambiente](../../../rules/local-environment/RULE.md).
Adapte modelos quando o reparo autorizado exigir e preserve bancos, volumes e segredos.

Valide configuração, build, saúde, migrações acordadas e testes relevantes.
Use `verify-work` para o fluxo real, quando houver aplicação. Relate
comandos para subir e parar, URL ou porta, evidências e pendências. Guarde
resultados em `.agent-tests/`. Atualize documentação afetada e sincronize
se recursos agênticos mudarem. Novas funcionalidades seguem o fluxo de specs.

[reading-en]: ../../../../../../.pbai4devs/skills/project/prepare-dev/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/prepare-dev/SKILL.md
