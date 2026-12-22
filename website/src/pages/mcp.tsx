import type { ComponentChildren, VNode } from "preact";
import { Code } from "../components";
import { Article, type Page } from "../layout";
import { href } from "../site";

const endpoint = "http://127.0.0.1:3021/mcp";
const claude = `claude mcp add --scope user --transport http working ${endpoint} --header "Authorization: Bearer <token>"`;
const client = `{
  "mcpServers": {
    "working": {
      "type": "http",
      "url": "${endpoint}",
      "headers": {
        "Authorization": "Bearer <token>"
      }
    }
  }
}`;

type Tool = readonly [name: string, description: string];

type Group = {
  id: string;
  label: string;
  readNote: ComponentChildren;
  read: readonly Tool[];
  permission: string;
  writeNote: ComponentChildren;
  write: readonly Tool[];
};

const groups: readonly Group[] = [
  {
    id: "chat",
    label: "Google Chat",
    readNote: (
      <>
        Reading leaves messages unread. A full name, a unique part of a name, or a conversation ID
        works for lookups. Use the <code>#id</code> at the end of a message to act on it.
      </>
    ),
    read: [
      [
        "inbox",
        "Lists unread chats and their messages, newest chats first. Muted and mentions-only chats count but stay out of the list unless you include them.",
      ],
      [
        "recent_activity",
        "Shows the last 24 hours of activity, starting with conversations that need a reply.",
      ],
      [
        "find_conversations",
        "Finds direct messages, group chats, spaces, and apps by name or email and returns their IDs.",
      ],
      [
        "read_conversation",
        "Reads a chat or one thread, oldest messages first, with replies under each message. It can also show the messages around a search result.",
      ],
      [
        "search_messages",
        "Searches for whole words across chats, with optional filters for a conversation or sender.",
      ],
      ["who_reacted", "Lists who reacted to a message, grouped by reaction."],
      [
        "conversation_details",
        "Shows members, roles, history, notifications, and what you can change.",
      ],
      [
        "hidden_conversations",
        "Lists the hidden and blocked conversations that other searches skip.",
      ],
      ["sidebar_sections", "Lists sidebar sections in order, with IDs and conversation counts."],
      ["my_status", "Shows your presence, custom status, and Do Not Disturb schedules."],
    ],
    permission: "Let agents send messages",
    writeNote: (
      <>
        This also lets agents manage members and delete spaces you own. For{" "}
        <code>send_message</code>, use the full conversation name or ID. The server requires a{" "}
        <code>read_conversation</code> call for that chat since the last send. All connected agents
        share that check.
      </>
    ),
    write: [
      [
        "send_message",
        "Posts text, files from your computer, or both as you. It can reply in a thread or quote a message.",
      ],
      ["edit_message", "Replaces the text of a message you sent. Everyone sees the edit."],
      ["delete_message", "Permanently deletes one of your messages for everyone in the chat."],
      ["forward_message", "Shares a message in a chat, with an optional note above it."],
      ["react_to_message", "Adds or removes your reaction."],
      ["star_message", "Adds or removes a star. Only you see it."],
      ["click_card_button", "Presses a button that sends an action back to a Chat app."],
      [
        "mark_read",
        "Marks a chat read through the newest message. Others can see this if read receipts are on.",
      ],
      ["mark_unread", "Marks a chat unread from a specific message or the newest one."],
      ["start_meet", "Creates a Meet link and posts it in the chat without joining the meeting."],
      [
        "start_chat",
        "Opens a direct message or group chat, reusing a chat with the same people if one exists.",
      ],
      ["create_space", "Creates a space you own and invites the people you specify."],
      [
        "add_members",
        "Adds people to a space or group chat. They can see its history if history is on.",
      ],
      ["remove_member", "Removes someone from a space by full name or email."],
      ["set_member_role", "Makes someone a space owner, manager, or member."],
      [
        "edit_space",
        "Renames a space or group chat, edits a space's description or guidelines, or changes chat history settings.",
      ],
      ["leave_conversation", "Leaves a space or group chat. You need an invitation to return."],
      [
        "delete_space",
        "Permanently deletes a space you own, including its messages and files, for every member.",
      ],
      [
        "block_conversation",
        "Blocks or unblocks a person. Blocking a space also leaves it, and this tool cannot unblock it.",
      ],
      [
        "conversation_settings",
        "Pins, mutes, hides, or restores a chat, changes its notifications, or moves it to a sidebar section.",
      ],
      [
        "edit_section",
        "Creates, renames, or reorders sidebar sections. Built-in sections can only move.",
      ],
      [
        "delete_section",
        "Removes a custom section and returns its chats to their default sections.",
      ],
      ["set_my_status", "Changes your presence, custom status, or Do Not Disturb setting."],
      ["set_dnd_schedules", "Replaces all Do Not Disturb schedules. An empty list clears them."],
    ],
  },
  {
    id: "mail",
    label: "Gmail",
    readNote: (
      <>
        The <strong>Mail</strong> group leaves unread threads unread. Working clears the temporary
        folder for downloaded messages and attachments when it starts. Move files you want to keep.
      </>
    ),
    read: [
      [
        "mail_inbox",
        "Lists the newest threads in Inbox, Starred, Sent, All Mail, or a label, 50 per page.",
      ],
      ["mail_search", "Searches with Gmail queries such as is:unread has:attachment."],
      [
        "mail_read_thread",
        "Reads a thread as plain text, oldest email first, with sender, recipients, date, message IDs, and numbered files. It flags drafts and omits quoted replies by default.",
      ],
      [
        "mail_labels",
        "Lists your labels and their unread counts, including nested labels as Parent/Child.",
      ],
      [
        "mail_attachment",
        "Saves an attachment up to 25 MB, returns its path, and includes the contents of text files.",
      ],
      [
        "mail_html",
        "Saves each email as an HTML page with quoted replies and embedded Gmail images. Open it in a browser to print to PDF.",
      ],
      [
        "mail_eml",
        "Saves original .eml files with headers and attachments. Skips drafts and messages over 25 MB.",
      ],
    ],
    permission: "Let agents send and change mail",
    writeNote: (
      <>
        Sends go out immediately from your address. For review, ask the agent to use{" "}
        <code>mail_draft</code> instead. Write the body in Markdown or HTML. Working adds your Gmail
        signature by default. Use absolute paths for attachments and inline images, up to 25 MB
        combined.
      </>
    ),
    write: [
      [
        "mail_draft",
        "Saves a message or reply in Gmail Drafts without sending it. Passing a draft ID replaces the entire draft.",
      ],
      [
        "mail_send_draft",
        "Sends a draft exactly as the agent saved it. After Working restarts, send it from Gmail instead.",
      ],
      [
        "mail_discard_draft",
        "Deletes an agent's draft without sending it. After Working restarts, discard it in Gmail.",
      ],
      ["mail_send", "Sends a new email with a subject and To, Cc, or Bcc recipients."],
      [
        "mail_reply",
        "Replies in the thread, by default to the newest email from someone else. Gmail picks the recipients for Reply or Reply all.",
      ],
      [
        "mail_forward",
        "Forwards an email in a new thread with its images and attachments. You can add more files.",
      ],
      ["mail_archive", "Moves threads out of the inbox or puts them back."],
      ["mail_mark", "Marks threads read or unread."],
      ["mail_star", "Stars the newest email in each thread or clears all its stars."],
      ["mail_label", "Adds or removes existing labels. Create labels in Gmail."],
      [
        "mail_trash",
        "Moves threads to Trash by exact ID. Restore them in Gmail before it permanently deletes them after 30 days.",
      ],
    ],
  },
  {
    id: "calendar",
    label: "Google Calendar",
    readNote: (
      <>
        Times use the local time on the computer running Working. Use a date for an all-day event or
        include a time, as in <code>2026-12-15T14:30</code>.
      </>
    ),
    read: [
      ["calendar_list", "Lists calendars, their IDs, and your access to each one."],
      [
        "calendar_events",
        "Finds events by date, calendar, or keyword. The default range covers today and the next 7 days.",
      ],
      [
        "calendar_get_event",
        "Shows one event with its description, organizer, guests, and repeat details.",
      ],
    ],
    permission: "Let agents change events",
    writeNote: (
      <>
        To edit, delete, or respond to a recurring event, set <code>scope</code> to{" "}
        <code>this</code> for one occurrence or <code>all</code> for the series. Creating, changing,
        or deleting an event emails guests only with <code>notify</code> set to <code>true</code>.
      </>
    ),
    write: [
      [
        "calendar_create_event",
        "Creates an event with a title and start time. It can add guests, a Meet link, a reminder, or a repeat schedule, or reserve focus or out-of-office time.",
      ],
      [
        "calendar_update_event",
        "Changes only the fields supplied. A guest list replaces the whole list.",
      ],
      ["calendar_delete_event", "Deletes an event from your calendar."],
      [
        "calendar_respond",
        "Accepts, declines, or answers maybe. The organizer sees your response.",
      ],
    ],
  },
  {
    id: "meet",
    label: "Google Meet",
    readNote: (
      <>
        On every platform, agents can find upcoming meetings and, with write access, create links.
        The <code>meet_call</code> tools work only during a call in Working on macOS. On Linux and
        Windows, calls open in your browser.
      </>
    ),
    read: [
      ["meet_upcoming", "Lists events with a Meet link in the next 7 days, soonest first."],
      [
        "meet_call",
        "Shows participants, active speakers, raised hands, screen sharing, join requests, notes status, and call chat.",
      ],
    ],
    permission: "Let agents act in Meet",
    writeNote: "You join the call yourself. Other participants see actions an agent takes as you.",
    write: [
      [
        "meet_create_meeting",
        "Creates a link without posting it in Chat or adding a calendar event.",
      ],
      ["meet_call_mute", "Mutes or unmutes your microphone."],
      ["meet_call_camera", "Turns your camera on or off."],
      ["meet_call_hand", "Raises or lowers your hand."],
      ["meet_call_say", "Posts a message as you in the call chat."],
      ["meet_call_admit", "Lets someone into the call by name."],
      ["meet_call_deny", "Rejects someone's request to join by name."],
      [
        "meet_call_notes",
        "Starts or stops Gemini notes and, by default, transcription. Everyone in the call gets a notice.",
      ],
      ["meet_call_leave", "Leaves the call and closes its window."],
    ],
  },
];

