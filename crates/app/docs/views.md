# Calendar, Meet view, Features

## Calendar view

| File | Holds |
|---|---|
| `calendar.rs` | toolbar, side panel, keys |
| `calendar_grid.rs` | the six views |
| `event_card.rs`, `event_editor.rs` | card and editor, drawn by the window root as overlays |
| `calendar_layout.rs` | date and lane math |

- Talks to the core only through the `Calendar*` commands and events, held in `Store::calendar`.
- Card placement: beside the piece of the event pressed, never over it while either side has room (`calendar_layout::card_place`).
  - Each event element draws a canvas that keeps its position (`calendar_grid::card_opener`); the piece the card is about writes it into `CalendarView::card_spot`, so the card follows it on resize.
  - A reminder's card waits in the middle of the window until its event draws.
- Event and calendar colors are data (`theme::data_color`, `ink_on`).
- Button dispatches `OpenCalendar` (`Cmd+2`).

## Event reminders

- `Event::EventReminder` posts through `notify::post`, key `event/<calendar id>/<event id>` (title: the event's; subtitle: `calendar_layout::starts_in`; body: time and place, or "Google Meet").
- Posted while `Settings::event_reminders` and the Calendar feature are on and `status::quiet` does not hold.
- `Store::sync_event_watch` sends `Command::WatchEvents(true)` once the connection is up with both on, and `WatchEvents(false)` when either goes off.
- A click (`Store::open_key`) opens Calendar, which takes the event (`Store::take_reveal`) and shows its day and card.

## Meet view

| File | Holds |
|---|---|
| `meet.rs` | toolbar, tabs, keys |
| `meet_body.rs` | Meetings and Calls tabs, the new meeting link card |
| `meet_logic.rs` | what Join accepts, the week strip, which meetings a day lists |

- Talks to the core only through `CreateMeeting`, `StartMeet`, `CreateChat`, `LoadEvents`; state in `Store::meet`.
- Its day's events are a range of their own, apart from `Store::calendar`'s, so each view takes only answers for its range.
- Calendars in the toolbar picks which calendars feed the meetings list. The hide list is `Settings::calendar_hidden`, shared with the Calendar view. The picker scrolls, and Select all / Deselect all change the listed calendars in one step: hidden ids that are not listed stay, and a button with nothing to change (no calendars read yet, too) is dimmed.
- A meeting on several calendars (same Meet link, start, and end) is listed once, after hidden and declined copies are left out. The same link at another time is a meeting of its own.
- A call to someone without a chat makes the chat first: `OpenChat` then posts the meeting in it instead of opening it; the call is done once the meeting card shows there.
- Button dispatches `OpenMeet` (`Cmd+3`).

## Features (Settings, Features)

- Calendar, Meet, Mail: each on or off as a whole (`Settings::calendar`, `meet`, `mail`; `Settings::features` gives `settings::Features`). On always shows its button.

What "off" removes:

| Surface | How |
|---|---|
| Button, Go menu entry, number key | `Features::opens`; `RootView::open_hotkey` and the Assign shortcut submenu ignore its key |
| The view | `store::shows`: `Store::open_*` refuse it, Back / Forward skip it, `Store::sync_settings` goes Home when it turns off on screen |
| Mail notifications | `StopMail`, no Dock count |
| Calendar notifications | `WatchEvents(false)`, no reminders |
| Meet | no call window; `call::open` uses the browser |
| MCP tools | `Settings::mcp_servers` passes a group and its write flag only while feature and switch are on; `keep_mcp` follows |
| Core traffic | views load only while on screen |
| Settings rows | other rows and the MCP group disabled with "<Feature> is off in Settings, Features." (`settings_view::feature_off`) |

- Meet on with Calendar off still reads events with a Meet link for the Meet view; its "Schedule in Google Calendar" entry is gone then.
