---
name: run-script
description: Identifica las herramientas instaladas y ejecuta scripts con el intérprete compatible.
language: es
---

# Ejecutar un script

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Con Node 18+ y npm, usa el bootstrap para preparar Node 24+, diagnosticar y
ejecutar el script solicitado, en ese orden. El mínimo de 24 se aplica a Node;
comprueba npm por separado e informa su versión solo cuando la hayas medido:

```sh
node .pbai4devs/scripts/prepare-tools/BOOTSTRAP.mjs --execute <script> [argumentos...]
```

Si el diagnóstico falla, inspecciona la causa; el script no se ejecuta. Un
diagnóstico correcto significa que el inventario se completó, no que las
dependencias estén necesariamente listas. `--execute --no-install`
solo omite la descarga e instalación del runtime; usa el actual, el primer Node
del PATH o el de la caché, si es compatible. No restringe el diagnóstico ni el
script hijo. Cuando el acceso a la red o las instalaciones estén prohibidos,
ejecuta solo pasos que hayan demostrado ser compatibles con esas restricciones o
usa un aislamiento adecuado. Sin Node/npm, instálalos con el mecanismo del SO
cuando esté autorizado. Conserva la operación y los argumentos solicitados.

Prefiere los scripts existentes. Usa `--execute --plan <script>` para
previsualizar la ejecución sin instalar ni diagnosticar; el plan usa las mismas
opciones de runtime. Comprueba los requisitos previos, los efectos y la
autorización, y después ejecútalo sin `--plan`.
El selector directo sigue disponible y no hace preparación ni diagnóstico.
La salida del bootstrap combina información del runtime, diagnóstico y
ejecución; identifica cada parte antes de informar el resultado del script.
Para redirigir a stderr los metadatos y el diagnóstico del kit, usa `--raw`
antes del nombre; los errores también comparten stderr. Sin salidas adicionales
del entorno, los planes y la ayuda en modo raw dejan stdout vacío. Las precargas
en `NODE_OPTIONS` pueden escribir en stdout antes que el kit; si necesitas bytes
estrictos, controla el entorno sin cambiarlo automáticamente. Los argumentos
posteriores al nombre pertenecen al script objetivo.
Consulta la [referencia](../../../scripts/run-script/README.md).

Si la salida informa `playwright-mcp`, usa el conector como se describe en la
[referencia](../../../scripts/test-browser/REFERENCE.md). No ejecutes ese
archivo como Node. Sin el conector requerido, informa el requisito previo.

Versiona las automatizaciones reutilizables y sus pruebas; guarda en
`.agent-tests/` solo diagnósticos, informes y capturas. Resume el comando, el
resultado y los fallos; lee las salidas completas solo para investigar
problemas.

[reading-en]: ../../../../../../.pbai4devs/skills/project/run-script/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/project/run-script/SKILL.md
[reading-es]: SKILL.md
