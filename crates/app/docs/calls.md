# Meet call window (macOS)

A Meet call is `gchat_meet::Call` in its own window (`call.rs`), with no web page. The call joins with the saved session and reports everything as `gchat_meet::Event`s; `CallView` draws them.

## What `CallView` draws

- The people, on the stage and in the top bar.
- The pictures of the call, each under the device that sends it (`CallView::show`, a `RenderImage` per decoded picture).
  - Shared screens fill the stage side by side.
  - With no screen shared, a person's camera takes their picture's place in their tile.
- The chat and the controls.

## Pictures

- The `RenderImage` a new one replaces goes back to GPUI through `cx.drop_image`; otherwise GPUI keeps every picture it drew.
- A picture bigger than its room is downscaled with a filter first, off the main thread (`render_image`, `fitted`). Drawn as it comes, GPUI skips pixels and a shared Retina screen reads jagged.

## Own camera (`call_camera.rs`)

- `AVCaptureSession`, 15 pictures a second, scaled and cropped to 1280 by 720 by the output's own settings: the session preset alone leaves a camera at its native size.
- Device: the one chosen in the Audio and camera panel (`Settings::camera`, by name), or the system's own. A choice made while on opens the new one in its place (`CallView::open_camera`).
- Each picture goes to the call as planar YUV (`Call::camera`) and, mirrored by `call_camera::mirrored`, to the user's own tile (the `CallView::mirror` field).
- The first press of the camera button raises macOS's prompt; the camera goes on with its yes (`CallView::set_camera`, `camera_asked`).
- `Settings::call_camera` (Settings, Calls): off when a call starts, on when it starts, or always off. Always off removes the camera button, its key, the panel's Camera list, and the `meet_call_camera` tool's turning on (`live::Status::no_camera`).
- `WORKING_DEMO=1` opens `Call::demo`: a made-up call with no network and no devices.

## Guests waiting

- Someone asking to be let in (`Roster::waiting`, a device Meet reports as waiting) gets a line over the stage with Deny and Admit (`CallView::guest`, `Call::admit`).
- In the background, a notification filed under `meet-door/<code>`; `call::show_chat` brings the window forward without opening the chat.
- The line goes when Meet says the device is in or gone, not on the click.

## Live call (MCP)

- While a call window is open its call is `gchat_core::meet::live`'s live one: `CallView` publishes its `Status` on every change (`publish`) and takes `Ask`s (`on_ask`), which press the same controls as the buttons.

## Closing

- Paths that end in `CallView::close`: the window's close button (`on_window_should_close`), Close Window (`call::close_window`, asks first in a call), Leave, Open in browser (`CallView::open_in_browser`, top bar).
- `close` stops devices and screen share, tells the call to leave (`Call::leave`), and the window goes on `Event::Ended` or 3 seconds later.
- A meeting that cannot be joined (`Event::Ended` with an error before `Event::Joined`) opens in the browser by itself.

## Call chat (`call_chat.rs`)

- Meet's own chat; never goes through the core. In: `Change::Message`. Out: `Call::say`.
- A message Meet reports twice is kept once (by its name). Web addresses in text become links.
- The draft stays in the field until the call reports the user's own message; it counts as not sent after 8 seconds.
- The side panel, the unread count on the chat button, and the preview beside the controls are `CallView`'s.
- A message in the background posts a notification under `meet-chat/<code>`; `call::show_chat` brings back its call with the panel showing.

## People (`call_people::Roster`)

- Kept from the call's changes (devices, streams, hands) and who it says speaks. The user first.
- Marks (`gchat_core::meet::live::Mark`): speaking, microphone off, hand up, sharing a screen.
- A shared screen is its own device in Meet, never a person: it marks whose it is.
- The user's own marks come from the window (microphone button, level from `call_audio.rs`), since the call does not report a device about itself.
- Drawn in the top bar as round pictures (`people_row`, ring and pulsing glow on whoever speaks) and on the stage as tiles while nobody shares.

## Keys

- The window root has the "Call" key context (`call::KEY_CONTEXT`) while joined.
- Each `call::Control` (microphone, audio, camera, share, hand, chat, leave) has an action and a key in `keys::call` (Meet's own key where it has one), bound through `keys.rs`'s one table.
- Click and key both go through `CallView::press`.
- The view keeps its own focus handle so the context is on the dispatch path with no field focused, and takes focus back when the chat panel closes.
- A control under the pointer is named with its key in the bar, right of the buttons.

## Audio (`call_audio.rs`)

- One Apple voice processing unit (`kAudioUnitSubType_VoiceProcessingIO`) for microphone and speaker, which lets it take the call's own sound out of the microphone.
- Playback queue starts at 40 ms and drops lag past 200 ms. Frame format: see `crates/meet/AGENTS.md`.
- Follows `Settings::call_audio` (`settings::CallAudio`: microphone and speaker by name, voice processing, automatic volume), changed in the Audio panel (`call::Control::Audio`, in the chat panel's place). A change reopens the unit (`CallView::start_audio`).
- The unit cannot switch echo cancellation and noise suppression apart: one switch for both.
- Standard / Voice Isolation / Wide Spectrum is macOS's own per-app choice in its menu bar; the panel's Microphone mode row opens it (`call_audio::show_mic_modes`).

## Screen share (`screen.rs`)

- Opens the macOS picker (macOS 14 and later; before that the Share control is absent).
- ScreenCaptureKit at 5 pictures a second, at most 1920 pixels wide, handed to the call as planar YUV (`gchat_meet::Screen`).
- The call hears of the share with its first picture (`CallView::toggle_share`), so a picker closed without a choice shares nothing.
