---
description: Grouped requests and priorities for the evolution of AgentDevKit.
status: in progress
---

# Task and improvement groups

[English][reading-en] · [Português (Brasil)][reading-pt] · [Español][reading-es]

This list consolidates the requests from the conversation by expected result. The
progress of each request is in [TASKS.md](TASKS.md), and the recorded proofs are
in the Git history of that file; the [roadmap](../../product/roadmap.md) follows
the product's evolution. A task is only done after the corresponding validation.

## 1. Project protection and sync — priority

- [ ] Preserve human files and configurations, staged and unstaged changes,
  index, ignores, and Git configuration in installations, updates, and sync.
- [ ] Resolve collisions and migrations of old resources without presuming
  ownership, deleting only content whose removal is provably safe.
- [ ] Investigate the update of a generated reference with `core.autocrlf=true`:
  the current test finds a divergence in the content record and blocks sync.
  Preserve the protection against human edits and the index when fixing and
  validating.
- [ ] Fix concurrent recovery and preserve ACLs and extended attributes; repeat
  the strict tests on the applicable systems.
- [ ] Document the effects, conflicts, and limits of `init`, `update`, `sync`,
  and other commands, including projects that already have agents and skills.
- [ ] Validate the published version and the candidate on the router, without
  changing its `.gitignore`, its index, or configurations; only update after
  enough proof.

## 2. Development flow and specialists

- [ ] Guide preparation, product, UX/design, architecture, roadmap, specs, and
  implementation in the agreed order, gathering questions before proposing the
  plan.
- [ ] Prove prerequisites, approvals, and acceptance criteria; investigate
  effective protection against early writing, beyond textual instructions.
- [ ] Evolve guidance for architecture, backend, frontend, QA, security, review,
  performance, and adversarial validation, with subagents when possible.
- [ ] Apply the relevant practices from the performance material and assess ECC
  and Superpowers, respecting licenses and without copying unnecessary content.

## 3. Clients, resources, and tools

- [ ] Keep `.pbai4devs` as the shared source and sync only the selected clients,
  preserving their native files and own resources.
- [ ] Validate skills and agents individually, including native integrations;
  track coverage in the [inventory](RESOURCE-VALIDATION.md).
- [ ] Investigate the OpenCode loop and document the manual removal when the
  source is identified; do not create schedules without a request.
- [ ] Check Node bootstrap and installation, update, and validation of the tools
  on Windows, macOS, and Linux with a simple entry point.
- [ ] Version test code and fixtures; keep results, captures, `.playwright*`, and
  temporary projects out of Git.

## 4. Package, CI, and publishing

- [ ] Validate metadata, license, content, and installation through npm, Yarn,
  pnpm, and Bun; document prerequisites and the public npm and GitHub Packages
  options.
- [ ] Run the full gates and the cross-platform tests; fix failures before
  publishing. Releases and packages must correspond to the same tag.
- [ ] Distinguish passed, skipped, and not run tests in the reports; do not treat
  a partial run as complete proof.
- [ ] Check publishing and real installations from the registries after the
  release.

## 5. Documentation, examples, and delivery

- [ ] Organize README, guides, wiki, roadmap, and issues with simple and in-depth
  text; validate frontmatter, lint, and link destinations and relevance.
- [ ] Keep synthetic examples of new and existing projects; assess visual
  material without capturing private information or windows.
- [ ] Review human authorship and sensitive data in code, documentation, and
  metadata; keep explicit authorship rules in the Git skills.
- [ ] Review the final set, run the necessary proofs, and then make the
  authorized commit and push, following CI and publishing.

The items above are groupings of work, not a claim that all previous requests
remain open or that they have already been implemented. See the evidence to
distinguish partial results from pending items.

[reading-en]: GROUPS.md
[reading-pt]: ../../pt-BR/tasks/platform-evolution/GROUPS.md
[reading-es]: ../../es/tasks/platform-evolution/GROUPS.md
