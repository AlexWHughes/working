import type { ComponentChildren, VNode } from "preact";
import { Icon } from "./icons";
import { type Shot, shotUrl } from "./images";
import { href, site } from "./site";

/** A screenshot at the width the screen needs. `eager` is for the one image above the fold. */
export function Screenshot(props: {
  shot: Shot;
  alt: string;
  sizes: string;
  eager?: boolean;
}): VNode {
  const { shot } = props;
  return (
    <img
      class="shot"
      src={shotUrl(shot, shot.widths[1] ?? shot.width)}
      srcset={shot.widths.map((width) => `${shotUrl(shot, width)} ${width}w`).join(", ")}
      sizes={props.sizes}
      width={shot.width}
      height={shot.height}
      alt={props.alt}
      loading={props.eager ? "eager" : "lazy"}
      fetchpriority={props.eager ? "high" : undefined}
      decoding={props.eager ? undefined : "async"}
    />
  );
}

/** A command or file content to copy. */
export function Code({ children }: { children: string }): VNode {
  return (
    <pre>
      <code>{children}</code>
    </pre>
  );
}

export function Download({ children }: { children: ComponentChildren }): VNode {
  return (
    <p class="actions">
      <a class="button" href={site.releases}>
        <Icon name="download" />
        {children}
      </a>
      <a class="text-link" href={href("/#install")}>
        Other systems
      </a>
    </p>
  );
}

const shortcuts = [
  ["Find a conversation", "⌘K", "Ctrl+K"],
  ["Next conversation", "⌥⌘↓", "Alt+Down"],
  ["Previous conversation", "⌥⌘↑", "Alt+Up"],
  ["Newest unread conversation", "⇧⌥⌘↓", "Shift+Alt+Down"],
  ["Show or hide the sidebar", "⌃⌘S", "Ctrl+Shift+S"],
  ["Browse Gmail labels", "⌘L", "Ctrl+L"],
  ["Send an email or reply", "⌘Return", "Ctrl+Enter"],
  ["Preview themes", "⇧⌘T", "Ctrl+Shift+T"],
] as const;

export function Shortcuts({ mac = false }: { mac?: boolean }): VNode {
  return (
    <section id="shortcuts">
      <h2>Keyboard shortcuts</h2>
      <p>
        By default, <kbd>{mac ? "⌘1" : "Ctrl+1"}</kbd> through <kbd>{mac ? "⌘4" : "Ctrl+4"}</kbd>{" "}
        open Home, Calendar, Meet, and Mail, in that order. To change a number, right-click a view
        or conversation and choose <strong>Assign shortcut</strong>.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Action</th>
            <th scope="col">Shortcut</th>
          </tr>
        </thead>
        <tbody>
          {shortcuts.map(([action, command, control]) => (
            <tr>
              <td>{action}</td>
              <td>
                <kbd>{mac ? command : control}</kbd>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function Files(props: {
  settings: string;
  cache: string;
  children?: ComponentChildren;
}): VNode {
  return (
    <section id="files">
      <h2>File locations</h2>
      <ul>
        <li>
          Settings and Google session: <code>{props.settings}</code>
        </li>
        <li>
          Cache: <code>{props.cache}</code>
        </li>
        {props.children}
      </ul>
      <p>
        Keep the settings folder private. It contains your session cookies in{" "}
        <code>cookies.json</code> and the MCP token in <code>mcp-token</code>.
      </p>
    </section>
  );
}
