use std::collections::VecDeque;
use std::sync::Arc;
use std::time::Duration;

use flume::{Receiver, Selector, Sender};
use rodio::{DeviceSinkBuilder, MixerDeviceSink, Player, Source, buffer::SamplesBuffer, source::Zero};
use wsola::TimeStretch;

use super::decode::Track;

pub(super) struct Request {
  pub(super) bytes: Arc<Vec<u8>>,
  pub(super) speed: f32,
  pub(super) start: f32,
  pub(super) controls: Receiver<Control>,
  pub(super) events: Sender<Event>,
}

pub(super) enum Control {
  Paused(bool),
  Seek(f32),
  Speed(f32),
}

pub(super) enum Event {
  Progress { position: Duration, duration: Duration },
  Ended,
  Failed,
}

const TICK: Duration = Duration::from_millis(100);
const LOOKAHEAD: Duration = Duration::from_millis(250);

// The view drops the old control sender before queuing another recording. This
// wakes even a paused player and marks any requests still in transit as stale.
pub(super) fn run(requests: Receiver<Request>) {
  for request in requests {
    if request.live()
      && let Err(error) = request.play()
      && request.live()
    {
      tracing::warn!(%error, "voice playback failed");
      let _ = request.events.send(Event::Failed);
    }
  }
}

impl Request {
  fn live(&self) -> bool {
    !self.controls.is_disconnected() && !self.events.is_disconnected()
  }

  fn play(&self) -> Result<(), String> {
    let mut track = Track::open(Arc::clone(&self.bytes))?;
    let duration = track.duration();
    let position = at_fraction(duration, self.start)?;
    if !position.is_zero() && position < duration {
      track.seek(position)?;
    }
    if !self.live() {
      return Ok(());
    }
    let (failed, errors) = flume::bounded(1);
    let mut device = DeviceSinkBuilder::from_default_device()
      .and_then(|builder| {
        builder
          .with_error_callback(move |_| {
            let _ = failed.try_send(());
          })
          .open_sink_or_fallback()
      })
      .map_err(|error| error.to_string())?;
    device.log_on_drop(false);

    let mut speed = self.speed;
    let mut paused = false;
    let mut output = Output::new(&device, &track, speed, position)?;
    let mut control = None;
    let mut report = true;
    while self.live() {
      let mut position = output.position(duration);
      let mut restart = false;
      for change in control.take().into_iter().chain(self.controls.try_iter()) {
        match change {
          Control::Paused(value) => paused = value,
          Control::Seek(fraction) => {
            position = at_fraction(duration, fraction)?;
            restart = true;
          },
          Control::Speed(value) => {
            speed = value;
            restart = true;
          },
        }
        report = true;
      }
      if restart {
        // Player::clear blocks until the callback runs, which may never happen
        // on device loss. Dropping a player stops it without waiting for the OS.
        drop(output);
        if position < duration {
          track.seek(position)?;
        }
        output = Output::new(&device, &track, speed, position)?;
      }
      if paused {
        output.player.pause();
      } else {
        output.player.play();
      }
      if (report || self.events.is_empty()) && self.events.send(Event::Progress { position, duration }).is_err() {
        return Ok(());
      }
      report = false;
      if !paused {
        while output.needs_audio() && self.live() && self.controls.is_empty() && errors.is_empty() {
          output.append(&mut track)?;
        }
        if output.eof && output.player.empty() && errors.is_empty() && self.controls.is_empty() {
          let _ = self.events.send(Event::Ended);
          return Ok(());
        }
      }
      let wait = Selector::new()
        .recv(&self.controls, |message| Ok(message.ok()))
        .recv(&errors, |_| Err("voice output device lost".to_owned()));
      control = if paused {
        wait.wait()
      } else {
        wait.wait_timeout(TICK).unwrap_or(Ok(None))
      }?;
    }
    Ok(())
  }
}

fn at_fraction(duration: Duration, fraction: f32) -> Result<Duration, String> {
  if !fraction.is_finite() {
    return Err("invalid voice position".to_owned());
  }
  Ok(duration.mul_f64(f64::from(fraction.clamp(0.0, 1.0))))
}

struct Output {
  player: Player,
  stretch: Option<TimeStretch>,
  // Rodio reports time within the current source. Keep the lengths of the
  // outstanding buffers so the clock follows played samples, not decoding.
  queued: VecDeque<Duration>,
  elapsed: Duration,
  eof: bool,
}

impl Output {
  fn new(device: &MixerDeviceSink, track: &Track, speed: f32, position: Duration) -> Result<Self, String> {
    let stretch = match speed {
      1.0 => None,
      1.5 | 2.0 => {
        let mut stretch = TimeStretch::new(track.sample_rate(), track.channels()).map_err(|error| error.to_string())?;
        stretch.set_tempo(speed);
        Some(stretch)
      },
      _ => return Err("invalid voice speed".to_owned()),
    };
    Ok(Self {
      player: Player::connect_new(device.mixer()),
      stretch,
      queued: VecDeque::new(),
      elapsed: position,
      eof: position >= track.duration(),
    })
  }

