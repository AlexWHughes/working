# Meet protocol (`src/meet/`)

Neither the Chat API nor a documented one: `Room` makes the calls Meet's own page makes during a call, read from recorded calls.

## RPCs

- `https://meet.google.com/$rpc/google.rtc.meetings.v1.<Service>/<Method>`, protobuf with no schema: `meet::wire` reads and writes by field number. There is no `.proto` to edit.
- Signed with `SAPISIDHASH` (origin `https://meet.google.com`) plus the page's browser key.
- `x-goog-meeting-token`: a token of the meeting, held in the page's data (`bootstrap`); every answer may replace it.
- Never log the token or a refusal's body.

## Gemini's notes

- A session of notes is `call_info` field 29 of the meeting (`MeetingSpaceService/UpdateMeetingSpace`), named `spaces/<id>/smartNotes/<uuid>`. Its state is `{2: {1: state}}`: 1 asked for, 2 being taken, 3 over.
- Start: `{1: {1: space, 6: {29: {2: {1: 1}, 3: 1}}}, 2: {1: "call_info.smart_notes_session_info"}, 3: <12 letters of the request's own>}`. The answer is the whole meeting, with the session's name.
- Stop: the session's name and state 3, under the mask `call_info.smart_notes_session_info.session_state_info.session_state`.
- The transcript is a session of the same shape on field 17 (`call_info.transcription_session_info`, `spaces/<id>/transcriptions/<uuid>`), without the start's `3: 1`. The page starts it right after the notes when "Also start transcription" is ticked, and stops both at once.
- An answer may still call the other session by its state before the change. The app stops the transcript first and the notes last, so the last answer is the one that says both are over.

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
