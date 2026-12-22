import type { VNode } from "preact";
import { Screenshot } from "../components";
import { GetWorking, faqSchema } from "../get-working";
import { Icon } from "../icons";
import { type Shot, shots } from "../images";
import type { Page } from "../layout";
import { href, site } from "../site";

const apps = [
  {
    id: "chat",
    name: "Chat",
    title: "Google Chat",
    shot: shots.googleChat,
    alt: "The Chat sidebar and an open space with a photo preview, a link, and a reaction",
    key: "1",
    text: "Catch up on mentions across spaces and direct messages. Reply in a thread, react, or open a shared file without leaving the conversation.",
  },
  {
    id: "mail",
    name: "Gmail",
    title: "Gmail",
    shot: shots.mail,
    alt: "The Gmail inbox beside a message with a photo in the reading pane",
    key: "4",
    text: "Search with the same queries you use in Gmail. Browse your labels, write a reply with your signature, and archive the thread.",
  },
  {
    id: "calendar",
    name: "Calendar",
    title: "Google Calendar",
    shot: shots.calendar,
    alt: "The calendar week view with an invitation, RSVP options, and a link to join a video call",
    key: "2",
    text: "Check your week, respond to invitations, and schedule events with guests and reminders. Join a meeting straight from its event.",
  },
  {
    id: "meet",
    name: "Meet",
    title: "Google Meet",
    shot: shots.meet,
    alt: "The day's meetings beside controls to start a meeting or join with a code",
    key: "3",
    text: "Start a call from a chat or join with a code. Calls open in their own window on macOS and in your browser on Windows and Linux.",
  },
] as const;

const appearance = [
  {
    name: "Messages",
    shot: shots.messages,
    alt: "A conversation list with message previews and an open thread",
  },
  {
    name: "Rail",
    shot: shots.rail,
    alt: "Unread counts by category next to a conversation with a bot",
  },
  { name: "Themes", shot: shots.themes, alt: "A preview of a dark theme in the theme picker" },
  {
    name: "Settings",
    shot: shots.settings,
    alt: "The appearance settings for conversation density and layout",
  },
];

type View = { name: string; shot: Shot; alt: string; id?: (typeof apps)[number]["id"] };

function Gallery({
  name,
  views,
  label,
  sizes,
}: {
  name: string;
  views: readonly View[];
  label: string;
  sizes: string;
}): VNode {
  return (
    <div class="gallery" role="group" aria-label={label}>
      {views.map((view, index) => {
        const id = `${name}-${view.shot.slug}`;
        return (
          <>
            <input
              class="visually-hidden"
              type="radio"
              name={name}
              id={id}
              checked={index === 0}
              aria-controls={`${id}-window`}
            />
            <label for={id} style={{ gridColumn: index + 2 }}>
              {view.id && <Icon name={view.id} />}
              {view.name}
            </label>
            <div class="window" id={`${id}-window`}>
              <Screenshot
                shot={view.shot}
                alt={view.alt}
                sizes={sizes}
                eager={view.shot === shots.googleChat}
              />
            </div>
          </>
        );
      })}
    </div>
  );
}

function Hero(): VNode {
  return (
    <section class="hero" aria-labelledby="headline">
      <div class="wallpaper" style={{ backgroundImage: `url("${href("/alpine.svg")}")` }} />
      <div class="wrap">
        <h1 id="headline">{site.headline}</h1>
        <p class="lede">
          Google Chat, Gmail, Calendar, and Meet in one native desktop app for macOS, Windows, and
          Linux.
        </p>
        <a class="button" href={href("/#install")}>
          <Icon name="download" /> Download Working
        </a>
        <Gallery
          name="app"
          views={apps}
          label="Preview an app in Working"
          sizes="(min-width: 80rem) 63rem, (min-width: 48rem) 80vw, 100vw"
        />
      </div>
    </section>
  );
}

function Features(): VNode {
  return (
    <section class="features wrap" id="features" aria-labelledby="features-heading">
      <h2 id="features-heading">Switch apps with a keystroke</h2>
      <p class="lede">Hold Cmd on Mac or Ctrl on Windows and Linux, then press the number shown.</p>
      <div class="services">
        {apps.map(({ id, title, key, text }) => (
          <section id={id}>
            <h3>
              <Icon name={id} />
              {title} <kbd>{key}</kbd>
            </h3>
            <p>{text}</p>
          </section>
        ))}
      </div>
    </section>
  );
}

function Preferences(): VNode {
  return (
    <section class="preferences wrap" id="yours" aria-labelledby="preferences-heading">
      <div>
        <h2 id="preferences-heading">Choose how chats look</h2>
        <p>
          Keep the Google Chat sidebar, see previews in Messages, group chats in the Rail, or use a
          compact IRC list.
        </p>
        <p>
          Pick a font and a theme for light and dark mode. Move the sidebar to either side or hide
          it until you need it.
        </p>
        <h3 id="notifications">Decide what interrupts you</h3>
        <p>
          Set a Do Not Disturb schedule. Turn desktop alerts for new mail and calendar reminders on
          or off independently.
        </p>
      </div>
      <Gallery
        name="appearance"
        views={appearance}
        label="Preview layout and appearance settings"
        sizes="(min-width: 76rem) 40rem, (min-width: 60rem) 54vw, 100vw"
      />
    </section>
  );
}

function Agents(): VNode {
  return (
    <section class="agents wrap" id="agents" aria-labelledby="agents-heading">
      <div>
        <h2 id="agents-heading">Connect an AI agent</h2>
        <p>
          Working's optional MCP server runs on your computer. Choose which apps an agent can read.
          Sending messages or making changes requires separate permission.
        </p>
        <a class="text-link" href={href("/mcp/")}>
          Set up the MCP server <Icon name="chevron" />
        </a>
      </div>
      <div class="prompts" aria-label="Example requests" role="group">
        <p>What did I miss in Chat this morning?</p>
        <p>Find the email with the project brief.</p>
        <p>When can I fit in a 30-minute call?</p>
      </div>
    </section>
  );
}

function Home(): VNode {
  return (
    <>
      <Hero />
      <Features />
      <Preferences />
      <Agents />
      <GetWorking />
    </>
  );
}

export const home: Page = {
  path: "/",
  title: "Working: Google Chat, Gmail, Calendar, and Meet desktop app",
  description:
    "Download Working, a free, open-source desktop app for Google Chat, Gmail, Calendar, and Meet. Available on macOS, Windows, and Linux.",
  schema: [faqSchema],
  body: Home,
};
