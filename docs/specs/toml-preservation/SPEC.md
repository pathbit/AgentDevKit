---
description: Preservation of human TOML prompts in Gemini commands.
status: draft
---

# TOML prompt preservation

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

> Historical draft. Since `0.0.36`, the kit no longer creates or renews pointers
> in `.gemini/`. The proofs below record the behavior of earlier versions and
> prototypes. In the [migration][migration], the kit preserves its own content
> and may remove only the kit's proven contribution.

Editing a Gemini command must add, update, or remove the AgentDevKit block
without reserializing human content of the `prompt`. This document proposes a
contract; it does not yet approve an implementation or prove compatibility.

## Contract

- Preserve the human bytes outside the excerpts whose ownership and change are
  proven, including comments, keys, BOM, spaces, and LF/CRLF endings.
  Also preserve the semantic value of the human content inside `prompt`.
- Accept the four TOML forms: single-line basic, single-line literal, multiline
  basic, and multiline literal. Modify only raw spans whose relation to the
  decoded value is demonstrable; validate the produced TOML again.
  Preserve existing escapes and continuations, without normalizing them.
- A single-line literal string cannot represent a multiline block with the same
  delimiters. Allow its promotion to a multiline literal only when the bytes of
  the human content are preserved and there is checkable provenance for the
  reversal. Otherwise, preserve the file and report the impediment.
  Also refuse any managed text that cannot be represented with the chosen syntax
  without rewriting human content.
- Identify as owned by the kit only the recognized block and the proven auxiliary
  changes, such as inserted separators and delimiters.
  The provenance must be versioned, limited, bound to the block, and contain no
  copy of the human text. The candidate uses a TOML comment outside the `prompt`;
  a hash demonstrates consistency, not authentication. Compatibility with old
  versions and with the real client still requires proofs.
  See the [Gemini command format][gemini-command].
- When `prompt` did not exist, remove the whole assignment only if it is proven
  that the kit created it and it is still exclusively managed. Otherwise,
  preserve the assignment and report the ambiguity.
- Preserve human edits made before or after installation. If an edit touches the
  block, delimiters, separators, or boundaries so that ownership cannot be
  proven, stop the change of that file and report the conflict; do not choose a
  destructive interpretation.
- Keep the installed sync runnable with Node, without depending on the consumer
  project's `node_modules` or the temporary package cache. Any production parser
  must go with the kit with checked version and license; the independent test
  parser does not prove this distribution.
- The current CLI extracts the `prompt` of generated pointers assuming a
  one-line JSON string. Preserve this generation form or replace the extraction
  with proven semantic reading before changing the generated format.
- CLI and sync must produce the same block for the same command, without
  alternating its reference or arguments. Before the local adjustment, the CLI
  included `{{args}}` in the combined block and sync removed it; with `{{args}}`
  in the human prompt, the CLI added another occurrence. In a proof without a
  model, the Gemini loader replaced both and duplicated the argument in the text
  prepared for the model. Preserve human placeholders and avoid duplication
  before defining the fix. Also consider placeholders in files included through
  `@{...}`: counting only the TOML text does not prove the result after
  expansion.
  In a proof with the Gemini 0.67.0 loader, a reference containing `{{args}}`
  duplicated the argument when the TOML also contained the marker. When only the
  included file had the marker, it stayed literal and the invocation was appended
  at the end. The proof used permissive file filtering and did not run a model or
  a full session.
- Keep the bytes of the Git index and the staged and unstaged human changes
  intact. For staged TOML, allow a change only if the human spans are provably
  preserved; otherwise, refuse without discarding content.
- For legacy installations without provenance, preserve the current
  representation. Do not invent the syntax from before reserialization; keep
  separators of unknown origin or refuse when the block cannot be isolated.
- Consider old versions of the CLI and of sync: they may ignore provenance,
  remove it, or reserialize the prompt. Define and test a coexistence and
  downgrade policy before delivery; do not promise that a new lock stops an old
  binary that does not recognize it. An isolated proof confirmed that the public
  `0.0.21` helper eliminates the prototype metadata and normalizes the
  representation; the experimental implementation then refuses to remove it
  without new evidence. This proof does not run the full flow of the CLI or sync.

