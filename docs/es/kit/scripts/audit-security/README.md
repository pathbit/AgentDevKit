---
description: Análisis local de secretos, dependencias y patrones de código.
language: es
---

# Auditar seguridad

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Requiere Node.js 24+ y herramientas preparadas con `setup security` en el
gestor. El comando nunca instala herramientas ni envía las fuentes a servicios
remotos.

```console
node .pbai4devs/scripts/audit-security/SCRIPT.mjs check
node .pbai4devs/scripts/audit-security/SCRIPT.mjs update-data --ecosystems npm,Go
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run
node .pbai4devs/scripts/audit-security/SCRIPT.mjs run --checks secrets,sast
```

`run` usa una instantánea de texto sin seguir enlaces. Excluye binarios,
directorios generados y ajustes que podrían suprimir hallazgos. El informe
registra las exclusiones. `--target` limita la ejecución a una carpeta dentro
del proyecto; `--include-history` añade el historial de Git a la comprobación de
secretos y exige que el destino sea la raíz de ese repositorio. Las carpetas
`dist/` y `build/` también se leen; un bundle de texto no queda oculto solo por
ser un artefacto de build.
`examples/generated/` se excluye solo cuando la ignora una regla de un
`.gitignore` idéntico al blob del índice y el índice no contiene rutas de la
carpeta. El ignore global, `info/exclude` y las reglas presentes solo en el
árbol de trabajo no la excluyen. Seleccionar la carpeta directamente con
`--target` también la analiza.

`update-data` descarga solo bases de datos públicas de OSV por HTTPS, sin
analizar ni enviar el proyecto. Las bases quedan en la caché local del escáner,
con tamaño, fecha y un SHA-256 de integridad local. Ese hash no es una firma
del publicador. Antes de la promoción, valida ZIP/ZIP64, límites, CRC y los
registros JSON de OSV. Las actualizaciones conservan la base anterior si falla
la descarga o la promoción.

Los análisis usan Gitleaks, OSV con `--offline` y Opengrep con reglas JS/TS
locales. Las reglas propias del kit detectan entradas HTTP en `eval`, shell y
consultas SQL, además de TLS desactivado; requieren un triaje del contexto y no
prueban que sea explotable. OSV requiere bases locales de los ecosistemas
detectados. Una herramienta o base ausente, o un error de parsing, produce un
estado incompleto, nunca una aprobación.

| Código de salida | Significado |
| --- | --- |
| `0` | Comprobaciones terminadas sin hallazgos; los elementos no aplicables quedan explícitos. |
| `1` | Hallazgos por triar. |
| `2` | Ejecución no válida, interrumpida o incompleta. |

Los resultados censurados quedan en
`.agent-tests/security/<ejecucion>/report.json`. No incluyen código,
coincidencias ni valores de secretos. El JSON sin procesar y las instantáneas
temporales se eliminan. Un destino de `--output` debe ser nuevo, estar ignorado
por Git y quedar bajo `.agent-tests/`. La carpeta de trabajo
`.agent-tests/security/` también debe estar ignorada. La auditoría rechaza
redirecciones de Git y rutas que puedan entrar en conflicto con el índice; no
cambia la configuración de Git; desactiva `fsmonitor` en sus consultas y en el
entorno que entrega a los escáneres.
Cuando detecta que la carpeta de trabajo se sustituyó, la auditoría detiene la
limpieza y conserva el contenido que encontró. La verificación y la eliminación
no son atómicas; evita cambiar esa carpeta durante la ejecución.

La instantánea admite hasta 20 mil archivos, 10 MiB por archivo y 256 MiB en
total. Una base de OSV puede tener hasta 512 MiB; superar los límites deja la
ejecución incompleta. La validación admite hasta un millón de entradas ZIP,
16 MiB por registro y 2 GiB sin comprimir. Acota `--target` cuando sea
necesario.
Al terminar, vuelve a enumerar el alcance: añadir o quitar archivos, o cambiar
tipo, modo o contenido durante el análisis, invalida la aprobación.

Los escáneres no validan la autorización por objeto o tenant, RLS ni las
Firebase Rules. Completa el flujo con la skill [review-security][skill] y sus
pruebas negativas.

[skill]: ../../skills/security/review-security/SKILL.md

[reading-en]: ../../../../../.pbai4devs/scripts/audit-security/README.md
[reading-pt]: ../../../../pt-BR/kit/scripts/audit-security/README.md
[reading-es]: README.md
