---
description: Pruebas del paquete, la instalación y la distribución de AgentDevKit.
---

# Pruebas del paquete

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El código de prueba y las fixtures se versionan y no se copian a los proyectos
atendidos. Los clones y los resultados quedan en `tmp/`, `.agent-tests/` o en
un directorio temporal, fuera de Git; una salida local explícita exige que se
compruebe que está ignorada.
Para un solo archivo, usa `node --test tests/<archivo>.test.mjs`.

## Comandos por objetivo

| Objetivo | Comando | Requisito previo y salida |
| --- | --- | --- |
| Probar el producto | `npm test` | Node 24+, npm y Git. |
| Comprobar recursos, enlaces y documentación | `npm run check` | — |
| Verificar todo y el paquete real | `npm run verify` | Construye el tarball y lo pasa a la prueba de distribución. |
| Instalar, actualizar y preservar archivos con el paquete real | `npm run test:distribution` | Sin `AGENTDEVKIT_TARBALL`, genera un paquete temporal. |
| Actualizar de la versión publicada a la candidata | `npm run test:upgrade -- --from-version <versión> --to-tarball <tgz>` | Red, con `--from-version`. Resultado en `tmp/upgrade-packages/`, con el origen y los hashes de los dos paquetes. |
| Instalar y actualizar en los proyectos reales de la [matriz](fixtures/oss-projects.json) | `npm run test:oss -- --tarball <tgz>` | Red; fuera de `npm test`. Clones y evidencias en `tmp/oss-compatibility/`. |
| Inventario y mantenimiento de la documentación en los mismos proyectos | `npm run test:docs -- --tarball <tgz>` | Red. |
| Paquete del checkout en un Linux aislado, sin red | `node tests/compose-package-smoke.mjs` | Node 24+, npm, Git, Docker Compose y la imagen `node:24-bookworm` local. |
| Filtro real del `.dockerignore` | `node tests/dockerignore-context.mjs` | Docker Buildx; depende del builder local. |
| Instalación sin dependencias de la aplicación (carpeta vacía, documentación, siete lenguajes y monorepo) | `node --test tests/project-portability.mjs` | Node 24+ y Git. |
| 40 proyectos sintéticos por ronda con un paquete extraído | `node tests/project-matrix.mjs --package <carpeta>/package --version <versión>` | Node 24+. `RESULT.json`, snapshots y logs en una carpeta exclusiva. |
| Coherencia de una salida conservada de la matriz | `node tests/matrix-audit.mjs <salida> <origen> --package <carpeta>/package --runner-root "$PWD"` | `<salida>` contiene `RESULT.json`; `<origen>` es el directorio padre del archivo del campo `report` antes de mover la salida. |
| Descubrimiento de skills y perfiles en clientes nativos | `node tests/native-client-matrix.mjs --package <carpeta>/package --version <versión>` | Node 24+, un paquete de confianza y las CLI de OpenCode y Copilot. |
| Actualización de proyectos con la selección de Gemini CLI | `node --test tests/retired-client-migration.test.mjs` | — |
| Alcance de reglas Claude | `node --test tests/claude-rule-scope.test.mjs tests/claude-rule-scope-integration.test.mjs` | — |
| Recuperación concurrente con requisitos previos obligatorios | `ADK_STRICT_RECOVERY_TEST=1 node --test tests/concurrent-recovery.test.mjs` | Ver "Requisitos previos por plataforma". |
| Perfil del CI en Windows | `node scripts/release/pipeline.mjs native-windows` | Windows, NTFS, Node 24, npm y Git. |
| Perfil del CI en macOS | `node scripts/release/pipeline.mjs native-macos` | macOS, Node 24, npm y Git. |
| Todos los grupos opcionales de portabilidad | `npm run ci:portable` | Ejecución local en el sistema actual. |
| Gate de metadatos nativos, igual al del CI | `node scripts/release/pipeline.mjs native-macos-metadata` | macOS. |
| Modo de los archivos temporales del sync | `node --test tests/sync-temporary-privacy.test.mjs` | macOS o Linux. |
| Bloque administrado en 40 ejemplos TOML | `node tests/toml-preservation-proof.mjs` | Fuera de la suite predeterminada. [Spec en borrador](../docs/es/specs/toml-preservation/SPEC.md). |
| Auditar una prueba con modelo ya realizada | `node tests/<auditor>.mjs <prueba> <fixture original> <paquete local>` | Ver "Auditores de evidencia". |

