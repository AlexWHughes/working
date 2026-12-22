//! Custom emoji pictures the demo draws in messages and reactions, served at `demo:emoji/<file>`.

/// The launch party's custom emoji: a generated 64×64 PNG, not a photograph.
pub const LAUNCH_PARTY: &[u8] = include_bytes!("emoji/launch-party.png");

/// The bytes a `demo:emoji/` URL names.
pub fn image(url: &str) -> Option<&'static [u8]> {
  match url.strip_prefix("demo:emoji/")? {
    "launch-party.png" => Some(LAUNCH_PARTY),
    _ => None,
  }
}
