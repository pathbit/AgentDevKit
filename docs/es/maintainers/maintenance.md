---
description: Verificación, paquetes y releases de AgentDevKit.
---

# Mantenimiento y releases

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Para actualizar el kit en un proyecto, consulta la
[instalación](../guides/installation.md). Esta guía explica cómo mantener y
publicar el generador.

## Mantener fuentes y guías

Edita `src/` para el código, `tests/` para las pruebas y `.pbai4devs/` para los
recursos compartidos. Documenta el objetivo, el requisito previo, el ejemplo y
el resultado esperado. Usa enlaces para los detalles y evita repetir la misma
regla.

Al cambiar layouts, revisa plantillas, compatibilidad y pruebas. Al cambiar
comandos, revisa ayuda, idiomas y ejemplos. El Markdown empieza con
frontmatter y H1. Los resultados y las capturas de verificación siguen
ignorados.

## Verificar sin desperdiciar CI

El CI verifica Linux y reparte la portabilidad en grupos independientes:

| Perfil | Responsabilidad |
| --- | --- |
| Linux / Node 24 | Fuentes, producto, infraestructura, lint y paquete real. |
| Windows / Node 24 | CLI, proyectos, recursos y layout en jobs separados. |
| macOS / Node 24 | Los mismos grupos de portabilidad en jobs separados. |
| Linux / Node 26 | Smoke de compatibilidad. |
| Tres sistemas / Node 18.20.8 | El launcher selecciona el Node 24.13.1 del CI. |
| macOS / Node 24 | Gate nativo de metadatos, además de los grupos portables. |

El perfil de macOS usa el runner estándar `macos-15-intel`. El label
`macos-latest` usa ARM64 y puede tener colas distintas; consulta los
[runners disponibles][runners] antes de cambiar de arquitectura. Las pruebas
locales deben indicar la arquitectura usada.

La distribución real se prueba una vez en el perfil completo. Todos los grupos
de Windows y macOS tienen que pasar para aprobar el CI. Cada grupo tiene su
propio log y límite, lo que facilita identificar la prueba que falló. Las
ejecuciones antiguas de la misma referencia pueden
cancelarse cuando se sustituyen, sin cancelar una publicación en curso.
Las suites nuevas deben integrarse en un grupo portable o registrar una
justificación explícita para ejecutarse solo en el perfil completo.

El workflow [Security tools smoke][security-ci] instala los tres escáneres con
pins revisados en Linux, macOS y Windows. Después analiza fixtures locales sin
red, con casos inseguros y corregidos. Esa prueba valida el funcionamiento de
las herramientas; no certifica la seguridad de una aplicación. Los informes
normalizados se guardan como artifacts, sin binarios ni fuentes de las
fixtures.

`npm run verify` ejecuta el perfil completo. `ci:portable` y `ci:smoke`
ejecutan los demás perfiles en local. `npm run test:examples` verifica los
escenarios en una carpeta temporal fuera de Git cuando el cambio afecta a la
generación.
La [guía de contribución](../CONTRIBUTING.md) explica los checks durante el
desarrollo.

## Cuándo se puede omitir una prueba

El runner de los perfiles de CI exige un resultado observable. Un fallo, una
cancelación, un TODO, un skip sin motivo o un grupo sin pruebas aprobadas
interrumpen el perfil. Una excepción debe indicar el requisito que impide la
ejecución en ese entorno.

- macOS demuestra ACL, xattr, flags y alias del sistema. Las fixtures de
  mayúsculas y de alias dependen del comportamiento real del volumen.
- Windows en NTFS demuestra DACL, flujos alternativos y alias 8.3. La fixture
  debe crear un alias que resuelva el archivo.
- Linux demuestra xattr, ACL POSIX y `O_NOATIME` con un volumen compatible,
  `attr`, `acl` y Python 3 cuando se exige. El perfil completo exige por su
  nombre las tres pruebas de xattr del sincronizador. Una fixture simula la
  falta de `getfattr`.
