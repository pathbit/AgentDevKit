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

En Linux, el CI comprueba el soporte de las dos LTS más recientes en el
calendario oficial de Node.js. Solo `smoke` usa la más reciente (`lts/*`).
Las demás comprobaciones y la publicación usan la anterior (`lts/-1`).
Puedes probar el lanzador en local con Node 18.

| Sistema | Perfil y cobertura |
| --- | --- |
| Linux | `full` comprueba una vez el producto, la infraestructura, la documentación, los permisos y el paquete, si se genera. |
| Linux | `smoke` comprueba la compatibilidad de la CLI. |
| Windows | `native-windows` prueba la instalación sin conexión, CRLF, permisos y flujos de NTFS, copias de seguridad y alias 8.3. |
| macOS | `native-macos` prueba la instalación sin conexión, alias, ACL, atributos extendidos, recuperación y reglas de Claude. |

Si un push a `main` cambia la distribución, `package` ejecuta `full` tras las
pruebas de idioma, compatibilidad y perfiles nativos y guarda el artefacto
verificado. En los demás casos, `full` puede ejecutarse en paralelo. Ambos
perfiles nativos ejecutan `infrastructure.mjs --native`. En `macos-15-intel`,
`native-macos` también ejecuta `native-macos-metadata`. Consulta los
[runners disponibles][runners] antes de cambiar de arquitectura y registra
la arquitectura utilizada en local.

[Security tools smoke][security-ci] prueba tres escáneres con versiones fijas
en los tres sistemas, sin red, con casos inseguros y corregidos. La prueba
evalúa los propios escáneres y guarda solo los informes normalizados.

Usa `npm run verify` para la suite completa, `npm run ci:smoke` para la CLI o
`npm run ci:portable` para todos los grupos portables locales. Asigna cada
suite nueva a un grupo o explica por qué requiere `full`. Para cambios en la
generación, `npm run test:examples` usa una carpeta temporal fuera de Git.
Consulta la [guía de contribución](../CONTRIBUTING.md).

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
Cuando hay que generar el paquete, el perfil completo produce
`agentdevkit-<versión>.tgz`, `SHA256SUMS`, notas y manifiesto. El artefacto
registra el commit, la ejecución y el checksum para identificar lo que se probó.
El nombre incluye el SHA y el número del intento.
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

Tras aprobar las comprobaciones obligatorias del CI, la automatización crea el
tag `v<versión>` en el commit verificado e inicia la publicación. Un push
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

Si hay un fallo, usa **Re-run failed jobs** en el push original a `main`.
Repetir cualquier tarea obligatoria también repite **Linux / complete** tras
aprobar las comprobaciones. Esta tarea genera y prueba un paquete nuevo para
ese intento.

Si el artefacto ha caducado, repite **Linux / complete** en el push original.
Si el workflow antiguo generaba el paquete en paralelo, usa **Re-run all jobs**.
Antes de repetir la release, confirma que el artefacto procede del intento
aprobado. El CI manual solo sirve para diagnosticar. Las releases existentes
quedan intactas.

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
