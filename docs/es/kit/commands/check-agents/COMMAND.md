---
description: Comprueba la estructura, las pruebas y las herramientas locales de los agentes.
language: es
---

# Comprobar agentes

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Requisito previo: Node.js 24+. En la raíz del proyecto, ejecuta en este orden:

```console
node .pbai4devs/scripts/check-resources/SCRIPT.mjs
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs check base
```

El primer script comprueba el catálogo, los [recursos][recursos] y las
referencias del manifiesto actual. Cuando añadas YAML nativo de un cliente,
incorpóralo primero mediante la CLI en el flujo [sync](../sync/COMMAND.md).
Usa el mismo flujo para corregir diferencias. El segundo script comprueba las
[herramientas existentes][tools].
Cuando haya suites de pruebas en `scripts/<nombre>/tests/`, ejecuta también las
[pruebas de infraestructura][infra]:
`node .pbai4devs/scripts/test-infrastructure/SCRIPT.mjs`.
Cuando cambies el catálogo, la instalación o la sincronización, ejecuta también
`node .pbai4devs/scripts/test-maturity/SCRIPT.mjs run`.

Devuelve el resultado de cada paso y las evidencias en `.agent-tests/`. Ante
`partial`, informa el caso, su motivo y el entorno donde debe ejecutarse la
prueba. Las pruebas web usan [test-browser](../test-browser/COMMAND.md).

[recursos]: ../../scripts/check-resources/README.md
[infra]: ../../scripts/README.md#script-de-infraestructura
[tools]: ../../scripts/prepare-tools/README.md

[reading-en]: ../../../../../.pbai4devs/commands/check-agents/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/check-agents/COMMAND.md
[reading-es]: COMMAND.md
