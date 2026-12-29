---
name: create-agent
description: Creates or updates shared agent profiles and pointers.
---

# Create agent

Edit `.pbai4devs/agents/<name>/AGENT.md` as the single source. Preserve
existing instructions and permissions. Define the input and who receives
the result. See the [reviewer](../../../agents/reviewer/AGENT.md) for a
profile that needs the supplied diff and no shell access.

1. In the YAML header, set `name` and use `description` to say when to
   delegate. For Claude, list the minimum `tools`, block unnecessary tools
   in `disallowedTools` and choose `model` and `color`. Preload skills only
   when needed. The implementer uses `skills: [implement-spec]`.
2. After the H1, leave a blank line and write a self-contained paragraph
   of up to 500 characters in plain text. State the role, limits and
   expected output. Put procedures and skill links in later paragraphs.
   Claude gets the opening paragraph and a link back to this source.
3. Preserve a user's `claude.yaml` next to the source. It replaces the
   entire Claude header, so verify its permissions separately. The 11
   bundled profiles need no such file. Keep other clients' YAML files,
   including Antigravity's. Generic headers use only `name` and `description`.
   Keep an earlier installation's recorded policy during upgrades.
4. Leave hooks off by default. Review any requested hook before explicitly
   configuring it. Inspect local configuration offline with
   `node .pbai4devs/scripts/diagnose-environment/SCRIPT.mjs --no-docker-probe`.
5. Update the index and guide. Use the CLI to run `sync` and `sync --check`,
   including after a rename or removal. Let the CLI rebuild the manifest.
   Check each selected client's generated permissions, prompt and links.
   If the client cannot find the profile, ask it to read the source.
