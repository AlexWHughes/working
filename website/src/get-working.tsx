import type { VNode } from "preact";
import { Icon } from "./icons";
import { href, site } from "./site";

const systems = [
  { name: "macOS", icon: "apple", path: "/mac/", file: "DMG for Apple silicon and Intel" },
  { name: "Windows", icon: "windows", path: "/windows/", file: "EXE for x64 and Arm64" },
  { name: "Linux", icon: "linux", path: "/linux/", file: "AppImage for x86_64 and aarch64" },
] as const;

const questions = [
  [
    "Is Working an official Google app?",
    "No. Working is an independent project. Google doesn't make or endorse it.",
  ],
  [
    "How much does Working cost?",
    "Working is free. The source code is on GitHub under the MIT license.",
  ],
  [
    "How do I sign in?",
    "Use your Google account on the welcome screen. One sign-in covers Chat, Gmail, Calendar, and Meet. You don't need a Gmail API key.",
  ],
  [
    "What does Working store on my computer?",
    "Working saves your Google session and settings on your computer. It also caches recent chats and mail so you can see them while it checks Google for updates.",
  ],
  [
    "Can I use Google Chat on its own?",
    "Yes. Open Features in Settings and turn off Mail, Calendar, and Meet. With Mail off, Working doesn't read Gmail.",
  ],
  [
    "Do I need a browser for Meet calls?",
    "On Windows and Linux, calls open in your default browser. On macOS, you can join calls in Working.",
  ],
  [
    "Can AI read my chats and email?",
    "Agent access is off by default. Under Agents in Settings, you can grant read and write permissions separately. When you use Rewrite, Working sends your draft to Claude Code, Codex, or Pi and includes earlier messages if conversation context is on.",
  ],
] as const;

export const faqSchema = {
  "@type": "FAQPage",
  mainEntity: questions.map(([name, text]) => ({
    "@type": "Question",
    name,
    acceptedAnswer: { "@type": "Answer", text },
  })),
};

export function GetWorking(): VNode {
  return (
    <>
      <section class="get-install" id="install" aria-labelledby="install-title">
        <div class="wrap get-layout">
          <div class="get-intro">
            <h2 id="install-title">Download Working</h2>
            <p>Free and open source. Version {site.version}.</p>
            <div class="actions">
              <a class="text-link" href={site.releases}>
                View release on GitHub
              </a>
              <a class="text-link" href={`${site.repo}#build-from-source`}>
                Build from source
              </a>
            </div>
          </div>
          <ul class="get-list">
            {systems.map(({ name, icon, path, file }) => (
              <li>
                <a href={href(path)}>
                  <Icon name={icon} />
                  <span>
                    {name} <small>{file}</small>
                  </span>
                  <Icon name="chevron" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section id="questions" aria-labelledby="questions-title">
        <div class="wrap get-layout">
          <h2 id="questions-title">Common questions</h2>
          <div class="get-list">
            {questions.map(([question, answer]) => (
              <details>
                <summary>
                  {question}
                  <Icon name="chevron" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
