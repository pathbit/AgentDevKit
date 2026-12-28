---
description: Peticiones agrupadas y prioridades para la evolución de AgentDevKit.
status: in progress
---

# Grupos de tareas y mejoras

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Esta lista consolida las peticiones de la conversación por resultado esperado.
El avance de cada petición está en [TASKS.md](TASKS.md), y las pruebas
registradas, en el historial Git de ese archivo; el
[roadmap](../../product/roadmap.md) acompaña la evolución del producto. Una
tarea solo queda terminada después de la validación correspondiente.

## 1. Protección de los proyectos y sincronización — prioridad

- [ ] Preservar los archivos y configuraciones humanos, los cambios staged y
  unstaged, el índice, los ignores y la configuración de Git en instalaciones,
  actualizaciones y sync.
- [ ] Resolver colisiones y migraciones de recursos antiguos sin presuponer la
  propiedad, borrando solo el contenido cuya eliminación sea comprobadamente
  segura.
- [ ] Investigar la actualización de una referencia generada con
  `core.autocrlf=true`: la prueba actual encuentra una divergencia en el
  registro de contenido y bloquea el sync.
  Preservar la protección contra ediciones humanas y el índice al corregir y
  validar.
- [ ] Corregir la recuperación concurrente y preservar las ACL y los atributos
  extendidos; repetir las pruebas estrictas en los sistemas aplicables.
- [ ] Documentar los efectos, conflictos y límites de `init`, `update`, `sync`
  y demás comandos, incluidos los proyectos que ya tienen agentes y skills.
- [ ] Validar la versión publicada y la candidata en el router, sin modificar
  su `.gitignore`, su índice ni sus configuraciones; actualizar solo después de
  tener pruebas suficientes.

## 2. Flujo de desarrollo y especialistas

- [ ] Guiar la preparación, el producto, la UX/diseño, la arquitectura, el
  roadmap, las specs y la implementación en el orden acordado, reuniendo las
  dudas antes de proponer el plan.
- [ ] Comprobar los requisitos previos, las aprobaciones y los criterios de
  aceptación; investigar una protección efectiva contra la escritura
  anticipada, además de las instrucciones de texto.
- [ ] Evolucionar las orientaciones de arquitectura, backend, frontend, QA,
  seguridad, revisión, rendimiento y validación adversarial, con subagentes
  cuando sea posible.
- [ ] Aplicar las prácticas pertinentes del material de rendimiento y evaluar
  ECC y Superpowers, respetando las licencias y sin copiar contenido
  innecesario.

## 3. Clientes, recursos y herramientas

- [ ] Mantener `.pbai4devs` como origen compartido y sincronizar solo los
  clientes seleccionados, preservando sus archivos nativos y recursos propios.
- [ ] Validar individualmente las skills y los agentes, incluidas las
  integraciones nativas; seguir la cobertura en el
  [inventario](RESOURCE-VALIDATION.md).
- [ ] Investigar el bucle de OpenCode y documentar la eliminación manual cuando
  se identifique el origen; no crear programaciones sin que se pidan.
- [ ] Verificar el bootstrap de Node y la instalación, actualización y
  validación de las herramientas en Windows, macOS y Linux con una entrada
  simple.
- [ ] Versionar el código y las fixtures de las pruebas; dejar los resultados,
  capturas, `.playwright*` y proyectos temporales fuera de Git.

## 4. Paquete, CI y publicación

- [ ] Validar los metadatos, la licencia, el contenido y la instalación con
  npm, Yarn, pnpm y Bun; documentar los requisitos previos y las opciones npm
  público y GitHub Packages.
- [ ] Ejecutar los gates completos y las pruebas multiplataforma; corregir los
  fallos antes de publicar. Las releases y los paquetes deben corresponder al
  mismo tag.
- [ ] Distinguir en los informes las pruebas aprobadas, omitidas y no
  ejecutadas; no tratar una ejecución parcial como una prueba completa.
- [ ] Comprobar la publicación y las instalaciones reales en los registries
  después de la release.

## 5. Documentación, ejemplos y entrega

- [ ] Organizar el README, las guías, la wiki, el roadmap y las issues con un
  texto sencillo y profundo; validar el frontmatter, el lint y el destino y la
  pertinencia de los enlaces.
- [ ] Mantener ejemplos sintéticos de proyectos nuevos y existentes; evaluar el
  material visual sin capturar información ni ventanas privadas.
- [ ] Revisar la autoría humana y los datos sensibles en el código, la
  documentación y los metadatos; mantener reglas explícitas de autoría en las
  skills de Git.
- [ ] Revisar el conjunto final, ejecutar las pruebas necesarias y entonces
  hacer el commit y el push autorizados, siguiendo el CI y la publicación.

Los elementos anteriores son agrupaciones de trabajo, no una afirmación de que
todas las peticiones anteriores sigan abiertas ni de que ya se hayan
implementado. Consulta las evidencias para distinguir los resultados parciales
de los pendientes.

[reading-en]: ../../../tasks/platform-evolution/GROUPS.md
[reading-pt]: ../../../pt-BR/tasks/platform-evolution/GROUPS.md
[reading-es]: GROUPS.md
