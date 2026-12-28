---
description: Segurança com scanners locais, triagem e provas de controles.
language: pt-BR
---

# Segurança local

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

O kit instala skills, regras, comandos e perfis para revisar segurança.
Os scanners exigem preparo explícito; nenhuma auditoria ou aplicação começa
em segundo plano apenas porque os arquivos de instrução foram instalados.

O [guia operacional][guide] acompanha o hub no projeto-alvo. Ele explica
preparo das ferramentas, bases offline, relatório e triagem, além dos testes
manuais de autorização, isolamento de dados, entradas e abuso.

- [Preparar segurança][prepare]: instalar e verificar os scanners locais.
- [Auditar segurança][audit]: analisar o alvo autorizado e interpretar sinais.
- [Revisar autorização][authorization]: testar identidade e acesso por recurso.
- [Modelar ameaças][threats]: antecipar riscos das fronteiras de confiança.
- [Curadoria](security-references.md): fontes, licenças e ferramentas avaliadas.

Use o [mapa do ecossistema](resources.md) para entender como perfis, skills,
comandos, regras e scripts se conectam. Resultados ficam em `.agent-tests/`;
scanners sozinhos não aprovam a segurança de um produto.

[Wiki](../README.md) · [Ferramentas e testes](tools-and-testing.md)

[guide]: ../../../.pbai4devs/skills/security/REFERENCE.md
[prepare]: ../../../.pbai4devs/commands/prepare-security/COMMAND.md
[audit]: ../../../.pbai4devs/commands/audit-security/COMMAND.md
[authorization]: ../../../.pbai4devs/skills/security/review-authorization/SKILL.md
[threats]: ../../../.pbai4devs/skills/security/model-threats/SKILL.md

[reading-en]: ../../guides/security.md
[reading-pt]: security.md
[reading-es]: ../../es/guides/security.md