  fn position(&mut self, duration: Duration) -> Duration {
    let count = self.player.len();
    let speed = self.stretch.as_ref().map_or(1.0, |stretch| f64::from(stretch.tempo()));
    while self.queued.len() > count
      && let Some(played) = self.queued.pop_front()
    {
      self.elapsed = self.elapsed.saturating_add(played.mul_f64(speed));
    }
    let current = self
      .queued
      .front()
      .map_or(Duration::ZERO, |&length| self.player.get_pos().min(length));
    self.elapsed.saturating_add(current.mul_f64(speed)).min(duration)
  }

  fn needs_audio(&self) -> bool {
    // The front buffer may already be on its last frame.
    !self.eof && self.queued.iter().skip(1).sum::<Duration>() < LOOKAHEAD
  }

  fn append(&mut self, track: &mut Track) -> Result<(), String> {
    let samples = match &mut self.stretch {
      None => plain(track)?,
      Some(stretch) => faster(track, stretch)?,
    };
    if samples.is_empty() {
      // The mixer consumes the final buffer before the device plays it. Let it
      // drain before closing the stream, without advancing the media clock.
      self
        .player
        .append(Zero::new(track.channels(), track.sample_rate()).take_duration(TICK));
      self.queued.push_back(Duration::ZERO);
      self.eof = true;
    } else {
      self.enqueue(SamplesBuffer::new(track.channels(), track.sample_rate(), samples))?;
    }
    Ok(())
  }

  fn enqueue(&mut self, source: SamplesBuffer) -> Result<(), String> {
    self
      .queued
      .push_back(source.total_duration().ok_or("unknown PCM buffer length")?);
    self.player.append(source);
    Ok(())
  }
}

// Batch small codec packets so queue length and callback work stay bounded
// even for recordings with very short packets.
fn plain(track: &mut Track) -> Result<Vec<f32>, String> {
  let frames = usize::try_from(track.sample_rate().get() / 20).map_err(|_| "unsupported voice sample rate")?;
  let target = frames * usize::from(track.channels().get());
  let mut samples = Vec::with_capacity(target);
  while samples.len() < target {
    let packet = track.next()?;
    if packet.is_empty() {
      break;
    }
    samples.extend_from_slice(packet);
  }
  Ok(samples)
}

fn faster(track: &mut Track, stretch: &mut TimeStretch) -> Result<Vec<f32>, String> {
  let mut samples = vec![0.0; 4 * stretch.min_output_buff_size()];
  let mut eof = stretch.is_draining();
  loop {
    match stretch.pull(&mut samples) {
      Ok(written) => {
        samples.truncate(written);
        return Ok(samples);
      },
      Err(wsola::Error::NotEnoughInput) if eof => return Ok(Vec::new()),
      Err(wsola::Error::NotEnoughInput) => {
        let input = track.next()?;
        if input.is_empty() {
          // WSOLA needs one full window to prime, even on a seek into the
          // final few milliseconds. Pad a short first window with silence.
          let buffered = stretch.buffered() * usize::from(track.channels().get());
          let window = 2 * stretch.min_output_buff_size();
          if buffered > 0 && buffered < window {
            stretch.push(samples.split_at(window - buffered).0);
          }
          stretch.set_draining();
          eof = true;
        } else {
          stretch.push(input);
        }
      },
      Err(error) => return Err(error.to_string()),
    }
  }
}

#[cfg(test)]
mod tests {
  use std::num::{NonZeroU16, NonZeroU32};

  use super::*;

  #[test]
  fn progress_after_seeking_counts_played_audio_at_the_selected_tempo() -> Result<(), String> {
    let channels = NonZeroU16::MIN;
    let rate = NonZeroU32::new(8_000).ok_or("invalid rate")?;
    let mut stretch = TimeStretch::new(rate, channels).map_err(|error| error.to_string())?;
    stretch.set_tempo(2.0);
    let (player, mut audio) = Player::new();
    let mut output = Output {
      player,
      stretch: Some(stretch),
      queued: VecDeque::new(),
      elapsed: Duration::from_secs(1),
      eof: false,
    };
    for _ in 0..2 {
      output.enqueue(SamplesBuffer::new(channels, rate, vec![0.0; 800]))?;
    }
    let duration = Duration::from_secs(3);
    assert_eq!(output.position(duration), Duration::from_secs(1));
    // 150 ms spans two buffers. Rodio refreshes its position every 5 ms.
    assert_eq!(audio.by_ref().take(1_200).count(), 1_200);
    assert!((1_290..=1_300).contains(&output.position(duration).as_millis()));
    Ok(())
  }
}
