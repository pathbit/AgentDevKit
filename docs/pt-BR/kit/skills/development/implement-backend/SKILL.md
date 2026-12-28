---
name: implement-backend
description: Altera APIs, serviços ou persistência com provas dos contratos e da autorização.
language: pt-BR
---

# Implementar backend

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

Em tarefa coberta por uma spec, siga os pré-requisitos, o plano e o gate de
configuração de [implement-spec](../../specs/implement-spec/SKILL.md), mesmo
para correções pontuais. Em correção avulsa autorizada, siga o escopo, as decisões
e a stack existentes. Acione `prepare-dev` se precisar preparar o ambiente.

Esclareça lacunas sobre entradas, saídas, dados, compatibilidade e falhas.
Valide entradas, autorização por recurso e isolamento de dados. Avalie
concorrência, repetição, limites, timeout, migração e recuperação conforme o
risco. Confirme os limites dos quais a segurança depende antes de implementar.
Preserve os contratos legítimos e proteja segredos nos logs.

Prove casos normais e negativos com testes e, quando aplicável, chamadas reais
à API com dados isolados. Declare integrações cobertas apenas por mocks ou
ainda pendentes. Use [verify-work](../../project/verify-work/SKILL.md)
para registrar evidências por critério.

[reading-en]: ../../../../../../.pbai4devs/skills/development/implement-backend/SKILL.md
[reading-pt]: SKILL.md
[reading-es]: ../../../../../es/kit/skills/development/implement-backend/SKILL.md