Los runners y los auditores devuelven `1` ante un fallo, un bloqueo, una
diferencia o una matriz incompleta.

## Probar un tarball local

Al validar una entrega, genera el tarball del checkout una vez y reutilízalo.
`AGENTDEVKIT_TARBALL` exige una ruta absoluta.

```console
npm run build
version=$(node -p 'require("./package.json").version')
archive=".agent-tests/release/$version/agentdevkit-$version.tgz"
published=$(npm view @pathbit/agentdevkit@latest version --registry=https://registry.npmjs.org)
AGENTDEVKIT_TARBALL="$PWD/$archive" npm run test:distribution
npm run test:upgrade -- --from-version "$published" --to-tarball "$archive"
work=$(mktemp -d)
tar -xzf "$archive" -C "$work"
node tests/project-matrix.mjs --package "$work/package" --version "$version"
```

## Opciones y variables

| Dónde | Opción o variable | Efecto |
| --- | --- | --- |
| `test:distribution` | `AGENTDEVKIT_TARBALL=<tgz>` | Prueba el tarball indicado y registra los hashes de antes y después en `.agent-tests/release-artifact-verification.json`. `npm run verify` pasa el tarball que acaba de construir. |
| `test:upgrade` | `--from-version <versión>`, `--from-tarball <tgz>`, `--to-tarball <tgz>` | Origen publicado o archivo local; sin `--to-tarball`, empaqueta el checkout. |
| `test:oss`, `test:docs` | `--tarball <tgz>`, `--version <versión>`, `--project express`, `--help` | Sin argumentos de paquete, `test:oss` empaqueta el checkout y `test:docs` reutiliza ese tarball. `--tarball` espera la versión del checkout; añade `--version` si es otra. `--version` por sí solo comprueba npm público. `--project` ejecuta un caso. |
| `project-matrix.mjs` | `--rounds <n>`, `--start-round <n>`, `--jobs 1..4`, `--output <dir>` | 40 casos por ronda, hasta 100 rondas (`--rounds 25` planifica 1.000 proyectos). `--start-round 11 --rounds 5` ejecuta las rondas 11 a 15 con la numeración de la matriz completa. Sin límite global de tiempo ni de disco. |
| `compose-package-smoke.mjs`, `native-client-matrix.mjs` | `--output <dir>` | Como en la matriz: directorio temporal existente, fuera de repositorios Git; el runner crea una subcarpeta nueva. En macOS, se acepta `/tmp`; los enlaces se rechazan. |
| `claude-agent-evidence.mjs` | `--recorded-project <ruta original>` | Compara las rutas registradas en los eventos de una prueba que se ha movido. |
| `copilot-fleet-evidence.mjs` | cuarto argumento `original` o `path` | `original` para las referencias del paquete; `path` para el experimento que hace visible la ruta en el enlace. |
| Recuperación y bits especiales | `ADK_STRICT_RECOVERY_TEST=1` | Un requisito previo ausente hace fallar la prueba en lugar de omitirla. El perfil `full` de la pipeline activa la variable. |
| Prueba local del lanzador con Node 18 (`runtime-minimum.test.mjs`) | `ADK_TEST_NODE24=<ruta absoluta>` | Node 24 con npm: la prueba prepara una caché aislada y confirma que el bootstrap la selecciona. No prueba la descarga del runtime. |

## Requisitos previos por plataforma

- **macOS:** los casos nativos de las pruebas `mac-*`, los de
  `state-directory-xattr` y los doce de `concurrent-recovery` solo se ejecutan
  en él. El perfil `native-macos-metadata` exige los doce, sin skips ni TODOs.
- **Linux:** los tres casos de atributo extendido de `concurrent-recovery`
  exigen Perl con `syscall.ph` y un volumen compatible.
- **Windows:** se omiten las pruebas POSIX de recuperación y de captura de
  respaldo, las de bits especiales, `makefile-guards` y
  `xattr-stage-diagnostics`.
- `makefile-guards` exige GNU Make y un shell POSIX; `xattr-stage-diagnostics`,
  npm y `tar`.

## Leer los resultados

