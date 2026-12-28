---
description: Complementar las instrucciones existentes sin sustituir contenido humano.
status: approved
version: 0.0.12
---

# Integración sin sustitución

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> El contrato siguiente es histórico. La decisión posterior es no editar
> `.git/info/exclude` ni crear o modificar ignores en la raíz o en los
> clientes. También se conservan los ignores existentes en el hub. La revisión
> de los criterios y su validación están pendientes en el
> [roadmap](../../product/roadmap.md).
>
> El criterio AC-006 registra la integración TOML de versiones anteriores.
> Desde `0.0.36`, el kit deja de crear o renovar referencias en `.gemini/`. En
> la [migración][migration], el kit conserva el contenido propio y puede
> retirar solo su contribución comprobada. `GEMINI.md` sigue en Antigravity.

## Objetivo

Al instalar, actualizar o sincronizar, añadir referencias de AgentDevKit a los
archivos de instrucciones existentes. Preservar el contenido, los metadatos,
los nombres, los permisos y el índice Git del usuario, incluso en colisiones de
nombres.

## Contrato

- Las entradas existentes de la raíz reciben un bloque corto; los alias únicos
  como `agents.md` se reutilizan sin crear una segunda entrada.
- Las skills, los agentes, las reglas y los comandos Markdown existentes
  reciben solo una referencia al hub. El frontmatter humano no se sustituye.
- Los comandos de Gemini existentes reciben la referencia dentro de `prompt`,
  en TOML válido. La sintaxis no admitida se conserva y se informa.
- El estado registra la propiedad del bloque, nunca la del archivo humano
  entero.
- Las actualizaciones conservan las ediciones humanas fuera del bloque. Los
  marcadores ambiguos o los bloques adulterados impiden la sustitución, incluso
  con `--force`.
- Eliminar un recurso administrado elimina solo su contribución comprobada.
- Los archivos humanos siguen sujetos a las decisiones de Git del propio
  proyecto; el kit ignora sus derivados archivo por archivo, no la carpeta
  entera del cliente.
- No se siguen los enlaces simbólicos. Las configuraciones ajenas al ámbito de
  las instrucciones no se reformatean ni se fusionan arbitrariamente.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | Las entradas humanas de la raíz reciben la referencia y conservan sus bytes. |
| AC-002 | Las colisiones Markdown conservan frontmatter y texto, con un único bloque. |
| AC-003 | Las repeticiones son idempotentes; las ediciones fuera del bloque se conservan. |
| AC-004 | Los bloques alterados, las ambigüedades y los enlaces no causan pérdida de datos. |
| AC-005 | Retirar el bloque conserva el texto, los permisos y el índice humanos. |
| AC-006 | El TOML mantiene la semántica humana y una referencia válida en el prompt. |
| AC-007 | Git no pasa a ignorar archivos humanos por una propiedad parcial. |
| AC-008 | El paquete real, las regresiones, la madurez y la revisión independiente pasan. |

## Validación

Las fixtures existentes incluyen frontmatter propio, distinta capitalización,
BOM, CRLF, ausencia de salto de línea final, cambios posteriores, archivos ya
staged y comandos estructurados. Probar la pérdida del origen, el rollback,
`--force`, la simulación, `doctor`, `sync --check` y la instalación del paquete
generado.

Las pruebas se versionan. Los respaldos, snapshots e informes quedan ignorados
en `.agent-tests/` o `tmp/`; no modificar proyectos consumidores en esta
entrega.

[migration]: ../../guides/installation.md#actualizar-y-elegir-agentes

[reading-en]: ../../../specs/additive-integration/SPEC.md
[reading-pt]: ../../../pt-BR/specs/additive-integration/SPEC.md
[reading-es]: SPEC.md
