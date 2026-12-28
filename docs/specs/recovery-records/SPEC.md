---
description: Conservative validation of immutable recovery records.
status: approved
---

# Recovery records

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

First component of [conservative recovery](../conservative-recovery/SPEC.md).
This increment is a pure function: it does not read or write files, does not
change installation or sync, and does not protect projects yet. The user's
general authorization covers the increment; the historical rollback contract
remains unchanged.
The [PRD](../../product/prd.md), the [UX](../../product/ux-ui.md), the
[design](../../product/design.md), and the [roadmap](../../product/roadmap.md)
remain valid.

## Contract

Receive records as pairs of name and bytes, already obtained by a caller. Accept
only canonical names `<12-digit generation>.<type>.json`, starting at generation
1, and the types `claim`, `begin`, `done`, and `resolved`. Each record is
canonical UTF-8 JSON, without spaces and ended by a line break. The keys appear
in the order `version`, `generation`, `id`, `kind`, followed by the keys below;
extra fields are not accepted. The version is `1` and the ID is a lowercase UUID
v4.

| Type | Additional keys, in order |
| --- | --- |
| `claim` | `previous`: `null` or hash of the previous terminal. |
| `begin` | `claim` and `manifest`: lowercase hexadecimal hashes. |
| `done` | `begin`: SHA-256 of the bytes of `begin`. |
| `resolved` | `claim`: hash; `begin`: hash or `null`. |

`claim.previous` is `null` in the first generation. `begin` points to the hashes
of the `claim` and of the manifest; `done` to the hash of the bytes of `begin`;
`resolved` to the hashes of `claim` and `begin`, or `null` when the latter does
not exist. Each generation must have its own ID and `claim`; `done` requires
`begin`; `done` and `resolved` are mutually exclusive. Earlier generations must
be done or resolved.
Without a terminal, the last generation is pending. Without records, it is ready.
Any error, unknown name, duplicate, truncation, non-canonical JSON, inconsistent
hash, incomplete sequence, or exceeded limit returns `invalid`.
Do not print record data. Limit size per record and total entries (4,000), 4,096
bytes per record, and 1 MiB in total; accept only explicit bytes and names,
without shared memory. `ready` returns `generation` and `head` (hash of the
terminal or `null` for an empty list); when there are records, it also returns
`terminal` and `resolvedCount`. `pending` returns `generation`, `id`, and
`phase`; `invalid` returns `reason` with a fixed code.
The output does not reproduce bytes or arbitrary fields of the received content.

The input must be a common array of the same JavaScript context, without its own
iterator or gaps. Each entry must have own data properties `name` and `bytes`,
without getters or proxies; the bytes must be `Uint8Array` or `Buffer`,
including subclasses, with a non-shared `ArrayBuffer`. Rejected entries do not
run getters or iterators provided by the caller.

`ready` means only that the received list is coherent and contains no pending
operation. An empty list or one with an omitted tail does not prove that the
journal on disk is empty or complete; the chaining does not prevent tampering.
A future caller must prove its reading and treat any state other than `ready` as
a block. The format does not distinguish the human reason for a resolution and
does not authorize ignoring the plan or the current content of the project.

SHA-256 detects divergence; it does not prevent tampering by whoever writes the
journal. This function does not validate files, links, permissions, backup, or
durability. The future protocol needs safe reading, exclusive publication,
failure handling, and integration before any guarantee. The
[Node documentation](https://nodejs.org/api/fs.html#file-system-flags)
states that exclusivity may not work on network file systems.
Before integration, define the link to the project and safe retention: a
legitimate journal may reach the limits and, today, would then be refused. There
is no compaction or automatic cleanup in this component.

## Acceptance criteria

- **AC-001:** Tests of empty, pending, done, resolved, and multiple generations
  validate the states and do not change the provided bytes.
- **AC-002:** Tests reject duplicates, holes, invalid transitions, unknown
  versions and names, truncated data, and diverging hashes.
- **AC-003:** Limits, invalid UTF-8, JSON with duplicate or extra fields, and
  non-canonical formats fail conservatively without printing content.
- **AC-004:** The same tests pass on macOS and Linux; Windows is recorded as
  unchecked until a real run. No integration is claimed.
- **AC-005:** In three rounds, 16 processes compete for an exclusive creation;
  only one wins in each round on the tested system. This does not prove
  exclusivity on network file systems or guarantee the future integration.

Run `node --test tests/recovery-records.test.mjs tests/recovery-exclusive.test.mjs`
with Node 24+. Save logs
in `.agent-tests/recovery-records/`. Tests, spec, and code are versionable;
results and fixtures stay out of Git. The release depends on integration, review,
and complete proofs, including the strict rollback tests.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/recovery-records/SPEC.md
[reading-es]: ../../es/specs/recovery-records/SPEC.md
