import type { ComponentChildren, VNode } from "preact";
import { renderToString } from "preact-render-to-string";
import { Icon } from "./icons";
import { logo, shots } from "./images";
import { absolute, href, site } from "./site";
import { css } from "./styles";

export type Page = {
  /** Where the page is served: `/`, `/linux/`, or a file such as `/404.html`. */
  path: string;
  /** The search result's headline: at most 60 characters. */
  title: string;
  /** The search result's text: 110 to 160 characters. */
  description: string;
  /** The page's name in breadcrumbs. The home page has none. */
  crumb?: string;
  /** Left out of search results and the sitemap. */
  hidden?: boolean;
  /** Extra schema.org objects for this page. */
  schema?: object[];
  body: () => VNode;
};

const nav = [
  { path: "/#features", label: "Features" },
  { path: "/#install", label: "Downloads" },
  { path: "/mcp/", label: "MCP server" },
  { path: "/#questions", label: "FAQ" },
];

const app = {
  "@type": "SoftwareApplication",
  "@id": absolute("/#app"),
  name: site.name,
  description:
    "A native desktop app for Google Chat, Gmail, Google Calendar, and Google Meet on macOS, Linux, and Windows, written in Rust. Free and open source.",
  url: absolute("/"),
  applicationCategory: "CommunicationApplication",
  operatingSystem: "macOS 13 or newer on Apple silicon, Linux, Windows",
  softwareVersion: site.version,
  downloadUrl: site.releases,
  license: site.license,
  isAccessibleForFree: true,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  image: absolute("/og.jpg"),
  screenshot: absolute(`/img/${shots.googleChat.slug}-${shots.googleChat.width}.webp`),
  sameAs: [site.repo],
};

function schema(page: Page): object {
  const graph: object[] = [
    app,
    { "@type": "WebSite", "@id": absolute("/#site"), name: site.name, url: absolute("/") },
    ...(page.schema ?? []),
  ];
  if (page.crumb) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: absolute("/") },
        { "@type": "ListItem", position: 2, name: page.crumb, item: absolute(page.path) },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

// `<` is escaped so page text can never close the script element.
function Json({ value }: { value: object }): VNode {
  const json = JSON.stringify(value).replaceAll("<", "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

function Head({ page }: { page: Page }): VNode {
  const url = absolute(page.path);
  const image = absolute("/og.jpg");
  return (
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{page.title}</title>
      <meta name="description" content={page.description} />
      {page.hidden ? <meta name="robots" content="noindex" /> : <link rel="canonical" href={url} />}
      <meta name="color-scheme" content="light dark" />
      <meta name="theme-color" content="#c3e2ff" media="(prefers-color-scheme: light)" />
      <meta name="theme-color" content="#0a1c34" media="(prefers-color-scheme: dark)" />
      <link rel="icon" href={href("/favicon.svg")} type="image/svg+xml" />
      <link rel="apple-touch-icon" href={href("/apple-touch-icon.png")} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={site.name} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content={`Working: ${site.tagline}. A Google Chat conversation in Working against an alpine desktop wallpaper.`}
      />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={page.title} />
      <meta name="twitter:description" content={page.description} />
      <meta name="twitter:image" content={image} />
      <Json value={schema(page)} />
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </head>
  );
}

function Header({ page }: { page: Page }): VNode {
  return (
    <header class="masthead wrap">
      <a class="wordmark" href={href("/")} aria-label="Working home">
        <span dangerouslySetInnerHTML={{ __html: logo }} />
        {site.name}
      </a>
      <nav aria-label="Main">
        {nav.map(({ path, label }) => (
          <a href={href(path)} aria-current={page.path === path ? "page" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <a class="source" href={site.repo}>
        <Icon name="github" /> GitHub <Icon name="external" />
      </a>
    </header>
  );
}

function Footer(): VNode {
  return (
    <footer class="footer">
      <div class="wrap">
        <div class="footer-links">
          <a class="wordmark" href={href("/")}>
            {site.name}
          </a>
          <nav aria-label="Installation guides">
            <a href={href("/mac/")}>macOS</a>
            <a href={href("/windows/")}>Windows</a>
            <a href={href("/linux/")}>Linux</a>
            <a href={href("/mcp/")}>MCP server</a>
          </nav>
          <nav aria-label="Project">
            <a href={site.repo}>Source code</a>
            <a href={`${site.repo}/issues`}>Report an issue</a>
            <a href={site.license}>MIT license</a>
          </nav>
        </div>
        <p>
          Working is an independent project, not affiliated with or endorsed by Google. Google Chat,
          Gmail, Google Calendar, and Google Meet are trademarks of Google LLC.
        </p>
      </div>
    </footer>
  );
}

function Document({ page }: { page: Page }): VNode {
  return (
    <html lang="en">
      <Head page={page} />
      <body>
        <a class="skip" href="#main">
          Skip to content
        </a>
        <Header page={page} />
        <main id="main">{page.body()}</main>
        <Footer />
      </body>
    </html>
  );
}

/** Installation guides and the tool reference share one reading column and section index. */
export function Article(props: {
  crumb: string;
  title: string;
  lede: ComponentChildren;
  actions?: ComponentChildren;
  preview?: ComponentChildren;
  nav?: readonly { id: string; label: string }[];
  children: ComponentChildren;
}): VNode {
  return (
    <article class="doc">
      <header class="doc-intro">
        <div class="wrap">
          <div>
            <nav class="crumbs" aria-label="Breadcrumb">
              <a href={href("/")}>{site.name}</a>
              <Icon name="chevron" />
              <span aria-current="page">{props.crumb}</span>
            </nav>
            <h1>{props.title}</h1>
            <p class="lede">{props.lede}</p>
            {props.actions}
          </div>
          {props.preview && <div class="window">{props.preview}</div>}
        </div>
      </header>
      <div class="doc-body wrap">
        {props.nav && (
          <nav aria-label="On this page">
            {props.nav.map(({ id, label }) => (
              <a href={`#${id}`}>{label}</a>
            ))}
          </nav>
        )}
        <div class="doc-content">{props.children}</div>
      </div>
    </article>
  );
}

export function renderPage(page: Page): string {
  return `<!doctype html>${renderToString(<Document page={page} />)}`;
}
