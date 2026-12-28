---
description: Grupo de tareas para la evolución y la entrega de AgentDevKit.
status: in progress
---

# Evolución de la plataforma

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Este grupo reúne las peticiones de evolución; consulta la
[lista agrupada](GROUPS.md) para las prioridades y el seguimiento. Marca cada
elemento como terminado solo después de implementarlo y validarlo; preserva los
archivos y las configuraciones existentes.

## Validación actual

- El primer grupo de la pipeline completa en macOS pasó: 37 pruebas.
- El grupo siguiente encontró fallos estrictos ya pendientes en recuperación,
  respaldo y metadatos. La ejecución se interrumpió tras identificarlos; las
  pruebas canceladas no son resultados de fallo del producto.
- El perfil completo se reordenó para ejecutar primero la recuperación
  estricta, manteniendo obligatorias las demás suites después de ella. La suite
  estricta actual en macOS terminó con 21 aprobadas, 17 fallos y tres omitidas;
  los grupos siguientes no se ejecutaron. Las 32 pruebas de la lógica de la
  pipeline pasaron en macOS y Linux. La suite de fallos de eliminación pasó con
  31 pruebas en macOS y Linux después de que la restauración dejara de borrar el
  archivo antes de preparar la copia anterior. El cambio reduce una pérdida
  cuando falla la recreación, pero no resuelve las carreras de sustitución ni
  el resto del gate.
- El sync vuelve a verificar el contenido del respaldo después de ajustar las
  marcas de tiempo e interrumpe la operación si detecta un cambio en el
  contenido o en la hora de acceso.
  El escenario de edición en esa etapa pasó en macOS y Linux, al igual que una
  prueba que simula un cambio de hora. Linux usa lectura sin actualizar la hora
  de acceso; la verificación puede rechazar archivos o sistemas que no la
  permitan. La verificación no es atómica y no resuelve el intercambio de
  ancestros ni las ediciones posteriores; Windows y otros filesystems siguen
  sin verificar. Una prueba confirmó que, en Linux, el rechazo de la lectura
  sin actualizar el acceso interrumpe el sync y conserva el respaldo en
  revisión.
- Una revisión independiente señaló posibles rechazos legítimos en volúmenes
  que actualizan la hora de acceso o deniegan `O_NOATIME`. La relectura en
  Linux pasó a abrir el descriptor antes de aplicar permisos restrictivos a la
  copia: en una fixture con usuarios distintos, el respaldo de un archivo
  legible solo por el grupo se produjo con el modo original antes de la
  protección posterior. El sync completo de ese escenario todavía no está
  admitido: ahora se rechaza antes de escribir para evitar reemplazar un archivo
  con otro propietario o sin lectura para el propietario. Otra prueba reveló
  que la planificación puede modificar una hora de acceso antigua antes del
  respaldo; esa preservación también sigue pendiente. No hay pruebas de
  Windows.
- La CLI y el sync directo verifican el propietario POSIX en la planificación y
  antes de aplicar. En una fixture Linux con usuarios distintos, ambos
  rechazaron la operación y preservaron el contenido y el índice; una prueba
  simulada también cubrió un cambio posterior a la planificación en macOS y
  Linux. Esto no demuestra la preservación de grupos, ACL o cambios simultáneos
  ni el soporte en Windows.
- Una revisión independiente señaló que el rollback del sync elimina un archivo
  antes de recrearlo. Una prueba sintética confirmó, en macOS y Linux, que un
  fallo al recrearlo puede dejar la ruta ausente. La regresión está en el grupo
  estricto; todavía falta corregir la recuperación sin sobrescribir otro
  contenido.
  Se descartó un intento de preparar la copia y renombrarla: las pruebas
  mostraron una regresión en la preservación de archivos creados durante la
  restauración.
- La vía normal de `sync --force` tiene ahora una prueba activa: la copia
  anterior del catálogo se comprobó en macOS y Linux, preservando el índice,
  las reglas de Git y un archivo humano staged y unstaged. No cubre fallos ni
  concurrencia.
