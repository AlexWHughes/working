# Session, browser identity, and service sign-in

## Browser identity (`src/browser.rs`)

- HTTP client: `wreq` (a `reqwest` fork on BoringSSL that emulates browsers' TLS and HTTP/2 handshakes) with `wreq-util`'s profiles.
- One browser per OS, matching the app's webview there:

| OS | Identity | Why |
|---|---|---|
| macOS | Safari 26 (`WKWebView`) | its JA4 and HTTP/2 settings are byte for byte `WKWebView`'s on macOS 26+; the newer Safari 26.x profiles are not |
| Linux | same Safari | `WebKitGTK` webviews claim Safari, since Google's sign-in refuses their own agent |
| Windows | Edge 148 (`WebView2`) | `WebView2` keeps the installed runtime's own agent: a self-updating Edge, same browser, not always 148 |

- Clients: `browser::client` or `browser::pinging_client`. Requests: `browser::request`, `get`, `post`, or `redirected` with a `browser::Kind`.

| `Kind` | Request |
|---|---|
| `Fetch` | the page's `fetch` or XHR |
| `Page` | a top-level page |
| `Frame` | a frame |
| `Image` | an image (no `Origin`/`Referer`) |
| `Download` | a download (no `Origin`/`Referer`) |
| `Form` | a form the page's script submits |

- Each kind names the origin of the page making it, which sets `sec-fetch-*`, `accept`, `priority`, `accept-encoding`, and on Edge the client hints, in the browser's header order.
- A kind's headers go out once each. To change one, pass it in a map to `RequestBuilder::headers` (replaces); never `RequestBuilder::header` (adds a second value).
- `accept-encoding`: Safari sends Safari 26.0's `gzip, deflate, br` (the version its agent names), though `WKWebView` on macOS 26.3+ also sends `zstd`; Edge sends Chromium's (with `zstd`).
- Header set and order are plain functions of `browser::Identity`, so the Edge (Chromium) headers are tested on every OS.
- The app's `WebKit` webviews (macOS, Linux) take `gchat_core::user_agent`, so they and the engine present one agent.

## Opening Gmail and Calendar (`http::open_page`)

- Through `accounts.google.com/ServiceLogin`, Safari gets no redirect back but a page whose script posts a form (`authuser`, `continue`, `osidt`) to the service's own `https://<service>/accounts/SetOSID`. Edge on Windows gets the redirect chain and never the form.
- `http::hand_back` decides what the page asks:

| Page | Result |
|---|---|
| exactly one SetOSID form (`set_osid_form`): posted to that service's host and path, carrying `osidt`, fields as a script's `submit()` sends them, read as HTML reads attributes | post it |
| any other page, sign-in included | the load's answer as it came |
| a form to `/accounts/SetOSID` or an `osidt` field it cannot read as that exact form | `Landing::NotOpened`: logged with counts only, never `SignedOut` (the session was not refused) |

- `open_page` posts the form once (`browser::Kind::Form` from `accounts.google.com`, form-encoded) and follows redirects itself, at most 10.
  - Each hop is a `GET` of the tab (`browser::redirected`) without the form's `origin` and body headers, with the whole chain's `sec-fetch-site`.
  - A 307 or 308 (which would re-post the form) ends it as not opened.
- Only then is `asks_sign_in` checked.
- Gmail bounds the whole open with `READ_TIMEOUT` once.
- The form's values are session material: never log them (`SetOsidForm`'s `Debug` shows field names only).

## One sign-in for every service

- Gmail and Calendar open their own sessions (`mail::Client`, `calendar::Client`) through `http::ServiceSession`.
- When the page lands on Google's sign-in (`http::asks_sign_in`), the client answers `SignedOut`, `Event::SignedOut` goes out, and `session.log` gets a line naming the service, once until the session opens again.
- Any other failure stays `MailFailed` or `CalendarFailed`.
- The sign-in (`welcome.rs` `session_looks_complete`, `scripts/login.sh`) saves only a session with the `accounts.google.com` sign-in cookies (`LSID` and kin): without them Chat opens, and Gmail and Calendar are sent to sign in.
- If Google offers a one-time security code under **Try another way**, **Get a code with your passkey** in Working opens <https://g.co/sc> in the default browser. Choose the same Google account and enter the code on Google's original sign-in page. Availability depends on Workspace policy.

## Cookies (`cookies.json`)

- Two writers, both through the merge in `lib.rs` (one at a time, by cookie name, domain, path): the sign-in and the chat side.
- A Meet call reads the file when it joins and writes nothing back.
- `Http`'s jar (`SessionJar`) keeps what Google sets on answers (`SIDCC` and kin). `Engine::session_loop` writes it to the file every two minutes, so a later launch or Meet call starts from the session as it is, not as sign-in left it.
- A copy on another machine (a VM, an agent's browser) is not kept in step; its changes reach this file only when copied back.
- When Google refuses the saved cookies too, `Http::note_refused` adds a line to `session.log` beside the file: the time and the file's age, never a cookie name or value.

## Drive downloads

- A Drive attachment's `url` is the file's page (`http::drive_open_url`). `Core::fetch` of it answers the file itself.
- `serve_fetches` reads `drive.usercontent.google.com/download?id=<id>&export=download` (`http::drive_download_url`, `Http::get_drive_file`) with the session's `.google.com` cookies, never from or into the disk cache.
- Drive serves a file as `application/octet-stream`. An HTML answer (sign-in, request access, too-large-to-scan, or a Doc, Sheet, Slide, or Form, which has no file) is an error.
- Not `drive.google.com/uc?export=download`: it adds `authuser=0` and lands on the sign-in page.

## Calendar (`src/calendar.rs`)

- Documented Calendar v3 JSON at `clients6.google.com`, signed with `SAPISIDHASH` headers from the session's SAPISID cookies (origin `https://calendar.google.com`), plus the browser key found on the calendar page.
- Opening loads that page once through the account redirects, setting the calendar's own cookies; the first key the API accepts is kept.
- A 401 opens the session again once.
- Writes: `Command::SaveEvent`, `DeleteEvent`, `RespondEvent`. Demo answers them in `demo/calendar.rs`.
- `cargo run -p gchat-core --example probe` reads the calendar; `WORKING_PROBE_CALENDAR_WRITE=1` (without read-only) also creates, renames, and deletes one private test event.

### Event reminders (`Engine::event_watch`)

- On only after `Command::WatchEvents(true)`; nothing reads calendars for reminders before it.
- Reads the next 24 hours every 5 minutes and after each calendar write, sleeping until the next notification time between reads. Timing: `calendar::due_reminders`, `next_reminder`.
- `Reminder::Default` uses the calendar's own popup: the first `{"method":"popup","minutes":n}` of the calendar list entry's `defaultReminders` (kept by `Client::calendars`); none when the calendar has none.
- Each event id and start reminds once (a moved event reminds again).
- Off aborts the task and forgets what it told.