As minimum coverage, add, update, and remove must work for simple prompts in each
of the four string forms, besides a missing `prompt`, with LF, CRLF, and BOM.
Refusing ambiguous or non-representable cases does not replace this coverage; the
preserved file is the state immediately before the refused operation. The
[integration map](INTEGRATION.md) details the state points and the pending
proofs.

## Acceptance criteria

1. **AC-001:** In the four supported forms, adding and removing a block without
   an intermediate human edit restores the original file byte for byte, including
   delimiters, BOM, CRLF/LF, spaces, and comments. Where that is not possible,
   the operation is refused and the original file stays intact.
2. **AC-002:** Add and update keep the human value of the prompt; a second update
   is idempotent. Removal takes out only bytes with proven ownership and
   preserves unambiguous human edits. Ambiguous edits are refused.
3. **AC-003:** Fixtures cover missing and present `prompt`, empty text, Unicode
   escapes, backslashes, multiline continuations, quotes in the content, and
   closings with three to five quotes; they also cover duplicated, invalid, or
   modified markers and invalid UTF-8. Each case has an explicit result and
   limit.
4. **AC-004:** CLI and direct sync apply the same contract. Tests with a staged
   index and unstaged changes check human bytes and index before and after,
   including on removal and agent switch. Also test `init` → `sync` → `update`
   and the reverse order, with and without human `{{args}}` and legacy blocks.
   A TOML conflict identified during planning blocks the whole application before
   any public write, including state and derivatives. Later failures follow the
   current recovery limits.
5. **AC-005:** Legacy without provenance preserves the current representation or
   is refused; downgrade and coexistence are tested without attributing
   guarantees to versions that ignore the new policy. Paths and state are not
   migrated silently.
6. **AC-006:** The validity and semantic value of the produced TOML are also
   checked with an independent TOML parser available in the test environment; if
   unavailable, this check stays unchecked. Test code is versioned; results and
   fixtures are kept in an ignored or temporary area. Test the real package and
   the installed sync in a project without `node_modules` or `package.json`.

## Proposed phases

1. Define raw spans and provenance, representation for the four forms, state
   transition, and a conservative policy for legacy and mixed versions.
2. Implement editing and removal with safe refusal, integrating CLI and sync and
   preserving the staged contract. Keep legacy formats readable.
3. Run the test matrix on the available platforms, the independent validation,
   and a diff review; record separately failures and unchecked cases before any
   publication.

The versioned proof `node tests/toml-preservation-proof.mjs` recorded 40
differences in the previous implementation. After the local integration, the same
40 cases passed on macOS with the bytes restored; this synthetic proof does not
use an independent parser or a real client. A separate earlier experimental
package, with a self-contained parser and BSD-3-Clause license, passed init,
update, and sync in a project without `node_modules`, on macOS and Linux; in
another fixture, sync preserved the staged TOML and returned a conflict on both
systems. An isolated adjustment that aligns the sync block with the CLI one
eliminated this conflict in a macOS fixture without modifying the index. It does
not solve the `{{args}}` duplication or prove real updates of staged files. It is
not a release and does not prove the other cases.
These observations do not close the acceptance criteria.

In four synthetic projects, the published `0.0.21` CLI added and removed the
block when changing the client selection, but left three extra line breaks in the
value of each prompt. The Gemini loader accepted the steps and an independent
parser confirmed the difference; there was no inference. The index, the
`.gitignore`, the README, and the human notes were preserved, while the TOML
changed and `info/exclude` received an addition. The proof does not cover all
TOML types.
The same cycle was repeated on Linux ARM64, with no network, with four fixtures
and an independent parser: the three extra breaks and the addition to
`info/exclude` happened again. This repetition did not run the Gemini loader or a
model.

## Limits

Comparison and editing do not make a sequence of operations atomic or prevent a
concurrent swap of a file or ancestor. Previous syntax already rewritten by old
versions cannot be rebuilt without evidence. The safety of rollback, permissions,
ACLs, and recovery after interruption belongs to the conservative recovery spec
and is not proven by this TOML contract.

[gemini-command]: https://geminicli.com/docs/cli/custom-commands/
[migration]: ../../guides/installation.md#update-and-choose-agents

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/toml-preservation/SPEC.md
[reading-es]: ../../es/specs/toml-preservation/SPEC.md
