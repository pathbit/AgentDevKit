---
description: Isolate installer backups with a private directory on POSIX.
status: approved
---

# Private backup directory

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

The installer preserves the mode of the copied files, but a backup can lose the
protection of the original folder. This increment, authorized by the user, keeps
the mode contract of the [historical spec](../v0.0.8/SPEC.md) and creates each
backup in an exclusive folder with initial mode `0700` on POSIX, subject to
`umask`. The [PRD](../../product/prd.md), the [UX](../../product/ux-ui.md), the
[design](../../product/design.md), and the [roadmap](../../product/roadmap.md)
remain valid. The release has not been chosen yet.

Create the exclusive folder before the first copy and before changing project
content; also create each missing ancestor with mode `0700`, subject to `umask`.
A failure prevents these changes. Do not change modes or content of existing
folders, Git files, or `.gitignore`. Preserve the modes of the copied files,
create private subfolders and files exclusively, and return the relative path;
the identifier is opaque and may vary. Without previous files, do not create a
backup folder. After a failure, empty or partial leftovers are preserved.

Isolation depends on the effective permissions, including ACLs, owners, and the
security of the ancestors; POSIX mode does not demonstrate secrecy against the
owner, privileged users, or whoever can already access the folder. The proof does
not guarantee protection on Windows or against concurrent directory swaps. Direct
sync and concurrent recovery remain outside this increment. Backups may still be
exposed to Git according to the project's rules. On POSIX, if the file system
reports broad permissions for the created root, refuse with `E_BACKUP`; some
volumes without proper support for POSIX modes may prevent the operation.

## Acceptance criteria

- **AC-001:** With masks `000`, `022`, and `077`, a backup of a `0640` file
  protected by the original folder has a new `0700` or more restrictive root; the
  mode and bytes of the copy remain equal to the originals. Test on POSIX with a
  synthetic project and record logs in `.agent-tests/private-backup/`.
- **AC-002:** Preexisting human folders and files are preserved; without previous
  files there is no new backup folder. Creation or copy failures prevent planned
  changes. Test modes, bytes, and staged Git index.
- **AC-003:** Installation, mode, and preservation regressions pass on macOS and
  Linux; validate Windows in a real run or record it as unchecked. Tests do not
  prove ACLs or safety on network systems.

Conservative recovery, strict tests, independent review, and cross-platform
validation are still necessary before any publication.

[reading-en]: SPEC.md
[reading-pt]: ../../pt-BR/specs/private-backup/SPEC.md
[reading-es]: ../../es/specs/private-backup/SPEC.md
