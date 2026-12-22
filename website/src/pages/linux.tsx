import type { VNode } from "preact";
import { Code, Download, Files, Screenshot, Shortcuts } from "../components";
import { shots } from "../images";
import { Article, type Page } from "../layout";
import { site } from "../site";

function Linux(): VNode {
  return (
    <Article
      crumb="Linux"
      title="Working for Linux"
      lede="Run Google Chat, Gmail, and Calendar from one AppImage for x86_64 or Arm64. Working opens your last view from a local cache. Meet calls open in your browser."
      actions={<Download>Download AppImage</Download>}
      preview={
        <Screenshot
          shot={shots.linux}
          alt="Working on Linux with a list of chats beside a conversation about a photo of coffee beans"
          sizes="(min-width: 76rem) 36rem, (min-width: 60rem) 48vw, 100vw"
          eager
        />
      }
      nav={[
        { id: "requirements", label: "Requirements" },
        { id: "install", label: "Run the AppImage" },
        { id: "apps-menu", label: "Apps menu" },
        { id: "notifications", label: "Notifications" },
        { id: "limits", label: "Linux differences" },
        { id: "shortcuts", label: "Shortcuts" },
        { id: "files", label: "File locations" },
      ]}
    >
      <section id="requirements">
        <h2>Check your system</h2>
        <p>
          Working needs X11 or XWayland and a version of glibc at least as recent as Ubuntu 24.04's.
          The AppImage uses your system's GTK 3, WebKitGTK 4.1, and libsoup 3. Install these
          packages if they're missing:
        </p>
        <ul>
          <li>
            <strong>Debian and Ubuntu:</strong> <code>libgtk-3-0</code>,{" "}
            <code>libwebkit2gtk-4.1-0</code>, <code>libsoup-3.0-0</code>
          </li>
          <li>
            <strong>Fedora:</strong> <code>gtk3</code>, <code>webkit2gtk4.1</code>,{" "}
            <code>libsoup3</code>
          </li>
        </ul>
      </section>

      <section id="install">
        <h2>Run the AppImage</h2>
        <ol>
          <li>
            Run <code>uname -m</code> in a terminal. Download the{" "}
            <a href={site.releases}>AppImage</a> with the matching suffix:{" "}
            <code>x86_64.AppImage</code> or <code>aarch64.AppImage</code>.
          </li>
          <li>
            Save it as <code>Working.AppImage</code> in a folder you can write to. Open a terminal
            in that folder and run:
            <Code>{"chmod +x Working.AppImage\n./Working.AppImage"}</Code>
          </li>
          <li>Sign in with Google on the welcome screen.</li>
        </ol>
        <p>
          Only the AppImage can update itself, and only in a writable folder. If you move it, launch
          it once from its new location to refresh the apps menu entry.
        </p>
      </section>

      <section id="apps-menu">
        <h2>Add Working to your apps menu</h2>
        <p>
          On first launch, choose <strong>Add</strong> to give Working its name and icon in the
          launcher. Working saves <code>applications/working.desktop</code> and the icon under{" "}
          <code>~/.local/share</code> or <code>$XDG_DATA_HOME</code> if set.
        </p>
        <p>
          <strong>No thanks</strong> skips both files and stops the prompt. Change your choice in{" "}
          <strong>Settings › Appearance › Show in apps menu</strong>. If another tool already
          manages the entry, Working leaves it alone.
        </p>
      </section>

      <section id="notifications">
        <h2>Notifications and unread counts</h2>
        <p>
          Your desktop's notification server handles messages, new mail, and event reminders.
          Notifications appear separately, not grouped by conversation.
        </p>
        <p>
          Once Working is in your apps menu, KDE Plasma, Ubuntu Dock, Dash to Dock, and Plank show
          the unread count on its icon. Other desktops don't show a count.
        </p>
      </section>

      <section id="limits">
        <h2>What works differently on Linux</h2>
        <ul>
          <li>
            <strong>Meet.</strong> The call button posts a meeting link in the chat and opens it in
            your default browser. You can also join from Calendar or the Meet view.
          </li>
          <li>
            <strong>Mail.</strong> Working is a native Rust app. It uses WebKitGTK to display the
            HTML in individual emails.
          </li>
          <li>
            <strong>Emoji.</strong> Some appear black as you type. Sent messages use the bundled
            Noto Color Emoji font, regardless of your system font.
          </li>
          <li>
            <strong>Video.</strong> The media viewer can play sound while the picture stays black,
            even with the right codecs installed.
          </li>
        </ul>
        <p>
          See the{" "}
          <a href={`${site.repo}/blob/main/docs/platforms.md#linux`}>Linux platform notes</a> for
          other limits and desktop integration options.
        </p>
      </section>

      <Shortcuts />
      <Files settings="~/.config/working" cache="~/.cache/working">
        <li>
          If you set <code>XDG_CONFIG_HOME</code> or <code>XDG_CACHE_HOME</code>, Working uses{" "}
          <code>$XDG_CONFIG_HOME/working</code> or <code>$XDG_CACHE_HOME/working</code> instead.
        </li>
      </Files>
    </Article>
  );
}

export const linux: Page = {
  path: "/linux/",
  crumb: "Linux",
  title: "Google Chat and Gmail for Linux | Working AppImage",
  description:
    "Run Google Chat, Gmail, and Calendar on Linux with Working. Pick the x86_64 or Arm64 AppImage, check system packages, and set up launcher badges.",
  body: Linux,
};
