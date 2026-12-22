//! Packet-at-a-time decoding on the voice playback thread.

use std::io::Cursor;
use std::num::{NonZeroU16, NonZeroU32};
use std::sync::{Arc, LazyLock};
use std::time::Duration;

use symphonia::core::codecs::CodecParameters;
use symphonia::core::codecs::audio::well_known::CODEC_ID_OPUS;
use symphonia::core::codecs::audio::{AudioDecoder, AudioDecoderOptions};
use symphonia::core::codecs::registry::CodecRegistry;
use symphonia::core::errors::Error;
use symphonia::core::formats::probe::Hint;
use symphonia::core::formats::well_known::{FORMAT_ID_ADTS, FORMAT_ID_MKV};
use symphonia::core::formats::{FormatOptions, FormatReader, SeekMode, SeekTo, Track as AudioTrack, TrackType};
use symphonia::core::io::{MediaSourceStream, MediaSourceStreamOptions};
use symphonia::core::meta::MetadataOptions;
use symphonia::core::packet::Packet;
use symphonia::core::units::{Duration as Ticks, Time, TimeBase, Timestamp};
use symphonia::default::{get_probe, register_enabled_codecs};
use symphonia_adapter_libopus::OpusDecoder;

static CODECS: LazyLock<CodecRegistry> = LazyLock::new(|| {
  let mut registry = CodecRegistry::new();
  register_enabled_codecs(&mut registry);
  registry.register_audio_decoder::<OpusDecoder>();
  registry
});

// Opus needs 80 ms of decoder history at a random access point.
const PREROLL: Duration = Duration::from_millis(80);

struct SharedBytes(Arc<Vec<u8>>);

impl AsRef<[u8]> for SharedBytes {
  fn as_ref(&self) -> &[u8] {
    &self.0
  }
}

fn probe(bytes: &Arc<Vec<u8>>) -> Result<Box<dyn FormatReader>, String> {
  let source = Cursor::new(SharedBytes(Arc::clone(bytes)));
  let stream = MediaSourceStream::new(Box::new(source), MediaSourceStreamOptions::default());
  get_probe()
    .probe(&Hint::new(), stream, FormatOptions::default(), MetadataOptions::default())
    .map_err(|err| format!("audio container: {err}"))
}

fn decoder(track: &AudioTrack) -> Result<Box<dyn AudioDecoder>, String> {
  let params = track
    .codec_params
    .as_ref()
    .and_then(CodecParameters::audio)
    .ok_or("missing audio codec")?;
  // Bound allocations driven by untrusted headers, including the decoder's initial buffer.
  if params.max_frames_per_packet.is_some_and(|n| n > 1_048_576)
    || params.channels.as_ref().is_some_and(|c| c.count() > 8)
  {
    return Err("unsupported audio packet size or channel count".into());
  }
  CODECS
    .make_audio_decoder(params, &AudioDecoderOptions::default())
    .map_err(|err| format!("audio codec: {err}"))
}

fn packet(reader: &mut dyn FormatReader, id: u32) -> Result<Option<Packet>, String> {
  loop {
    let packet = match reader.next_packet() {
      Ok(Some(packet)) => packet,
      Ok(None) => return Ok(None),
      // A live WebM capture has no segment end marker. The end of the input ends its last cluster.
      Err(Error::IoError(err))
        if err.kind() == std::io::ErrorKind::UnexpectedEof
          && reader.format_info().format == FORMAT_ID_MKV
          && reader.media_info().duration.is_none() =>
      {
        return Ok(None);
      },
      Err(err) => return Err(format!("audio packet: {err}")),
    };
    if packet.track_id == id {
      // A truncated RIFF data chunk can keep yielding empty packets at the same offset.
      if packet.data.is_empty() {
        return Err("empty audio packet".into());
      }
      return Ok(Some(packet));
    }
  }
}

fn duration(base: TimeBase, ticks: Ticks) -> Result<Duration, String> {
  let (secs, nanos) = base.calc_duration(ticks).ok_or("invalid audio duration")?.parts();
  Ok(Duration::new(secs.unsigned_abs(), nanos))
}

