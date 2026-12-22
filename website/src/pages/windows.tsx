import type { VNode } from "preact";
import { Download, Files, Screenshot, Shortcuts } from "../components";
import { shots } from "../images";
import { Article, type Page } from "../layout";
import { site } from "../site";

function Windows(): VNode {
  return (
    <Article
      crumb="Windows"
      title="Working for Windows"
      lede="Install Google Chat, Gmail, and Calendar in one desktop app for your Windows account. The x64 and Arm64 installers don't need administrator rights."
      actions={<Download>Download for Windows</Download>}
      preview={
        <Screenshot
          shot={shots.windows}
          alt="Working on Windows in the Ayu Dark theme, with the Google Chat sidebar beside a photo of ramen"
          sizes="(min-width: 76rem) 36rem, (min-width: 60rem) 48vw, 100vw"
          eager
        />
      }
      nav={[
        { id: "install", label: "Install" },
        { id: "start-menu", label: "Start menu" },
        { id: "mail-meet", label: "Mail and Meet" },
        { id: "updates", label: "Updates" },
        { id: "shortcuts", label: "Shortcuts" },
        { id: "files", label: "File locations" },
      ]}
    >
      <section id="install">
        <h2>Choose the Windows installer</h2>
        <ol>
          <li>
            Open the <a href={site.releases}>release on GitHub</a>. Under <strong>Assets</strong>,
            choose the file ending in <code>_x64-setup.exe</code> for an x64 PC or{" "}
            <code>_arm64-setup.exe</code> for Windows on Arm.
          </li>
          <li>
            Run the installer. <strong>SmartScreen warns because the installer is unsigned.</strong>{" "}
            If you trust the download, choose <strong>More info</strong>, then{" "}
            <strong>Run anyway</strong>.
          </li>
          <li>Open Working from the Start menu and sign in with Google on the welcome screen.</li>
        </ol>
        <p>
          The installer adds Microsoft WebView2 for your account if it's missing. Working uses it
          for sign-in and to display HTML emails.
        </p>
      </section>

      <section id="start-menu">
        <h2>Start menu and notifications</h2>
        <p>
          Windows recognizes Working by its Start menu shortcut. Only the installed app shows
          notifications for messages, new mail, and event reminders. The taskbar icon doesn't show
          an unread count.
        </p>
      </section>

      <section id="mail-meet">
        <h2>Mail and Meet</h2>
        <p>
          Working loads your inbox from a local cache while it checks Gmail. Open a thread beside
          the list, or in its place if the window is narrow. You can reply without leaving the
          reading pane.
        </p>
        <p>
          Open Meet to see the day's meetings or enter a code or link. When you join from Meet,
          Calendar, or a chat, the call opens in your default browser.
        </p>
      </section>

      <section id="updates">
        <h2>Updates</h2>
        <p>
          Working downloads updates and runs the installer when you restart the app. It refreshes
          the Start menu shortcut but won't restore a desktop shortcut you removed.
        </p>
      </section>

      <Shortcuts />
      <Files settings="%APPDATA%\working" cache="%LOCALAPPDATA%\dev.felipefdl.working\cache">
        <li>
          WebView2 data: <code>%LOCALAPPDATA%\dev.felipefdl.working\WebView2</code>
        </li>
        <li>
          Update installer: <code>%LOCALAPPDATA%\dev.felipefdl.working\updates</code>. Working
          removes this folder on the next launch.
        </li>
      </Files>
    </Article>
  );
}

export const windows: Page = {
  path: "/windows/",
  crumb: "Windows",
  title: "Google Chat and Gmail for Windows | Working",
  description:
    "Install Working on Windows x64 or Arm64 without administrator rights. Use Google Chat, Gmail, and Calendar on your desktop and join Meet in your browser.",
  body: Windows,
};
