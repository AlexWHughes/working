//! One audio output for all inline recordings. Only the selected attachment is fetched. Its playback outlives
//! a virtualized message row, but not a change of conversation or email thread.

mod controls;
mod decode;
mod playback;

use std::time::Duration;

use gchat_core::{Attachment, Core};
use gpui_kit::*;
use playback::{Control, Event, Request};

use crate::store::Store;
use crate::theme::Tone;

struct Voice(Entity<Player>);

impl Global for Voice {}

pub fn init(store: &Entity<Store>, cx: &mut App) {
  let mut view = store.read(cx).view.clone();
  let mut thread = store.read(cx).mail.open.clone();
  let player = cx.new(|cx| Player {
    core: store.read(cx).core.clone(),
    worker: None,
    current: None,
    _navigation: cx.observe(store, move |player: &mut Player, store, cx| {
      let store = store.read(cx);
      if view != store.view || thread != store.mail.open {
        view.clone_from(&store.view);
        thread.clone_from(&store.mail.open);
        player.stop(cx);
      }
    }),
  });
  cx.set_global(Voice(player));
}

pub fn stop(cx: &mut App) {
  cx.global::<Voice>().0.clone().update(cx, Player::stop);
}

pub fn player(id: ElementId, att: Attachment, bubble: Tone) -> AnyElement {
  controls::Recording { id, att, bubble }.into_any_element()
}

#[derive(Clone, Copy, Default, PartialEq, Eq)]
enum Speed {
  #[default]
  Normal,
  Faster,
  Double,
}

impl Speed {
  const fn next(self) -> Self {
    match self {
      Self::Normal => Self::Faster,
      Self::Faster => Self::Double,
      Self::Double => Self::Normal,
    }
  }

  const fn rate(self) -> f32 {
    match self {
      Self::Normal => 1.,
      Self::Faster => 1.5,
      Self::Double => 2.,
    }
  }
}

#[derive(Clone, Copy, Default, PartialEq, Eq)]
enum State {
  #[default]
  Idle,
  Loading,
  Playing,
  Paused,
  Failed,
}

#[derive(Default, Clone, Copy)]
struct Progress {
  state: State,
  speed: Speed,
  position: Duration,
  duration: Duration,
}

impl Progress {
  const fn fraction(self) -> f32 {
    if self.duration.is_zero() {
      0.
    } else {
      self.position.div_duration_f32(self.duration).min(1.)
    }
  }
}

struct Session {
  id: ElementId,
  progress: Progress,
  // Dropping both ends cancels a pending fetch and wakes the worker even when paused. Late events have no receiver.
  commands: flume::Sender<Control>,
  _events: Task<()>,
}

struct Player {
  core: Core,
  worker: Option<flume::Sender<Request>>,
  current: Option<Session>,
  _navigation: Subscription,
}

impl Player {
  fn stop(&mut self, cx: &mut Context<Self>) {
    if self.current.take().is_some() {
      cx.notify();
    }
  }

  fn worker(&mut self) -> std::io::Result<flume::Sender<Request>> {
    if let Some(worker) = &self.worker {
      return Ok(worker.clone());
    }
    let (sender, requests) = flume::unbounded();
    std::thread::Builder::new()
      .name("voice".into())
      .spawn(move || playback::run(requests))?;
    self.worker = Some(sender.clone());
    Ok(sender)
  }

  fn toggle(&mut self, id: &ElementId, url: &str, progress: Progress, cx: &mut Context<Self>) {
    if let Some(session) = self.current.as_mut().filter(|session| session.id == *id) {
      match session.progress.state {
        State::Loading => return self.stop(cx),
        State::Playing | State::Paused => {
          let pause = session.progress.state == State::Playing;
          session.progress.state = if pause { State::Paused } else { State::Playing };
          let _ = session.commands.send(Control::Paused(pause));
          cx.notify();
          return;
        },
        State::Idle | State::Failed => {},
      }
    }
    self.current = None;
    let worker = self.worker();
    let (commands, controls) = flume::unbounded();
    let (events, receiver) = flume::unbounded();
    let (core, url) = (self.core.clone(), url.to_owned());
    let speed = progress.speed.rate();
    let start = progress.fraction();
    let task = cx.spawn(async move |this, cx| {
      if let Ok(worker) = worker
        && let Ok(bytes) = core.fetch(url).await
        && worker.send(Request { bytes, speed, start, controls, events }).is_ok()
      {
        while let Ok(event) = receiver.recv_async().await {
          let finished = !matches!(event, Event::Progress { .. });
          if this.update(cx, |player, cx| player.apply(event, cx)).is_err() || finished {
            return;
          }
        }
      }
      let _ = this.update(cx, |player, cx| player.apply(Event::Failed, cx));
    });
    self.current = Some(Session {
      id: id.clone(),
      progress: Progress { state: State::Loading, ..progress },
      commands,
      _events: task,
    });
    cx.notify();
  }

  fn apply(&mut self, event: Event, cx: &mut Context<Self>) {
    let Some(session) = self.current.as_mut() else {
      return;
    };
    let progress = &mut session.progress;
    match event {
      Event::Progress { position, duration } => {
        if progress.state == State::Loading {
          progress.state = State::Playing;
        }
        progress.position = position;
        progress.duration = duration;
      },
      Event::Ended => {
        progress.position = Duration::ZERO;
        progress.state = State::Idle;
      },
      Event::Failed => progress.state = State::Failed,
    }
    cx.notify();
  }

  fn change(&mut self, id: &ElementId, progress: Progress, command: Control, cx: &mut Context<Self>) {
    if let Some(session) = self.current.as_mut().filter(|session| session.id == *id) {
      session.progress.position = progress.position;
      session.progress.speed = progress.speed;
      let _ = session.commands.send(command);
      cx.notify();
    }
  }
}
