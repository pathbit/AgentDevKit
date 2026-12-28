---
description: Instalação local revisada do opengrep.
language: pt-BR
---

# opengrep

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Executa regras SAST armazenadas no projeto.

Versão revisada: **1.33.1**. Licença: [LGPL-2.1](https://github.com/opengrep/opengrep/blob/v1.33.1/LICENSE).
Os downloads vêm da [release oficial](https://github.com/opengrep/opengrep/releases/tag/v1.33.1);
cada plataforma tem SHA-256 fixado em `TOOL.json`.

`SCRIPT.mjs install` baixa e verifica o executável. `update` aplica a versão
revisada do catálogo; não seleciona `latest` sem revisão. `check` verifica
integridade e versão sem rede; `run` preserva argumentos e código de saída.
Use `node .pbai4devs/tools/opengrep/SCRIPT.mjs <ação>`.

Use `--config` com regras locais e `--disable-version-check`. Não use `auto`
ou URLs de regras no modo local.

Binários, caches e resultados ficam locais e ignorados. O CLI não exige
conta nem pagamento. Consulte o [gerenciador](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/opengrep/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/opengrep/README.md
