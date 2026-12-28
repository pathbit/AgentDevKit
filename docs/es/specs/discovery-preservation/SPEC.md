---
description: Descubrimiento de skills y preservación en proyectos existentes.
---

# Descubrimiento y preservación

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Las integraciones deben poner los recursos a disposición sin duplicar las
skills generadas para Codex y sin sustituir las configuraciones ni los cambios
propios del proyecto.

## Criterios de aceptación

- AC-001: Codex descubre cada skill en la ruta principal; las rutas
  alternativas se usan recurso por recurso cuando hace falta y se informa de
  los conflictos.
- AC-002: `init`, `update` y `sync` preservan el contenido humano, el índice
  Git y el `.gitignore` de la raíz; la limpieza exige propiedad comprobada.
- AC-003: La sincronización independiente y la actualización concilian el
  estado, preservando los campos adicionales y señalando las incoherencias.
- AC-004: Los scripts identifican su ejecución principal por rutas reales o
  alias, sin volver a ejecutarse cuando se importan.
- AC-005: Los ejemplos de madurez funcionan también desde el paquete
  distribuido, preservando los archivos del origen y los ejemplos anteriores.
- AC-006: Las pruebas cubren combinaciones de clientes y proyectos existentes;
  los resultados, clones y proyectos generados quedan ignorados o fuera del
  repositorio.

El descubrimiento y la validación estructural no demuestran la ejecución
completa de todas las skills y perfiles en cada cliente. Registra los límites
de las pruebas realizadas.

[reading-en]: ../../../specs/discovery-preservation/SPEC.md
[reading-pt]: ../../../pt-BR/specs/discovery-preservation/SPEC.md
[reading-es]: SPEC.md
