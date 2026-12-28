---
description: Proxy local opcional para URL de desarrollo estables.
language: es
---

# Portless

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Origen: [documentación oficial](https://portless.sh). Apache-2.0; Node 24+.
Configuración y canal `latest`: [TOOL.json](../../../../../.pbai4devs/tools/portless/TOOL.json).

```console
node .pbai4devs/tools/portless/SCRIPT.mjs install
node .pbai4devs/tools/portless/SCRIPT.mjs run --help
```

Usa el proxy cuando la tarea lo requiera, siguiendo la preparación que defina el
proyecto. Los comandos de ejecución pueden iniciar servicios y configurar una
CA, la confianza o los hosts; el `install` del adaptador solo prepara la CLI. El
estado usa `.local/state/` mediante `PORTLESS_STATE_DIR`; los cambios en el SO
siguen el flujo de configuración explícito de la herramienta. Usa el script con
el binario local.

[Operaciones comunes y plataformas](../README.md).

[reading-en]: ../../../../../.pbai4devs/tools/portless/README.md
[reading-pt]: ../../../../pt-BR/kit/tools/portless/README.md
[reading-es]: README.md
