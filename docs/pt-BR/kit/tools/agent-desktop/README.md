---
description: Origem e uso local opcional do agent-desktop.
language: pt-BR
---

# Agent-desktop

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origem: [instalação oficial](https://agent-browser.dev/desktop/installation).
O [TOOL.json](../../../../../.pbai4devs/tools/agent-desktop/TOOL.json) define o pacote npm, canal `latest`, plataformas e probe.

```console
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs install
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs update
node .pbai4devs/tools/agent-desktop/SCRIPT.mjs run status
```

Use `check` para conferir a instalação e `run version` para ver a versão.
O script usa `AGENT_DESKTOP_HOME` em `.local/state`, sem alterar `HOME`.
O preparo comum exige Node 24+/npm. A interação depende do SO:
[macOS 13+ e permissões](https://agent-browser.dev/desktop/platforms/macos),
[Linux com glibc e sessão AT-SPI](https://agent-browser.dev/desktop/platforms/linux)
ou Windows compatível. Instalar não concede permissões nem abre aplicações.
Antes de agir, leia `run skills get desktop` e `run skills get platform`.

[reading-en]: ../../../../../.pbai4devs/tools/agent-desktop/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/agent-desktop/README.md