- `native-linux-ownership` ejecuta cinco casos aislados con un cambio real de
  UID. El resto del perfil completo del CI se ejecuta como usuario común.
- Linux y macOS demuestran bits POSIX, señales a grupos y nombres de archivo
  incompatibles con Windows. Para proteger directorios, Windows usa junctions
  cuando representan la misma frontera.
- Los symlinks de archivo, los hardlinks, GNU Make y Docker Compose exigen
  soporte del entorno. La limitación que impidió la prueba aparece en el log.

La infraestructura registra cada exclusión por archivo, prueba y motivo. En el
comando instalado, esto da como resultado `partial`; la release solo acepta las
exclusiones de plataforma previstas para el perfil completo. El CI ejecuta las
pruebas obligatorias en la propia plataforma y falla si se omiten.

## Generar un paquete

El [CI][ci] se ejecuta en pushes y PRs; también se puede iniciar en
**Run workflow**.
El perfil completo produce `agentdevkit-<versión>.tgz`, `SHA256SUMS`, notas y
manifiesto. El artifact incluye commit, ejecución y checksum para identificar
exactamente lo que se probó. El nombre incluye el SHA y el intento del run.
Las descargas de Actions exigen login y tienen una retención de 14 días.
La instalación usa el paquete con nombre del [npm público](packages.md);
las releases conservan los artefactos y los checksums para auditoría.

Para investigar en local:

```console
npm run build
```

El resultado queda en `.agent-tests/release/<versión>/`. Ese comando no publica
nada. Nunca versiones el tarball ni sus informes.
`pack:release` sigue disponible con el mismo comportamiento.

El perfil `verify` prueba el tarball que construyó. Para usar el mismo
candidato en verificaciones dirigidas, pasa la ruta absoluta del archivo `.tgz`
como `AGENTDEVKIT_TARBALL` a `npm run test:distribution`. La prueba registra la
verificación en `.agent-tests/release-artifact-verification.json`. Sin la
variable, la prueba de distribución genera su propio paquete temporal.

En las suites de compatibilidad, pasa `--tarball <archivo>` a
`npm run test:oss --` o a `npm run test:docs --`. Para probar la actualización,
pasa `--from-version <versión publicada> --to-tarball <archivo>` a
`npm run test:upgrade --`. Registra el SHA-256 del candidato con las pruebas.

## Publicar una versión

1. Actualiza la versión y el lockfile, el changelog, los ejemplos y el alcance
   de la entrega.
2. Completa las pruebas, la documentación y la revisión independiente. Usa el
   tarball del checkout candidato en las pruebas de instalación, compatibilidad
   y matriz.
   Para la prueba de actualización, empieza en la última versión publicada y
   termina en el mismo tarball candidato.
3. Integra el cambio en `main` y sigue el CI. Cuando cambie la versión, sigue
   también el workflow de publicación.

