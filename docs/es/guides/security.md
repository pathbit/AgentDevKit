---
description: "Seguridad con escáneres locales, triaje y pruebas de controles."
language: es
---

# Seguridad local

[Português (Brasil)][reading-pt] · [English][reading-en] · [Español][reading-es]

El kit instala skills, reglas, comandos y perfiles para revisar la seguridad.
Los escáneres exigen una preparación explícita; ninguna auditoría ni aplicación
empieza en segundo plano solo porque se hayan instalado los archivos de
instrucciones.

La [guía operativa][guide] acompaña al hub en el proyecto de destino. Explica la
preparación de las herramientas, las bases offline, el informe y el triaje,
además de las pruebas manuales de autorización, aislamiento de datos, entradas y
abuso.

- [Preparar la seguridad][prepare]: instalar y verificar los escáneres locales.
- [Auditar la seguridad][audit]: analizar el objetivo autorizado e interpretar
  las señales.
- [Revisar la autorización][authorization]: probar la identidad y el acceso por
  recurso.
- [Modelar amenazas][threats]: anticipar los riesgos de las fronteras de
  confianza.
- [Curaduría](security-references.md): fuentes, licencias y herramientas
  evaluadas.

Usa el [mapa del ecosistema](resources.md) para entender cómo se conectan
perfiles, skills, comandos, reglas y scripts. Los resultados quedan en
`.agent-tests/`; los escáneres por sí solos no aprueban la seguridad de un
producto.

[Wiki](../README.md) · [Herramientas y pruebas](tools-and-testing.md)

[guide]: ../../../.pbai4devs/skills/seguranca/REFERENCE.md
[prepare]: ../../../.pbai4devs/commands/preparar-seguranca/COMMAND.md
[audit]: ../../../.pbai4devs/commands/auditar-seguranca/COMMAND.md
[authorization]: ../../../.pbai4devs/skills/seguranca/revisar-autorizacao/SKILL.md
[threats]: ../../../.pbai4devs/skills/seguranca/modelar-ameacas/SKILL.md

[reading-pt]: ../../guides/security.md
[reading-en]: ../../en/guides/security.md
[reading-es]: security.md
