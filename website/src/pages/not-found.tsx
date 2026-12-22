import type { VNode } from "preact";
import type { Page } from "../layout";
import { href } from "../site";

function NotFound(): VNode {
  return (
    <section class="missing">
      <div class="wrap">
        <p>404</p>
        <h1>Page not found</h1>
        <p class="lede">Check the address or head back to Working.</p>
        <div class="actions">
          <a class="button" href={href("/")}>
            Back to home
          </a>
          <a class="text-link" href={href("/#install")}>
            Find a download
          </a>
        </div>
      </div>
    </section>
  );
}

export const notFound: Page = {
  path: "/404.html",
  hidden: true,
  title: "Page not found | Working",
  description:
    "This address does not match a page on the Working website. Head to the home page for app previews, desktop downloads, and setup guides.",
  body: NotFound,
};
