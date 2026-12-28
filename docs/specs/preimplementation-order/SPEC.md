---
description: Guidance and check of the order before implementation.
---

# Order before implementation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The project must start from product and design decisions, go through roadmap and
spec, and finish the technical setup before the application code.

## Acceptance criteria

- AC-001: `next` guides roadmap and spec before the technical setup and does not
  presume approval or choose an ambiguous spec.
- AC-002: The pre-check reports a block if the preparation or configuration state
  is missing, invalid, or pending; it does not modify Git.
- AC-003: The skills require infrastructure proofs before implementing and record
  as pending the proofs of an application that does not exist yet.
- AC-004: Existing projects, human files, links, and index are preserved; tests
  and review cover decisions, gaps, and resumption.

The recorded status does not prove the evidence by itself. Instructions and
scripts do not stop arbitrary writing by an agent that ignores them; that
protection depends on the permissions or hooks of the client used.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/preimplementation-order/SPEC.md
[reading-es]: ../../es/specs/preimplementation-order/SPEC.md