// Browser WebM recordings can omit both the segment duration and individual block durations.
// Walk only encoded packets, decoding at most the final pair to measure the last block.
fn measure(
  bytes: &Arc<Vec<u8>>,
  track: &AudioTrack,
  base: TimeBase,
  origin: Timestamp,
  rate: NonZeroU32,
) -> Result<Duration, String> {
  let mut reader = probe(bytes)?;
  let mut previous = None;
  let mut last = None;
  while let Some(next) = packet(reader.as_mut(), track.id)? {
    previous = last.replace(next);
  }
  let last = last.ok_or("empty audio track")?;
  if !last.dur.is_zero() {
    let end = last.pts.saturating_add(last.dur);
    return duration(base, end.max(origin).abs_delta(origin));
  }
  let mut tail = decoder(track)?;
  if let Some(prev) = previous {
    tail.decode(&prev).map_err(|err| format!("audio tail: {err}"))?;
  }
  let frames = tail.decode(&last).map_err(|err| format!("audio tail: {err}"))?.frames();
  let length = duration(
    TimeBase::from_recip(rate),
    Ticks::new(u64::try_from(frames).map_err(|_| "audio block too large")?),
  )?;
  Ok(duration(base, last.pts.max(origin).abs_delta(origin))?.saturating_add(length))
}

pub(super) struct Track {
  bytes: Arc<Vec<u8>>,
  reader: Option<Box<dyn FormatReader>>,
  decoder: Box<dyn AudioDecoder>,
  id: u32,
  base: TimeBase,
  origin: Timestamp,
  duration: Duration,
  rate: NonZeroU32,
  channels: NonZeroU16,
  seek_to: Option<Duration>,
  samples: Vec<f32>,
}

impl Track {
  pub(super) fn open(bytes: Arc<Vec<u8>>) -> Result<Self, String> {
    let reader = probe(&bytes)?;
    let track = reader.default_track(TrackType::Audio).ok_or("missing audio track")?;
    let decoder = decoder(track)?;
    let params = decoder.codec_params();
    let rate = params
      .sample_rate
      .filter(|r| (8_000..=384_000).contains(r))
      .and_then(NonZeroU32::new)
      .ok_or("unsupported audio sample rate")?;
    let channels = params
      .channels
      .as_ref()
      .and_then(|c| u16::try_from(c.count()).ok())
      .filter(|n| *n <= 8)
      .and_then(NonZeroU16::new)
      .ok_or("unsupported audio channel count")?;
    let base = track.time_base.unwrap_or_else(|| TimeBase::from_recip(rate));
    // Ogg granule positions include OpusHead pre-skip. The adapter removes those samples.
    let delay = if params.codec == CODEC_ID_OPUS {
      track.delay.unwrap_or(0)
    } else {
      0
    };
    let origin = track
      .start_ts
      .max(Timestamp::ZERO)
      .saturating_add(Ticks::from(u64::from(delay)));
    let media = reader.media_info();
    let length = if reader.format_info().format == FORMAT_ID_ADTS {
      // The ADTS reader only estimates duration from sampled bitrates.
      measure(&bytes, track, base, origin, rate)?
    } else if let Some(ticks) = track.duration.filter(|ticks| !ticks.is_zero()) {
      duration(base, ticks.saturating_sub(Ticks::from(u64::from(delay))))?
    } else if let Some((tb, ticks)) = media.time_base.zip(media.duration).filter(|(_, ticks)| !ticks.is_zero()) {
      duration(tb, ticks)?
    } else {
      measure(&bytes, track, base, origin, rate)?
    };
    if length.is_zero() {
      return Err("empty audio track".into());
    }
    Ok(Self {
      bytes,
      id: track.id,
      reader: Some(reader),
      decoder,
      base,
      origin,
      duration: length,
      rate,
      channels,
      seek_to: None,
      samples: Vec::new(),
    })
  }

  pub(super) const fn duration(&self) -> Duration {
    self.duration
  }

  pub(super) const fn channels(&self) -> NonZeroU16 {
    self.channels
  }

  pub(super) const fn sample_rate(&self) -> NonZeroU32 {
    self.rate
  }