- **Matriz de proyectos.** `coverageAssessment` resume las cinco operaciones y
  `coverage` guarda solo la última: evalúa el caso por el estado agregado y por
  el assessment. Una etapa sin cobertura válida, un timeout o un exceso de
  salida dejan el caso sin verificar. `ruleScopes` registra las pruebas de
  alcance; los orígenes humanos y los alcances ambiguos quedan `not-verified`.
  Compara lotes solo con el mismo paquete y la misma revisión del runner: el
  informe no concilia lagunas ni solapamientos.
- **Auditoría de la matriz.** `audit: consistent` indica coherencia incluso
  cuando `matrixStatus` es `failed` o `not-verified`; comprueba los dos.
- **Proyectos reales.** Un bloqueo por una configuración preexistente aparece
  como fallo, con los archivos preservados. En Zod, se preservan los enlaces
  `CLAUDE.md`, `README.md` y `.codex/skills`. EF6 puede bloquear la instalación
  cuando una excepción del `.gitignore` existente expone cachés de pruebas.
- **Clientes nativos.** La referencia estructural, el descubrimiento y la
  ejecución se registran por separado para cada skill y perfil. El runner no
  usa un modelo: toda ejecución queda `not-run`.

## Auditores de evidencia

Comprueban los eventos de una prueba ya hecha, sin volver a llamar al modelo.
La prueba original puede consumir créditos del servicio. Las evidencias quedan
fuera de Git y no se sanean: los eventos de entrada pueden contener datos
sensibles.

| Auditor | Comprueba |
| --- | --- |
| `copilot-evidence.mjs` | Descubrimiento, invocación, lectura, marcadores y archivos protegidos de una skill en Copilot; rechaza herramientas inesperadas. |
| `claude-evidence.mjs` | Invocación, referencia cargada, lectura del origen, marcadores y archivos protegidos en Claude Code. `unavailable` incluye un resultado ausente, duplicado o fuera de orden. |
| `claude-agent-evidence.mjs` | Delegación a los perfiles de [Claude Code](https://code.claude.com/docs/en/sub-agents). `passed` cubre la selección, la lectura, la respuesta, el orden de los eventos y la preservación; `swarmPassed` exige además paralelismo observado; `childPromptTextObserved` indica si apareció el prompt del hijo. |
| `copilot-fleet-evidence.mjs` | Delegación y lectura por cada subagente en Copilot; rechaza la prueba si una lectura fuera de la fixture no tiene una denegación explícita. |

## Lo que las pruebas no demuestran

- **Uso real.** Las pruebas son estructurales: archivos, índice Git, hashes y
  descubrimiento. No ejecutan skills, agentes, clientes ni las aplicaciones
  clonadas, y no demuestran la activación de una regla en el cliente ni la
  calidad de un texto escrito por un modelo.
- **Concurrencia.** Las verificaciones no son atómicas: no detectan un cambio
  revertido dentro de un mismo proceso ni un intercambio entre la comprobación
  y la escritura. No modifiques la carpeta de una ejecución en uso.
- **Metadatos.** Las ACL, los atributos ocultos, los directorios y otros
  sistemas de archivos solo se cubren donde hay fixture. En Windows, solo se
  compara el bit de escritura que informa Node. Las refs y los metadatos de Git
  fuera de las rutas listadas en las fixtures no entran en los snapshots.
- **Autenticidad.** Ningún runner ni auditor autentica el paquete, la ejecución
  ni a quien revisa. Los auditores comparan las rutas como texto y no detectan
  un enlace interno que apunte fuera.
- **Aislamiento.** `--package` ejecuta el código indicado con los permisos del
  usuario: usa solo un paquete y binarios de confianza, o un sandbox externo.
  Tener HOME, XDG y el Git global aislados no bloquea la red ni el sistema de
  archivos, y no se prueban credenciales ni configuraciones reales. En Windows,
  un timeout solo termina el proceso hijo.
- **Otras versiones.** La matriz usa solo la CLI del paquete probado: la
  actualización desde otra versión se hace con `test:upgrade`. No se prueba la
  colisión de catálogos personalizados.
- **Pendientes conocidos.** La sustitución concurrente del temporal después de
  un enlace correcto y el rollback completo todavía no tienen pruebas. La
  prueba TOML no sustituye a un parser independiente ni a clientes reales. El
  smoke en Compose no cubre flujos de agentes, recuperación concurrente,
  Windows ni el paquete publicado; la del `.dockerignore` no cubre montajes
  bind.

[reading-en]: README.md
[reading-pt]: README.pt-BR.md
[reading-es]: README.es.md
