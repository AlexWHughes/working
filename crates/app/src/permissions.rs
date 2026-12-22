//! What macOS lets the app use, for the checklist in Settings: read here, and asked for from there.
#![allow(unsafe_code, reason = "AVFoundation authorization FFI")]

use std::sync::OnceLock;

use block2::RcBlock;
use objc2::msg_send;
use objc2::runtime::{AnyClass, AnyObject, Bool};
use objc2_foundation::NSString;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Status {
  Allowed,
  Denied,
  /// macOS has not asked the user yet.
  NotAsked,
}

#[link(name = "AVFoundation", kind = "framework")]
unsafe extern "C" {}

/// The `AVMediaType` of sound, and of pictures.
const SOUND: &str = "soun";
const VIDEO: &str = "vide";

fn status(kind: &str) -> Status {
  let Some(class) = AnyClass::get(c"AVCaptureDevice") else {
    return Status::NotAsked;
  };
  let kind = NSString::from_str(kind);
  // SAFETY: a class method taking one NSString and returning an NSInteger enum.
  let status: isize = unsafe { msg_send![class, authorizationStatusForMediaType: &*kind] };
  match status {
    3 => Status::Allowed,
    0 => Status::NotAsked,
    _ => Status::Denied,
  }
}

/// Raises the macOS prompt for one kind of media; it only shows while the status is `NotAsked`.
fn request(kind: &str) {
  let Some(class) = AnyClass::get(c"AVCaptureDevice") else {
    return;
  };
  let kind = NSString::from_str(kind);
  let ignore = RcBlock::new(|_granted: Bool| {});
  // SAFETY: a class method taking one NSString and a block of the declared shape.
  unsafe {
    let _: () = msg_send![class, requestAccessForMediaType: &*kind, completionHandler: &*ignore];
  }
}

/// Whether macOS lets the app hear the microphone.
pub fn microphone() -> Status {
  status(SOUND)
}

/// Raises the macOS prompt for the microphone; it only shows while the status is `NotAsked`.
pub fn request_microphone() {
  request(SOUND);
}

/// Whether macOS lets the app see the camera.
pub fn camera() -> Status {
  status(VIDEO)
}

/// Raises the macOS prompt for the camera; it only shows while the status is `NotAsked`.
pub fn request_camera() {
  request(VIDEO);
}

#[link(name = "CoreBluetooth", kind = "framework")]
unsafe extern "C" {}

/// `CBManagerAuthorization` as `Status`.
const fn bluetooth_status(value: isize) -> Status {
  match value {
    3 => Status::Allowed,
    0 => Status::NotAsked,
    _ => Status::Denied,
  }
}

/// Whether macOS lets the app use Bluetooth, which a passkey on another device needs.
pub fn bluetooth() -> Status {
  let Some(class) = AnyClass::get(c"CBManager") else {
    return Status::NotAsked;
  };
  // SAFETY: a class method taking no arguments and returning the `CBManagerAuthorization` integer.
  let value: isize = unsafe { msg_send![class, authorization] };
  bluetooth_status(value)
}

/// Starts a Bluetooth manager so macOS asks, while the status is `NotAsked`. The manager is kept for the process:
/// dropping it cancels the prompt.
pub fn request_bluetooth() {
  static MANAGER: OnceLock<usize> = OnceLock::new();
  if bluetooth() != Status::NotAsked {
    return;
  }
  MANAGER.get_or_init(|| {
    let Some(class) = AnyClass::get(c"CBCentralManager") else {
      return 0;
    };
    // SAFETY: `alloc` then `init` with no delegate and no queue, which uses the main queue. The object is kept.
    unsafe {
      let allocated: *mut AnyObject = msg_send![class, alloc];
      let manager: *mut AnyObject = msg_send![allocated, init];
      manager as usize
    }
  });
}
