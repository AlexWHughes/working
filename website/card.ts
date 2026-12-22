// Build the 1200 x 630 social preview with the Mac's system typeface.
import { join } from "node:path";
import { logo, shots } from "./src/images";
import { site } from "./src/site";

const width = 1200;
const height = 630;
const scale = 2;
const html = `<!doctype html>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; }
  html { zoom: ${scale}; }
  body {
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    background: #c3e2ff url(/alpine.svg) center / 100% 100%;
    color: #10233e;
    font-family: system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    text-align: center;
  }
  .brand {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding-top: 35px;
    font-size: 32px;
    font-weight: 730;
    letter-spacing: -.05em;
  }
  .mark { width: 46px; height: 46px; }
  h1 { margin-top: 18px; font-size: 72px; letter-spacing: -.044em; word-spacing: .04em; }
  p { margin-top: 8px; font-size: 26px; letter-spacing: -.02em; }
  img {
    margin-top: 44px;
    width: 805px;
    border: 6px solid #ffffff80;
    border-radius: 20px;
    box-shadow: 0 20px 80px #06224255;
  }
</style>
<div class="brand">${logo}${site.name}</div>
<h1>${site.headline}</h1>
<p>${site.tagline}</p>
<img src="/shot.png" alt="">`;

const server = Bun.serve({
  port: 0,
  routes: {
    "/": new Response(html, { headers: { "content-type": "text/html" } }),
    "/alpine.svg": new Response(Bun.file(join(import.meta.dir, "src/alpine.svg"))),
    "/shot.png": new Response(Bun.file(shots.googleChat.source)),
  },
});

try {
  await using view = new Bun.WebView({ width: width * scale, height: height * scale });
  await view.navigate(server.url.href);
  await view.evaluate("document.images[0].decode()");
  const capture = await view.screenshot({ encoding: "buffer" });
  const target = join(import.meta.dir, "src/card.jpg");
  await new Bun.Image(capture).resize(width, height).jpeg({ quality: 90 }).write(target);
  console.log(`Wrote ${target}`);
} finally {
  await server.stop();
}
