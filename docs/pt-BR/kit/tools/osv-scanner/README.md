---
description: Instalação local revisada do osv-scanner.
language: pt-BR
---

# osv-scanner

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Compara dependências com bases de vulnerabilidades baixadas previamente.

Versão revisada: **2.7.1**. Licença: [Apache-2.0](https://github.com/google/osv-scanner/blob/v2.7.1/LICENSE).
Os downloads vêm da [release oficial](https://github.com/google/osv-scanner/releases/tag/v2.7.1);
cada plataforma tem SHA-256 fixado em `TOOL.json`.

`SCRIPT.mjs install` baixa e verifica o executável. `update` aplica a versão
revisada do catálogo; não seleciona `latest` sem revisão. `check` verifica
integridade e versão sem rede; `run` preserva argumentos e código de saída.
Use `node .pbai4devs/tools/osv-scanner/SCRIPT.mjs <ação>`.

Use `--offline` para impedir consultas durante a varredura. A atualização das
bases é uma operação separada; ausência de base não significa ausência de
vulnerabilidades.

Binários, caches e resultados ficam locais e ignorados. O CLI não exige
conta nem pagamento. Consulte o [gerenciador](../../scripts/prepare-tools/README.md).

[reading-en]: ../../../../../.pbai4devs/tools/osv-scanner/README.md
[reading-pt]: README.md
[reading-es]: ../../../../es/kit/tools/osv-scanner/README.md
