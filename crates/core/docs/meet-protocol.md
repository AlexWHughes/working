# Meet protocol (`src/meet/`)

Neither the Chat API nor a documented one: `Room` makes the calls Meet's own page makes during a call, read from recorded calls.

## RPCs

- `https://meet.google.com/$rpc/google.rtc.meetings.v1.<Service>/<Method>`, protobuf with no schema: `meet::wire` reads and writes by field number. There is no `.proto` to edit.
- Signed with `SAPISIDHASH` (origin `https://meet.google.com`) plus the page's browser key.
- `x-goog-meeting-token`: a token of the meeting, held in the page's data (`bootstrap`); every answer may replace it.
- Never log the token or a refusal's body.

## Media session captures

| File | Is |
|---|---|
| `media_session.bin` | `CreateMediaSession` as the page sent it, for a person's device |
| `media_session_share.bin` | the same, for the second device a shared screen is |

- Only the fingerprint and ICE credentials are replaced, with values of the same length (`ice_credentials`).

## Data channels

- What they carry is `meet::frames`; its module text lists the channels.
- `frames::changes` reads who is in the call, their streams, hands, and chat from the sync answer, `dcrpc` answers, and `collections` alike.

## Split with `crates/meet`

- WebRTC and codecs live in `crates/meet`. That is why `Room` takes an `Offer` and gives a `MediaSession` rather than connecting.
