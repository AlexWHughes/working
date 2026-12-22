import type { VNode } from "preact";
import { Code, Download, Files, Screenshot, Shortcuts } from "../components";
import { shots } from "../images";
import { Article, type Page } from "../layout";
import { site } from "../site";

function Mac(): VNode {
  return (
    <Article
      crumb="Mac"
      title="Working for Mac"
      lede="Google Chat, Gmail, Calendar, and Meet in one native app for macOS 13 or later. Install with Homebrew or download the universal disk image."
      actions={<Download>Download for Mac</Download>}
      preview={
        <Screenshot
          shot={shots.rail}
          alt="Working on macOS with unread counts in the Rail and a bot asking for approval in a chat"
          sizes="(min-width: 76rem) 36rem, (min-width: 60rem) 48vw, 100vw"
          eager
        />
      }
      nav={[
        { id: "install", label: "Install" },
        { id: "dock", label: "Dock and alerts" },
        { id: "meet", label: "Meet calls" },
        { id: "mail", label: "Gmail" },
        { id: "shortcuts", label: "Shortcuts" },
        { id: "files", label: "File locations" },
      ]}
    >
      <section id="install">
        <h2>Install on Apple silicon or Intel</h2>
        <p>
          The same signed and notarized app runs on both. Download the{" "}
          <a href={site.releases}>disk image</a> ending in <code>_universal.dmg</code>, open it, and
          drag Working into Applications.
        </p>
        <p>Or run this command in Terminal if you use Homebrew:</p>
        <Code>{site.brew}</Code>
        <p>
          Open Working from Applications and sign in with Google on the welcome screen. Working
          checks for updates automatically.
        </p>
      </section>

      <section id="dock">
        <h2>Dock and notifications</h2>
        <p>
          The Dock badge counts unread chats and unread inbox threads. If you turn off Mail in{" "}
          <strong>Settings › Features</strong>, Working stops checking Gmail and counts only chats.
          Notification Center shows messages, new mail, and event reminders.
        </p>
        <p>
          Closing the window leaves Working running. Click its Dock icon to reopen it. During a
          call, that brings the call forward instead. Choose <strong>Open Working</strong> in the
          call window or press <kbd>⌘0</kbd> to return to the main window.
        </p>
      </section>

      <section id="meet">
        <h2>Meet calls in their own window</h2>
        <p>
          Join from a Calendar event or the Meet view. You can keep a conversation open beside the
          call, read the meeting chat, and share a window or screen with the macOS picker. Working
          uses macOS voice processing for your microphone.
        </p>
        <p>
          In the call window, press <kbd>⌘D</kbd> to mute or unmute, <kbd>⌘E</kbd> to turn the
          camera on or off, and <kbd>⇧⌘S</kbd> to share your screen.
        </p>
      </section>

      <section id="mail">
        <h2>Gmail without a second sign-in</h2>
        <p>
          Open Mail to browse Inbox, Starred, Sent, All mail, and your labels. The search box
          accepts Gmail queries. You can compose, reply, archive a thread, or mark it unread.
        </p>
        <p>
          Working can follow the Mac's light and dark appearance. If an email is hard to read,
          switch its background without changing the app's theme.
        </p>
      </section>

      <Shortcuts mac />

      <Files settings="~/.config/working" cache="~/Library/Caches/working" />
    </Article>
  );
}

export const mac: Page = {
  path: "/mac/",
  crumb: "Mac",
  title: "Google Chat and Gmail for Mac | Working for macOS",
  description:
    "Install Working on macOS 13 or later with Homebrew or a universal disk image. Get Google Chat, Gmail, Calendar, and Meet calls in a native Mac app.",
  body: Mac,
};