El perfil completo exige las pruebas estrictas de recuperación concurrente. Si
alguna falla, el paquete sigue sin aprobación para publicarse. Consulta el
[roadmap](../product/roadmap.md) y las [pruebas](https://github.com/pathbit/AgentDevKit/blob/main/tests/README.es.md).

Después de que pase toda la matriz de CI, la automatización crea el tag
`v<versión>` en el commit verificado e inicia el workflow de release. Un push
sin cambio de la versión publicada no genera otra release. Un tag existente no
se mueve: si la versión cambió y el tag apunta a otro commit, la automatización
falla para que se revise. Tampoco se publican automáticamente las versiones
inferiores a las ya registradas.
Si un push cancela el CI anterior y la versión aún no tiene tag, el siguiente
CI aprobado de la rama principal podrá publicar la versión en su propio commit.

El [workflow de release][release] localiza el CI aprobado de un push en la rama
principal, comprueba el commit y descarga su artifact por ID. Verifica la
procedencia, la versión y el checksum antes de publicar. No repite la suite ni
vuelve a empaquetar.
También envía el mismo paquete al
[npm público y a GitHub Packages](packages.md), comprueba la integridad en los
dos destinos y prueba versión, instalación, diagnóstico y sincronización. El
consumo desde npm es anónimo; desde GitHub, autenticado.

El tag `v<versión>`, la release de GitHub y los paquetes de los dos registries
identifican la misma entrega. La ejecución manual también exige el tag;
no crees otro tag para una versión ni muevas un tag ya publicado. Las
publicaciones hechas fuera de este flujo no crean tags automáticamente.

Para consultar los archivos de una versión en el mismo checkout:

```console
git fetch --tags
git show v0.0.19:package.json
git diff v0.0.19..main -- src/
```

En un proyecto de destino, fija la versión deseada del paquete y revisa el plan
antes de aplicarla:

```console
npx @pathbit/agentdevkit@0.0.19 update --dry-run --json
```

El comando usa esa versión del kit; no revierte automáticamente el historial de
Git ni los archivos propios del proyecto. Comprueba los conflictos y haz un
respaldo antes de aplicar una versión anterior.

En los pushes a `main` que generan un paquete, **Linux / Node 24 / complete**
espera la verificación de idioma, las pruebas de la versión mínima de Node y
toda la matriz. Si hay un fallo, usa **Re-run failed jobs** en el CI original
del push. Al repetir un solo job obligatorio, GitHub también repite el job de
Linux una vez que pasan todas las verificaciones. Este job genera y prueba
un paquete nuevo para ese intento.

Si el artefacto ha caducado, repite **Linux / Node 24 / complete** en el push
original. En los workflows antiguos que generaban el paquete en paralelo con
la matriz, usa **Re-run all jobs**. Comprueba que el artefacto corresponda al
intento aprobado antes de repetir una release fallida.
Una ejecución manual de CI sirve para diagnosticar, pero no sustituye esa
procedencia. Una release existente no se sobrescribe.

Si la subida falla después de crear el borrador, este sigue siendo privado.
Comprueba el borrador antes de volver a intentarlo: el publicador no sustituye
una release existente, ni siquiera en borrador. Elimina solo el borrador
incompleto de ese intento después de comprobar su origen; nunca borres una
release publicada para repetir el flujo.

Para usar la automatización actual en un tag existente, ejecuta
`gh workflow run release.yml --ref main -f tag=vX.Y.Z` con el tag real.
Una reejecución usa el workflow original. Consulta la [guía](packages.md).
Si falla la creación del tag o el disparo del workflow, consulta la ejecución
**Automatic release tag**. Un tag en el commit correcto puede retomarse sin
moverlo; si apunta a otro commit, investiga antes de cualquier publicación.

Si la release ya existe y solo falta el paquete en un registry, usa el modo
`package_only` descrito en [paquete npm](packages.md#publicar-desde-actions).
No intenta volver a crear la release existente.

Las ejecuciones terminadas con error pueden eliminarse si se solicita, sin
borrar ejecuciones aprobadas, tags ni releases. Comprueba la lista y conserva
los identificadores de las ejecuciones y releases que se mantienen antes de la
limpieza.

## Comprobar la entrega pública

Comprueba la versión en la [página del paquete][package] e instala por nombre
en un proyecto desechable, siguiendo [paquete npm](packages.md). Prueba la
selección, `doctor` y `sync --check`. Compara la integridad del registry con el
artefacto aprobado; una aprobación del CI no sustituye la instalación real
desde el registry.

[Wiki](../README.md) · [Comunidad](community.md)

[ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/ci.yml
[release]: https://github.com/pathbit/AgentDevKit/actions/workflows/release.yml
[package]: https://www.npmjs.com/package/@pathbit/agentdevkit
[security-ci]: https://github.com/pathbit/AgentDevKit/actions/workflows/security-tools.yml
[runners]: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

[reading-en]: ../../maintainers/maintenance.md
[reading-pt]: ../../pt-BR/maintainers/maintenance.md
[reading-es]: maintenance.md