  pub(super) fn seek(&mut self, position: Duration) -> Result<(), String> {
    if position >= self.duration {
      self.reader = None;
      return Ok(());
    }
    let time = Time::try_from_nanos_u128(position.saturating_sub(PREROLL).as_nanos()).ok_or("invalid seek time")?;
    let offset = self.base.calc_timestamp(time).ok_or("invalid seek position")?;
    let ts = Timestamp::new(self.origin.get().saturating_add(offset.get()));
    let to = SeekTo::Timestamp { ts, track_id: self.id };
    let mut reader = match self.reader.take() {
      Some(reader) => reader,
      None => probe(&self.bytes)?,
    };
    let actual = match reader.seek(SeekMode::Accurate, to) {
      Ok(hit) if hit.actual_ts <= ts => hit.actual_ts,
      // WebM without cues can only advance. Reopen the shared bytes for backward seeks.
      _ => {
        reader = probe(&self.bytes)?;
        self.origin
      },
    };
    if actual <= self.origin && self.decoder.codec_params().codec == CODEC_ID_OPUS {
      // The adapter's reset clears the predictor but does not restore the initial pre-skip.
      self.decoder = decoder(reader.default_track(TrackType::Audio).ok_or("missing audio track")?)?;
    } else {
      self.decoder.reset();
    }
    self.reader = Some(reader);
    self.seek_to = Some(position);
    Ok(())
  }

  pub(super) fn next(&mut self) -> Result<&[f32], String> {
    let Some(reader) = self.reader.as_deref_mut() else {
      return Ok(&[]);
    };
    while let Some(packet) = packet(reader, self.id)? {
      let skip = if let Some(target) = self.seek_to {
        let start = packet.pts.saturating_add(packet.trim_start).max(self.origin);
        let elapsed = duration(self.base, start.abs_delta(self.origin))?;
        let delta = target.saturating_sub(elapsed);
        if delta.saturating_sub(PREROLL) > duration(self.base, packet.dur)? {
          continue;
        }
        let frames = (delta.as_nanos() * u128::from(self.rate.get()) + 500_000_000) / 1_000_000_000;
        usize::try_from(frames).map_err(|_| "invalid seek frame")?
      } else {
        0
      };
      let audio = self.decoder.decode(&packet).map_err(|err| format!("audio decode: {err}"))?;
      if audio.spec().rate() != self.rate.get() || audio.spec().channels().count() != usize::from(self.channels.get()) {
        return Err("audio format changed during playback".into());
      }
      if skip < audio.frames() {
        self.seek_to = None;
        audio.slice(skip..).copy_to_vec_interleaved(&mut self.samples);
        return Ok(&self.samples);
      }
    }
    // A replay or a seek during the final output buffer starts with a fresh container cursor.
    self.reader = None;
    Ok(&[])
  }
}

#[cfg(test)]
mod tests {
  use super::*;

  #[test]
  fn stereo_seek_trims_whole_frames_and_can_rewind_from_eof() -> Result<(), String> {
    // Four stereo frames of signed 16-bit PCM at 8 kHz.
    let wav = b"RIFF\x34\0\0\0WAVEfmt \x10\0\0\0\x01\0\x02\0\x40\x1f\0\0\0\x7d\0\0\x04\0\x10\0\
                data\x10\0\0\0\0\0\0\0\0\x20\0\xe0\0\x40\0\xc0\0\x60\0\xa0";
    let mut track = Track::open(Arc::new(wav.to_vec()))?;
    assert_eq!(track.duration(), Duration::from_micros(500));
    track.seek(Duration::from_micros(250))?;
    assert_eq!(track.next()?, &[0.5, -0.5, 0.75, -0.75]);
    let eof: &[f32] = &[];
    assert_eq!(track.next()?, eof);
    track.seek(Duration::ZERO)?;
    assert_eq!(track.next()?, &[0.0, 0.0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75]);
    track.seek(track.duration())?;
    assert_eq!(track.next()?, eof);
    Ok(())
  }

  #[test]
  fn rejects_truncated_audio_header() {
    assert!(Track::open(Arc::new(b"RIFF\x34\0\0\0WAVEfmt ".to_vec())).is_err());
  }
}