- En la instalación y en el sync, un intercambio del nombre temporal detectado
  antes de la limpieza ahora interrumpe la operación y preserva el sustituto.
  La prueba pasa en macOS y Linux. Otra prueba estricta reprodujo la pérdida
  cuando el intercambio ocurre entre la verificación y la eliminación: la
  protección sigue siendo parcial y no atómica.
- En macOS, 25 pruebas de protección confirmaron los casos cubiertos de rechazo
  ante ACL o atributos extendidos. Un experimento aislado con `cp -p` preservó
  una ACL y un atributo sintéticos, tanto desde el origen nominal como desde un
  descriptor heredado; reescribir la primera copia mantuvo los metadatos.
  El experimento no ejecutó el kit ni demostró seguridad frente a la
  concurrencia, metadatos arbitrarios, recuperación o portabilidad.
- Una prueba de referencia a un directorio tras renombrarlo funcionó en el
  Linux probado y devolvió `ENOENT` en el macOS probado. No se integró en el
  producto; no demuestra la protección de los ancestros ni la compatibilidad
  con otros entornos.
- En el router, el índice, `.gitignore`, la configuración y las exclusiones de
  Git mantuvieron los hashes anteriores; la instalación candidata todavía
  presenta conflictos y no está lista para publicarse como corrección de esos
  casos.
- La candidata pasó a tratar una barrera estructural en las reglas Claude como
  conflicto en las actualizaciones, preservando el motivo de la ruta. Las
  pruebas ejercitan `doctor`, `update` y `--force` con un enlace no
  administrado y Git staged. La instalación inicial mantiene el comportamiento
  aditivo; esto no resuelve la migración de los demás conflictos ni demuestra
  seguridad frente a la concurrencia. La suite Claude pasó en macOS (37
  pruebas) y en Linux (36, una omitida).
  El diagnóstico de la candidata en el router todavía devuelve pendientes.
- Un directorio humano con el nombre de una regla Claude causaba antes un error
  genérico en la planificación. La candidata ahora registra el directorio
  preservado y bloquea la actualización; `init` sigue añadiendo el kit sin
  eliminar su contenido. Una fixture también verificó el caso de un archivo
  humano en el lugar del ancestro.
  Las suites Claude y de coexistencia pasaron en macOS (52 pruebas); en Linux,
  la suite Claude pasó con 39 pruebas y una omitida. Una ejecución anterior se
  descartó por coincidir con la edición del código durante la prueba.

## Mapa de las peticiones

Los mensajes se consolidaron por tema, incluidas las decisiones que
sustituyeron peticiones anteriores. El [roadmap](../../product/roadmap.md)
mantiene el historial de las entregas; los elementos numerados más abajo
registran el avance de esta revisión.
Una funcionalidad documentada o publicada todavía necesita las pruebas
indicadas.
El [inventario por recurso](RESOURCE-VALIDATION.md) muestra las pruebas
individuales registradas y las que aún faltan para la versión `0.0.21`.

- **Seguridad de los proyectos:** integración aditiva, colisiones, migración,
  recuperación y concurrencia; preservar archivos, índice y configuración de
  Git.
  El `.gitignore` de la raíz pertenece al proyecto. Ver los elementos 1, 9 y 10.
- **Estructura y clientes:** mantener `.pbai4devs` como origen; seleccionar los
  clientes y generar sus referencias, sin replicar herramientas, scripts ni
  plantillas.
  Validar los clientes y los recursos nativos, incluidos Copilot y Antigravity.
  Elementos 9 y 10.
- **Flujo de trabajo:** guiar la configuración, el producto, la UX/diseño, la
  arquitectura, el roadmap, las specs y la implementación en ese orden; reunir
  las dudas antes del plan y comprobar los criterios de aceptación. No inventar
  contenido de producto. Ver la evolución continua en el roadmap.
- **Especialistas y calidad:** evolucionar la arquitectura, el backend, el
  frontend, QA, la seguridad, la revisión y el rendimiento; usar subagentes
  cuando estén disponibles y pruebas adversariales proporcionales. Ver los
  elementos 2, 6 y 9.
