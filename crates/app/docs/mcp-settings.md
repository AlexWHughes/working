# Settings, Agents (MCP server)

Server address, routes, and tool groups are the core's: see `crates/core/AGENTS.md`.

## Switches and what runs

| Group switch | Write switch (disabled while the group is off) |
|---|---|
| `Settings::mcp_chat` | `mcp_send` |
| `Settings::mcp_mail` | `mcp_mail_write` |
| `Settings::mcp_calendar` | `mcp_calendar_write` |
| `Settings::mcp_meet` | `mcp_meet_write` |

- `Settings::mcp_servers`: a group only while its switch and its feature are on; a write flag only while its group runs.
- `Settings::mcp_config` is `None` while no group runs, and then nothing listens.
- `keep_mcp` restarts the core's server when what runs, the address, the port, or the token changes.

## Server card (shown while any switch is on)

- Each group's card has only its switches.
- Status: the bound address from `McpStatus::Running`; "for this computer only" only when loopback; a failure ends by pointing at the Address row.
- Address row: set address and port ("This computer only." when loopback) and a Change pill.
- Link (`/mcp/<token>`), Add to an agent (Choose pill), the token, Replace. `settings_view::Access` copies the link and the token.

## Dialogs (shared frame)

- Both pills open a dialog over Settings with the event editor's frame: focus trap, Escape through the dialog's own key context bound in `keys.rs`, `ui::plain_button` / `ui::primary_button` footer.
- Nothing applies per keystroke or on leaving a field.

### Change (`listen_dialog.rs`)

- Address and Port fields filled with the values in use.
- Return or Save writes both in one `Settings::update`, so the server restarts once.
- Escape, Cancel, or a press outside leave settings alone.
- A field that is not an IP address or a port from 1024 to 65535 turns its hint red and Save is refused (`listen_dialog::port`). Ports below 1024 need administrator rights on Linux.
- A port written by hand in `settings.json` below 1024 is left alone: the bind fails and Status says so.

### Choose (`agent_dialog.rs`)

- A select of `agent_dialog::Harness` (Claude Code first, then Codex, Grok, Pi, omp, Hermes, OpenClaw, Antigravity), the harness's one-sentence note, a mono preview of `Harness::setup(reach, "<token>")`, Copy (real token; says Copied for a moment), Close.
- Every setup is user-wide, never project scope, and is a command, never lines to paste into a config file.
- `setup`'s test pins the shapes that break easily:
  - Codex and Antigravity: token in the address, since neither `codex mcp add` nor `agy mcp add` takes a header.
  - Pi: `KEY=VALUE` header.
  - omp: the command is typed inside omp.
  - OpenClaw: JSON in single quotes.
- Hermes's command takes no token: its note sends the user to Copy token.
- Link and setups use `Settings::mcp_reach`: the set address and port, with 127.0.0.1 for 0.0.0.0 or `::`.
