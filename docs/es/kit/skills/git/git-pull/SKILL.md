---
name: git-pull
description: Actualiza una rama local con los cambios del remoto.
language: es
---

# git-pull

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Sigue `.pbai4devs/rules/git/RULE.md`. Comprueba la rama, el upstream, los
cambios locales y la divergencia; trae e integra el remoto sin descartar trabajo
ni reescribir el historial. Si hace falta un commit de merge, comprueba antes las
identidades efectivas. Si hay un conflicto, conserva el estado y resuélvelo solo
dentro del alcance autorizado.

Para integrar una implementación revisada, sigue
[git-merge](../git-merge/SKILL.md) con las pruebas del commit de origen.

Comprueba el resultado de cada consulta e informa las limitaciones. Por ejemplo,
un archivo global de ignore inaccesible puede afectar al listado de archivos sin
seguimiento.

[reading-en]: ../../../../../../.pbai4devs/skills/git/git-pull/SKILL.md
[reading-pt]: ../../../../../pt-BR/kit/skills/git/git-pull/SKILL.md
[reading-es]: SKILL.md