- **Herramientas y pruebas:** verificar la instalación automática de Node
  cuando falte y la instalación, actualización y validación de las herramientas
  con un comando por sistema; estandarizar las pruebas de navegador o de
  escritorio cuando corresponda. Versionar pruebas y recetas; ignorar los
  resultados, las variantes de mayúsculas de `.playwright*` y los clones o
  proyectos temporales. Ver la evolución continua en el roadmap.
- **Distribución y CI:** validar el paquete y los metadatos, npm público y
  GitHub Packages, instaladores útiles y releases y tags de la misma versión;
  probar el CI en Linux, macOS y Windows. Publicar en los dos registries tras
  los gates y validar las instalaciones. Ver los elementos 4 y 8.
- **Documentación y comunidad:** mantener el README, la wiki, las guías, los
  ejemplos, las issues y los enlaces claros y actualizados; documentar los
  comandos y preservar la autoría humana de los commits. Validar el Markdown
  con el frontmatter adecuado al tipo y con lint. Ver los elementos 3, 5, 7
  y 8.
- **Aplicación en el router:** validar la versión instalada y los comandos sin
  modificar archivos humanos, índice ni `.gitignore`; aplicar versiones nuevas
  solo después de demostrar la preservación. Ver los elementos 1 y 9.
- **Operación local:** investigar sesiones o bucles no deseados de OpenCode y
  documentar la eliminación manual cuando se identifiquen; no crear
  programaciones sin que se pidan. Verificación pendiente.

## Avance

El registro narrativo de las evidencias de cada elemento salió de este archivo;
consulta `git log -p -- docs/tasks/platform-evolution/TASKS.md`.

1. [-] **Preservación y migración:** terminar las pruebas y corregir la
   migración de directorios y los diagnósticos de errores, sin borrar datos ni
   modificar el índice.
2. [-] **Prácticas externas:** comparar
   [ECC](https://github.com/affaan-m/ECC) y
   [Superpowers](https://github.com/obra/superpowers) con el kit. Priorizar
   evaluaciones con evidencias, diagnóstico y revisión; respetar las licencias
   y evitar copiar contenido innecesario o activar automatizaciones sin que se
   pidan.
3. [ ] **Autoría:** verificar el código, la documentación, los metadatos y el
   historial que se van a publicar; eliminar las referencias a los agentes
   usados en el desarrollo sin eliminar las instrucciones de compatibilidad.
   Reforzar en las skills de Git que la autoría, el committer y la coautoría de
   agentes no deben constar en los commits.
4. [-] **Instalación:** verificar la publicación en npm y probar formas útiles
   de ejecución con npm, Yarn, pnpm y Bun, documentando las versiones, los
   requisitos previos y las limitaciones observadas; no afirmar compatibilidad
   sin pruebas.
5. [-] **Enlaces externos:** inventariar y probar los enlaces versionados,
   comprobar su pertinencia y corregir los destinos; distinguir un fallo
   comprobado de un bloqueo, una autenticación, un límite de acceso o una
   indisponibilidad temporal.
6. [-] **Rendimiento:** incorporar al flujo la definición previa de la carga,
   la métrica, los límites y una prueba comparable, según el artículo
   proporcionado; evitar asumir un percentil o un número de repeticiones
   universales.
7. [-] **Ejemplos:** crear ejemplos sintéticos útiles para proyectos nuevos y
   existentes, preservando los datos humanos y sin contenido privado.
8. [ ] **Entrega:** revisar los archivos y el índice, los datos sensibles, las
   pruebas, la documentación y el paquete publicado. Después, crear el commit
   con la identidad del usuario y enviar los cambios autorizados; verificar el
   resultado remoto.
9. [-] **Compatibilidad y ejecución:** validar las versiones publicadas en
   proyectos existentes y ejecutar cada skill y cada agente individualmente.
10. [-] **Sincronización:** reconocer las referencias heredadas estrictas sin
    asumir la propiedad ni sobrescribirlas, manteniendo la alerta de alcance no
    verificado.

Los resultados, las capturas y los proyectos temporales quedan fuera de Git.
Registra aquí o en el roadmap las evidencias, los pendientes y los límites
reales de cada etapa.

[reading-en]: ../../../tasks/platform-evolution/TASKS.md
[reading-pt]: ../../../pt-BR/tasks/platform-evolution/TASKS.md
[reading-es]: TASKS.md
