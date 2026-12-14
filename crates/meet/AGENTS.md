# crates/meet

`gchat-meet`: the media side of a Google Meet call without Meet's page. WebRTC, Opus, and VP8/VP9 live here; the calls Meet's page makes and the frames of its data channels are `gchat_core::meet`. No GPUI types, no devices: the caller feeds the microphone and the screen in and plays and draws what comes out.

## Conventions

- macOS only for now: the crate is empty elsewhere (`#![cfg(target_os = "macos")]` and target-specific dependencies), where meetings open in the browser.
- `Call::join` runs a call on its own Tokio runtime and thread. Sound and pictures go through bounded channels and are dropped when their reader is late: a call never waits for its window. Formats are in the types (`voice::FRAME`, `Picture`, `Screen`).

### Links and sections

- A person is one device on one connection (`call::Link`). A shared screen is a second device of the same person on a second connection, with a token of its own (`Room::second`).
- A link's sections are added in the page's order, because Meet tells a stream by its section: the voice it sends, the picture it sends (a person's camera, a share's screen), three voices to receive, then `PICTURES` pictures to receive.
- A person's camera rides on the first device's own connection and is told of the first time it goes on (`Running::camera`). A share's voice section stays silent.

### Receiving

- Meet's servers never send a session description: `MediaSession::answer` writes it.
- A watched picture comes under its sender's own SSRC, so watching one renegotiates the connection with that SSRC in the answer (`call::watch`).
- The call watches up to `PICTURES` at once: other people's shared screens, newest first, then their cameras.
- Each watched picture keeps its own receiving video section while it is watched (`Shared::slots`): moving a picture to another section makes its stream start over.
- Meet mixes voices into three streams (SSRC 6666 and up) and names the speakers in each packet's contributing sources, with the loudness extension: that is who speaks (`call::hear`).
- `voice::Player` is the jitter buffer: it rebuilds a missing packet from the next one's error correction or lets the decoder guess, and skips ahead when far behind (thresholds are constants in `voice.rs`). Its counts tell what it did.
- `picture::Assembler` puts a stream's packets back into frames; after a lost frame nothing is shown until a whole picture comes, which `call::view` asks for.

### Build and demo

- libvpx is linked into the binary (`VPX_STATIC=1` in `.cargo/config.toml`). Local builds and the gate take Homebrew's (`brew install libvpx`).
- Release builds make their own libvpx for each target and macOS 13 (`scripts/libvpx.sh`), since Homebrew's is the build machine's architecture and macOS only. libopus is built from source by the `opus` crate.
- `Call::demo` (`demo.rs`) is the made-up call of `WORKING_DEMO=1`: invented people who speak in turn, write in the chat, and share a drawn screen, with no network and no sound. It answers every order a real call takes; a new order needs a demo answer too.
- `examples/call.rs` joins a meeting for real with the saved session and prints counts and shapes: never names, message text, or tokens.
