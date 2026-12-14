# Rewrite prompt construction (`rewrite.rs`)

Which tools are offered, their flags, model and effort lists, and why Grok is out: `../../docs/rewrite-tools.md`. Read it before adding or changing a tool or a prompt part.

## Shared pieces

- Chat and Mail share `rewrite::run`, `rewrite::spawn`, `rewrite::button`; `Kind::Chat` / `Kind::Mail` select the instruction.
- Each run is one headless job with no instruction files, skills, tools, MCP servers, hooks, plugins, or memory.

## Stdin and prompt

| Part | Where | Source |
|---|---|---|
| Earlier messages (only while `Settings::rewrite_context` is on) | stdin, before the draft, in `<conversation>` tags | `rewrite::earlier`: the Chat conversation or thread, or the email thread a reply answers; a new email has none |
| Draft | stdin, in `<draft>` tags | `rewrite::tagged` |
| "Draft is tagged" notice | start of every system prompt | `rewrite::DRAFT` |
| "Answer in the conversation's language" | prompt, when context is on | `rewrite::AWARE` |
| User's instructions | last in the prompt | settings |

- Why the tags: a CLI joins stdin with the prompt it is given; untagged, a one-word draft came back with the instruction rewritten into it.
- User instructions stay last so they win; a new prompt part goes before them.

## Model and effort

- Per tool: `Settings::rewrite_choices`, `RewriteChoice`. `None` is Harness default and passes no flag (`rewrite::chosen`).
- Settings fills its Model picker from `rewrite::models`, which runs the CLI for Codex and Pi, so call it off the main thread.
- `rewrite::efforts` says which efforts a model takes.
