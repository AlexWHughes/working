#!/usr/bin/env bash
# Builds libvpx (the VP8 and VP9 codec of a call's shared screen) as a static library for Apple silicon
# and prints the variables a cargo build takes it through:
#
#   eval "$(./scripts/libvpx.sh)"
#   cargo build --release -p working --target aarch64-apple-darwin
#
# Homebrew's libvpx targets the runner's macOS. Local builds and the gate use it, but releases need macOS 13.
set -euo pipefail

version="1.17.0"
sha256="1020f184046187baa2985dbde38e0691f49c44088bca7a1842b0236c6081dc0a"

# The oldest macOS the app runs on (LSMinimumSystemVersion); darwin22 is its name in libvpx's targets.
oldest="13.0"
platform="arm64-darwin22-gcc"

root="$(cd "$(dirname "$0")/.." && pwd)"
prefix="$root/target/libvpx/aarch64-apple-darwin"
stamp="$prefix/.built-$version"

if [[ ! -f "$stamp" ]]; then
  work="$(mktemp -d)"
  trap 'rm -rf "$work"' EXIT
  archive="$work/libvpx.tar.gz"
  curl -fsSL -o "$archive" "https://github.com/webmproject/libvpx/archive/refs/tags/v$version.tar.gz"
  echo "$sha256  $archive" | shasum -a 256 -c - >&2
  tar -xzf "$archive" -C "$work"
  rm -rf "$prefix"
  (
    cd "$work/libvpx-$version"
    ./configure \
      --target="$platform" \
      --prefix="$prefix" \
      --enable-static --disable-shared \
      --enable-vp8 --enable-vp9 \
      --extra-cflags="-mmacosx-version-min=$oldest" \
      --extra-cxxflags="-mmacosx-version-min=$oldest" \
      --disable-examples --disable-tools --disable-docs --disable-unit-tests
    make -j"$(sysctl -n hw.ncpu)"
    make install
  ) >&2
  touch "$stamp"
fi

echo "export VPX_LIB_DIR='$prefix/lib'"
echo "export VPX_INCLUDE_DIR='$prefix/include'"
echo "export VPX_VERSION='$version'"
echo "export VPX_STATIC=1"
