---
description: Presentación pública, licencia y actualización verificada del kit.
status: approved
version: 0.0.6
---

# Presentación pública y licencia

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

## Objetivo y autorización

Publicar una versión estable de AgentDevKit con identificación clara en npm,
un README legible y la licencia incluida en el hub instalado. Después de la
publicación, actualizar `talquee-ai-router` preservando sus archivos y datos.

Alcance autorizado por la solicitud del usuario. La aprobación permite ejecutar
el trabajo; las pruebas, la publicación y la actualización exigen sus propias
evidencias.
Dependencias: [PRD](../../product/prd.md), [diseño](../../product/design.md) e
[instalación desde el registry](../v0.0.5/SPEC.md).

## Contrato

- Declarar en el paquete el autor PathBit, palabras clave relevantes y la
  licencia MIT.
- Derivar el README publicado de la fuente sin modificar el archivo versionado:
  quitar el YAML y convertir los enlaces locales en URL absolutas de GitHub.
- Usar el `LICENSE` de la raíz del paquete como fuente de `.pbai4devs/LICENSE`.
  Preservar la licencia de la raíz del consumidor y proteger los conflictos en
  el hub.
- Mantener Node 18+ en el launcher y Node 24+ en el núcleo; aislar las
  credenciales y la caché en las pruebas de consumo público, sin instalar
  herramientas de forma implícita.
- Confirmar `latest`, la integridad y la descarga antes de las pruebas
  anónimas.
- Simular la actualización del router, comprobar la propiedad y preservar los
  datos, las configuraciones, las herramientas locales y los commits humanos
  existentes.

No crear documentos de producto en el router, ni redefinir su licencia ni
modificar versiones publicadas. La entrega no promete una ausencia total de
bugs.

## Criterios de aceptación

| ID | Resultado observable |
| --- | --- |
| AC-001 | El paquete identifica a PathBit, las palabras clave y la licencia MIT. |
| AC-002 | El README del TGZ no tiene YAML; los enlaces locales pasan a ser absolutos. |
| AC-003 | El hub recibe la licencia canónica sin modificar la del consumidor. |
| AC-004 | El runtime y el consumo público mantienen los contratos de entorno. |
| AC-005 | La versión estable en `latest` se instala y funciona sin autenticación. |
| AC-006 | El router actualizado preserva archivos, datos y commits anteriores. |

## Plan de verificación

Los resultados quedan en `.agent-tests/public-package/`, separados de esta
spec.
El código de las pruebas se versiona. Cada prueba registra el comando, la
versión, los requisitos previos, la aserción y la ruta de la evidencia en el
informe de revisión.

- **AC-001:** inspeccionar el `package.json` del TGZ exacto y los metadatos de
  npm; comparar la autoría, las palabras clave, MIT y la versión con la fuente
  aprobada.
- **AC-002:** probar el empaquetado y extraer el TGZ; verificar la primera
  línea, los enlaces a archivos/imágenes y que se preserven los bytes del
  README fuente.
- **AC-003:** ejecutar las pruebas de instalación y distribución en proyectos
  nuevos y existentes; comparar las licencias y probar el conflicto, el
  respaldo y el diagnóstico.
- **AC-004:** ejecutar las pruebas del launcher, la publicación y la
  distribución; demostrar la compatibilidad de runtime, la caché aislada y la
  ausencia de tokens en el consumidor.
- **AC-005:** publicar el artefacto aprobado; consultar `latest` y descargar;
  ejecutar `--version`, `init`, `doctor` y `sync --check` con un destino y una
  caché nuevos.
- **AC-006:** guardar los hashes y el estado Git del router, revisar
  `--dry-run`, aplicar la versión fijada y repetir el diagnóstico y la
  sincronización; comparar los archivos propios, ocho recibos de herramientas y
  el historial con el estado anterior.

La revisión independiente comprueba el informe y los hallazgos antes de dar por
terminado.
Este cambio exige una terminal y el registry npm; no modifica ninguna interfaz
web ni de escritorio.

## Documentación afectada

Actualizar el README público, las guías de instalación/publicación, el PRD, el
diseño, el roadmap, el índice de specs, el changelog y la descripción de la
licencia en el hub. Revisar solo las partes del README del router afectadas por
la actualización, preservando su contexto.

[Specs](../README.md) · [Paquete npm](../../maintainers/packages.md)

[reading-en]: ../../../specs/v0.0.6/SPEC.md
[reading-pt]: ../../../pt-BR/specs/v0.0.6/SPEC.md
[reading-es]: SPEC.md
