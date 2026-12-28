---
description: Aislar los respaldos del instalador con un directorio privado en POSIX.
status: approved
---

# Directorio de respaldo privado

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

El instalador preserva el modo de los archivos copiados, pero una copia puede
perder la protección de la carpeta original. Este incremento, autorizado por el
usuario, mantiene el contrato de modos de la
[spec histórica](../v0.0.8/SPEC.md) y crea cada respaldo en una carpeta
exclusiva con modo inicial `0700` en POSIX, sujeto al `umask`.
El [PRD](../../product/prd.md), la [UX](../../product/ux-ui.md), el
[diseño](../../product/design.md) y el [roadmap](../../product/roadmap.md)
siguen siendo válidos. La release aún no se ha elegido.

Crear la carpeta exclusiva antes de la primera copia y antes de modificar
contenido del proyecto; crear también cada ancestro que falte con modo `0700`,
sujeto al `umask`. Un fallo impide esos cambios. No modificar los modos ni el
contenido de carpetas existentes, archivos Git o `.gitignore`. Preservar los
modos de los archivos copiados, crear las subcarpetas privadas y los archivos
de forma exclusiva y devolver la ruta relativa; el identificador es opaco y
puede variar. Sin archivos anteriores, no crear una carpeta de respaldo.
Después de un fallo, los residuos vacíos o parciales se conservan.

El aislamiento depende de los permisos efectivos, incluidos las ACL, los
propietarios y la seguridad de los ancestros; el modo POSIX no demuestra
confidencialidad frente al propietario, a usuarios privilegiados ni a quien ya
puede acceder a la carpeta. La prueba no garantiza protección en Windows ni
frente al intercambio concurrente de directorios. El sync directo y la
recuperación concurrente siguen fuera de este incremento. Los respaldos todavía
pueden quedar expuestos a Git según las reglas del proyecto. En POSIX, si el
sistema de archivos informa de permisos amplios para la raíz creada, rechazar
con `E_BACKUP`; algunos volúmenes sin soporte adecuado para los modos POSIX
pueden impedir la operación.

## Criterios de aceptación

- **AC-001:** Con las máscaras `000`, `022` y `077`, un respaldo de un archivo
  `0640` protegido por la carpeta original tiene una raíz nueva `0700` o más
  restringida; el modo y los bytes de la copia siguen siendo iguales a los
  originales. Probar en POSIX con un proyecto sintético y registrar los logs en
  `.agent-tests/private-backup/`.
- **AC-002:** Las carpetas y los archivos humanos preexistentes se preservan;
  sin archivos anteriores no hay una carpeta nueva de respaldo. Los fallos de
  creación o de copia impiden los cambios planificados. Probar modos, bytes e
  índice Git preparado.
- **AC-003:** Las regresiones de instalación, modos y preservación pasan en
  macOS y Linux; validar Windows en una ejecución real o registrarlo como no
  verificado.
  Las pruebas no demuestran las ACL ni la seguridad en sistemas de red.

La recuperación conservadora, las pruebas estrictas, la revisión independiente
y la validación multiplataforma siguen siendo necesarias antes de cualquier
publicación.

[reading-en]: ../../../specs/private-backup/SPEC.md
[reading-pt]: ../../../pt-BR/specs/private-backup/SPEC.md
[reading-es]: SPEC.md
