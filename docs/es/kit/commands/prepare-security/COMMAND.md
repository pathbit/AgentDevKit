---
description: Prepara escáneres locales y bases de datos públicas para el análisis sin conexión.
language: es
---

# Preparar la seguridad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Entrada: el proyecto y sus ecosistemas de dependencias, como `npm` o `Go`.
Comprueba que haya Node.js 24+ y revisa los
[requisitos previos](../../scripts/prepare-tools/README.md).

Usa [run-script](../../skills/project/run-script/SKILL.md):

```console
node .pbai4devs/scripts/prepare-tools/SCRIPT.mjs setup security
node .pbai4devs/scripts/audit-security/SCRIPT.mjs update-data --ecosystems npm,Go
node .pbai4devs/scripts/audit-security/SCRIPT.mjs check
```

Elige solo los ecosistemas presentes; no descargues bases de datos por
suposición.
La actualización usa descargas públicas y no envía fuentes ni inventarios.
Salida: herramientas y bases de datos preparadas, versiones y pendientes. No
inicia servidores ni ejecuta pruebas de seguridad sobre la aplicación.

[reading-en]: ../../../../../.pbai4devs/commands/prepare-security/COMMAND.md
[reading-pt]: ../../../../pt-BR/kit/commands/prepare-security/COMMAND.md
[reading-es]: COMMAND.md
