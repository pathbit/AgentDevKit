---
name: prepare-tools
description: Instala, atualiza ou verifica ferramentas locais do hub pelo nome ou grupo solicitado.
language: pt-BR
---

# Preparar ferramentas

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Identifique a operação e a seleção no [catálogo de ferramentas][catalogo].
Reutilize Node.js 24+ e confira o npm. Sem runtime compatível, siga o
[bootstrap][bootstrap]. O bootstrap de `install-tools` chama
`setup` uma vez. Para consultar ou executar uma ferramenta, prepare só o
runtime quando necessário e retome a operação original.

No [gerenciador][script], use `setup <seleção>` para preparar e verificar,
`install <nome>` ou `update <nome>` para mudar uma instalação, e
`info`, `check` ou `run <nome> [argumentos]` para usar o que existe. Veja
o [comando de instalação][instalar] para escolher a seleção inicial.

Confira as plataformas no `TOOL.json`. A atualização npm usa o registro
oficial. Scanners nativos seguem os pins revisados do catálogo. Para
segurança, use
[prepare-security][seguranca] para distinguir o CLI, a base e a execução
offline. Em navegador, desktop, proxy ou gravação, consulte o guia da
ferramenta e confira dependências e permissões conforme o fluxo real.

Informe versões, resultados e itens não aplicáveis. Instalações anteriores
saudáveis são reutilizadas ou preservadas em falhas. Um probe comprova a
sondagem do executável. Use [verify-work][verificar] para provar
funcionamento no caso de uso.

[catalogo]: ../../../tools/README.md
[bootstrap]: ../../../scripts/prepare-tools/BOOTSTRAP.md
[script]: ../../../scripts/prepare-tools/README.md
[instalar]: ../../../commands/install-tools/COMMAND.md
[seguranca]: ../../../commands/prepare-security/COMMAND.md
[verificar]: ../verify-work/SKILL.md

[reading-en]: ../../../../../../.pbai4devs/skills/project/prepare-tools/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/project/prepare-tools/SKILL.md
