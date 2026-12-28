---
trigger: always_on
description: Mantiene el análisis en local, las herramientas abiertas y las evidencias sin secretos.
language: es
---

# Ejecución local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

En los flujos de seguridad, usa herramientas open source que se ejecuten en
local, sin cuenta obligatoria, licencia de pago ni servicio remoto. Descargar
binarios y bases de datos públicas es un paso de preparación explícito; analizar
código es una operación aparte.

No envíes fuentes, inventarios ni credenciales a las API de escáneres. Desactiva
la telemetría y las consultas remotas según la documentación. Si falta una
herramienta o una base de datos, regístralo como pendiente; no cambies en
silencio a un análisis en la nube.

Limita las pruebas al proyecto y al entorno autorizados. Conserva la
configuración, el contenido humano y los límites del cliente. Los informes
ocultan los secretos y se guardan en `.agent-tests/`; los binarios y las cachés
se guardan en las carpetas locales ignoradas.
El cliente o modelo de IA tiene su propia política de datos: mantén los valores
secretos fuera del contexto y usa referencias enmascaradas en la conversación.

[reading-en]: ../../../../../.pbai4devs/rules/local-execution/RULE.md
[reading-pt]: ../../../../pt-BR/kit/rules/local-execution/RULE.md
[reading-es]: RULE.md
