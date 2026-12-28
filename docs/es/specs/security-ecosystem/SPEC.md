---
description: Recursos agénticos integrados y verificaciones de seguridad locales.
status: approved
version: 0.0.11
---

# Ecosistema de seguridad local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo

Instalar procedimientos de seguridad con el kit y conectar skills, comandos,
agentes, reglas, scripts y herramientas en flujos completos. Documentar la
responsabilidad de cada recurso y usar análisis local open source, sin cuenta
ni pago obligatorio. Actualizar talquee-ai-router desde npm a 0.0.10,
preservando su contenido y configuración.

## Contrato

- Las skills explican procedimientos; los agentes asumen una tarea y su
  entrega.
- Los comandos organizan entradas y etapas; los scripts ejecutan acciones
  deterministas.
- Las reglas orientan contextos; las herramientas aportan capacidades locales.
- La instalación incluye las fuentes de seguridad y las referencias de los
  clientes elegidos.
- Los escáneres se instalan de forma explícita, sin iniciar servicios.
- Las descargas públicas están separadas del análisis offline, con pins e
  integridad.
- La falta de una herramienta, una base de datos o una prueba nunca equivale a
  una auditoría aprobada.
- Los secretos, el código y los informes permanecen en local.
- Los escáneres no sustituyen las pruebas de autorización, aislamiento y reglas
  de negocio.
- Preservar el historial y las personalizaciones en los dos repositorios.
- Distribuir los recursos nuevos en 0.0.11, con el router fijado en 0.0.10.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | La instalación incluye skills, reglas, comandos y perfiles de seguridad. |
| AC-002 | La documentación explica los componentes y flujos conectados, con casos de uso. |
| AC-003 | Tres escáneres OSS instalan, actualizan y verifican los pins locales. |
| AC-004 | La auditoría offline detecta fixtures inseguras y distingue los fallos. |
| AC-005 | Los informes no exponen secretos y Git los sigue ignorando. |
| AC-006 | La selección registra fuentes, licencias, límites y correcciones del artículo. |
| AC-007 | El router en 0.0.10 preserva archivos, índice, idioma y clientes. |
| AC-008 | Pasan las regresiones, el paquete real, los espejos y la revisión independiente. |

## Validación

Verificar la creación y el descubrimiento de recursos en instalaciones nuevas y
existentes. Ejecutar escáneres reales contra casos locales seguros e inseguros,
con bases de datos controladas y sin llamadas a servicios de análisis. Probar
descargas, hashes, enlaces, rollback, datos ausentes, errores de los escáneres
y salidas redactadas.
Comparar snapshots del router antes y después de la actualización desde npm.

El código de las pruebas se versiona; las bases de datos, los binarios, los
informes y los snapshots quedan en `.agent-tests/`, `.local/` o `tmp/`,
ignorados por Git.

[reading-en]: ../../../specs/security-ecosystem/SPEC.md
[reading-pt]: ../../../pt-BR/specs/security-ecosystem/SPEC.md
[reading-es]: SPEC.md
