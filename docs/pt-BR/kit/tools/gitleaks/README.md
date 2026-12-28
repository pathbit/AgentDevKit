---
description: Instalação local revisada do gitleaks.
language: pt-BR
---

# gitleaks

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Procura segredos em arquivos e no histórico Git.

Versão revisada: **8.30.1**. Licença: [MIT](https://github.com/gitleaks/gitleaks/blob/v8.30.1/LICENSE).
Os downloads vêm da [release oficial](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1);
cada plataforma tem SHA-256 fixado em `TOOL.json`.

`SCRIPT.mjs install` baixa e verifica o executável. `update` aplica a versão
revisada do catálogo; não seleciona `latest` sem revisão. `check` verifica
integridade e versão sem rede; `run` preserva argumentos e código de saída.
Use `node .pbai4devs/tools/gitleaks/SCRIPT.mjs <ação>`.

Use os comandos de segurança do kit para obter saída redigida. Resultados
exigem triagem; revogar credenciais reais continua necessário.

Binários, caches e resultados ficam locais e ignorados. O CLI não exige
conta nem pagamento. Consulte o [gerenciador](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/gitleaks/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/gitleaks/README.md