const nav = [
  { id: "setup", label: "Connect an agent" },
  { id: "manual", label: "Manual setup" },
  { id: "access", label: "Permissions" },
  ...groups,
];

function Tools({ tools }: { tools: readonly Tool[] }): VNode {
  return (
    <dl class="mcp-tools">
      {tools.map(([name, description]) => (
        <div key={name}>
          <dt>
            <code>{name}</code>
          </dt>
          <dd>{description}</dd>
        </div>
      ))}
    </dl>
  );
}

function Mcp(): VNode {
  return (
    <Article
      crumb="MCP server"
      title="Working's MCP server"
      lede="Connect an AI agent to Google Chat, Gmail, Calendar, and Meet through the Model Context Protocol (MCP). The server runs on your computer and uses the Google account you signed in with."
      nav={nav}
    >
      <section id="setup">
        <h2>Connect an agent</h2>
        <ol>
          <li>
            Install Working for <a href={href("/mac/")}>Mac</a>, <a href={href("/linux/")}>Linux</a>
            , or <a href={href("/windows/")}>Windows</a>. Sign in and leave Working open.
          </li>
          <li>
            Open <strong>Settings</strong>, then <strong>Agents</strong>. Turn on the groups you
            need: Chat, Mail, Calendar, or Meet. Leave each group's second switch off for read-only
            access.
          </li>
          <li>
            Next to <strong>Add to an agent</strong>, click <strong>Choose</strong>. Select Claude
            Code, Codex, Grok, Pi, omp, Hermes, OpenClaw, or Antigravity and copy the command.
          </li>
          <li>
            Run the command in a terminal, or in omp itself for omp. If Hermes asks for the token,
            use <strong>Copy token</strong> in Working. The setup applies to all your projects.
          </li>
        </ol>
        <p>
          Ask your agent to list the tools on the <code>working</code> server. With Chat on, try
          asking, "Which conversations need a reply?" Reading through MCP leaves chats unread.
        </p>
      </section>

      <section id="manual" class="mcp-connection">
        <h2>Manual setup</h2>
        <p>
          Working listens for MCP requests over HTTP at <code>{endpoint}</code> by default. Every
          request needs a token. In these examples, replace <code>&lt;token&gt;</code>, including
          the brackets, with the value from <strong>Copy token</strong>.
        </p>
        <h3>Claude Code</h3>
        <Code>{claude}</Code>
        <h3>Clients with an MCP configuration file</h3>
        <p>
          If your client uses <code>mcpServers</code>, add this entry to its JSON configuration:
        </p>
        <Code>{client}</Code>
        <p>
          If the client only accepts a URL, choose <strong>Copy link</strong>. The link includes the
          token in the path: <code>{endpoint}/&lt;token&gt;</code>.
        </p>
      </section>

      <section id="access">
        <h2>Permissions</h2>
        <p>
          All groups start off. Working only lists and runs tools in the groups you enable. Mail,
          Calendar, and Meet must also be on under <strong>Settings</strong>,{" "}
          <strong>Features</strong>. With no active groups, the server stops listening.
        </p>
        <p>
          <strong>Each write switch grants access to every write tool in its group.</strong> An
          agent that can save drafts can also send mail. To block all account changes regardless of
          the switches, start Working with <code>WORKING_READONLY=1</code>.
        </p>
        <h3>Protect the token</h3>
        <p>
          Anyone who can reach the server and has the token can use every tool you enabled. Keep
          copied commands and links private. If you share one by mistake, choose{" "}
          <strong>Replace</strong> under <strong>Agents</strong> and update each client with the
          replacement token.
        </p>
        <p>
          Working stores the token in <code>~/.config/working/mcp-token</code> on macOS and Linux by
          default, or <code>%APPDATA%\working\mcp-token</code> on Windows. Linux uses{" "}
          <code>$XDG_CONFIG_HOME/working/mcp-token</code> if you set that variable.
        </p>
        <h3>Network access</h3>
        <p>
          Keep the default address for access on this computer only. Under <strong>Agents</strong>,
          choose <strong>Change</strong> next to <strong>Address</strong> to set the IP address and
          port. Binding to <code>0.0.0.0</code> exposes the server to your network. Working rejects
          requests from web pages with a nonlocal origin.
        </p>
      </section>

      {groups.map((group) => (
        <section key={group.id} id={group.id}>
          <h2>{group.label}</h2>
          <h3>Read tools</h3>
          <p>{group.readNote}</p>
          <Tools tools={group.read} />
          <h3>Write tools</h3>
          <p>
            Requires <strong>{group.permission}</strong>. {group.writeNote}
          </p>
          <Tools tools={group.write} />
        </section>
      ))}
    </Article>
  );
}

export const mcp: Page = {
  path: "/mcp/",
  crumb: "MCP server",
  title: "Google Chat, Gmail, Calendar, and Meet MCP server | Working",
  description:
    "Set up Working's local MCP server for Claude Code, Codex, and other agents. Check which tools can read or change your chats, email, events, and calls.",
  body: Mcp,
};
