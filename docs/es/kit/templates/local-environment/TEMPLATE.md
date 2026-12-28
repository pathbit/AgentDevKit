---
description: Preguntas sobre el entorno y archivos base una vez decidido el stack.
language: es
status: template
---

# Entorno local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Complétalo con las respuestas y los archivos existentes. Esta plantilla no
aprueba ninguna tecnología ni inicia el producto; copia los archivos base solo
durante la configuración técnica autorizada y sustituye todos los parámetros
antes de ejecutar.

## Preguntas iniciales

| Tema | Qué aclarar |
| --- | --- |
| Objetivo | ¿Proyecto nuevo, desarrollar uno existente o corregir qué error? |
| Máquina | ¿SO/arquitectura, Docker/Compose, recursos disponibles y restricciones? |
| Aplicación | ¿Lenguaje/runtime, versiones, gestor de paquetes, lockfiles y Dockerfile? |
| Servicios | ¿Base de datos y versión, caché, colas, integraciones y servicios externos? |
| Acceso | ¿Puerto deseado, aplicaciones/hosts y necesidad de Traefik? |
| Datos | ¿Credenciales, volúmenes existentes, migraciones y datos que conservar? |
| Verificación | ¿Comandos de build, test y lint, estado de salud y flujo real que probar? |

Si no se conoce el puerto, elige uno libre después de comprobar que no haya
conflictos y registra la decisión. Los secretos quedan fuera de Git; los
ejemplos contienen solo nombres y valores inventados. Las imágenes y versiones
siguen las decisiones del stack.

## Archivos base

- [Compose](../../../../../.pbai4devs/templates/local-environment/compose.local.yml.template): cópialo en
  `infra/compose/compose.local.yml`;
  define la imagen o el build, el puerto, el healthcheck y los servicios
  necesarios.
- [Makefile](../../../../../.pbai4devs/templates/local-environment/Makefile.template): cópialo en `Makefile`; configura los comandos
  de build, test, lint y salud del stack, conservando los targets existentes.
- [Dockerignore](../../../../../.pbai4devs/templates/local-environment/dockerignore.template): cópialo en `.dockerignore` y adáptalo
  al contexto de build; conserva el código, las fixtures y los manifiestos que
  necesites.

La [regla de entorno](../../rules/local-environment/RULE.md) define la
estructura obligatoria y el uso seguro de Docker/Traefik. Ninguna de estas
plantillas sustituye a un Dockerfile real ni verifica el producto sin un build y
una ejecución.

El Makefile usa [`up --wait`][up]
para esperar a que los servicios estén sanos. Compose usa
[variables obligatorias][variables]
para impedir ejecuciones en las que falten parámetros esenciales.

[up]: https://docs.docker.com/reference/cli/docker/compose/up/
[variables]: https://docs.docker.com/reference/compose-file/interpolation/

[reading-en]: ../../../../../.pbai4devs/templates/local-environment/TEMPLATE.md
[reading-pt]: ../../../../pt-BR/kit/templates/local-environment/TEMPLATE.md
[reading-es]: TEMPLATE.md
