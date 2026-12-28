#!/usr/bin/env bash
# Builds the signed, notarized release into target/dist. Run by .github/workflows/publish.yml.
#
# Needs: WORKING_SIGNING_IDENTITY (Developer ID Application identity in the keychain), APPLE_API_KEY,
# APPLE_API_ISSUER, APPLE_API_KEY_PATH (App Store Connect key for notarytool), and
# CARGO_PACKAGER_SIGN_PRIVATE_KEY / CARGO_PACKAGER_SIGN_PRIVATE_KEY_PASSWORD (minisign key for the updater).
#
# Pass the prebuilt Apple silicon binary as the first argument, or omit it to build here.
#
# Output, for version X:
#   Working_X_arm64.dmg              signed, notarized, stapled; what people and Homebrew install
#   Working_X_arm64.app.tar.gz(.sig) the bundle the in-app updater downloads, with its minisign signature
set -euo pipefail
cd "$(dirname "$0")/.."

: "${WORKING_SIGNING_IDENTITY:?}" "${APPLE_API_KEY:?}" "${APPLE_API_ISSUER:?}" "${APPLE_API_KEY_PATH:?}"
: "${CARGO_PACKAGER_SIGN_PRIVATE_KEY:?}" "${CARGO_PACKAGER_SIGN_PRIVATE_KEY_PASSWORD:?}"

version="$(sed -n 's/^version = "\(.*\)"/\1/p' Cargo.toml | head -1)"
dist="target/dist"
rm -rf "$dist"
mkdir -p "$dist"

binary="${1:-}"
if [[ -z "$binary" ]]; then
  vpx="$(./scripts/libvpx.sh)"
  eval "$vpx"
  WORKING_UPDATES=1 MACOSX_DEPLOYMENT_TARGET=13.0 cargo build --release --locked -p working --target aarch64-apple-darwin
  binary="target/aarch64-apple-darwin/release/working"
fi

WORKING_BINARY="$binary" ./scripts/bundle.sh
app="target/release/Working.app"

# One notarization: Apple's ticket for the dmg also covers the signed app inside it, so the app staples from the
# same submission.
dmg="$dist/Working_${version}_arm64.dmg"
stage="$(mktemp -d)"
cp -R "$app" "$stage/"
ln -s /Applications "$stage/Applications"
hdiutil create -volname Working -srcfolder "$stage" -fs HFS+ -format UDZO -ov "$dmg"
rm -rf "$stage"
codesign --force --timestamp --sign "$WORKING_SIGNING_IDENTITY" "$dmg"
xcrun notarytool submit "$dmg" --key "$APPLE_API_KEY_PATH" --key-id "$APPLE_API_KEY" \
  --issuer "$APPLE_API_ISSUER" --wait --timeout 30m
xcrun stapler staple "$dmg"
xcrun stapler staple "$app"

tarball="$dist/Working_${version}_arm64.app.tar.gz"
tar -C target/release -czf "$tarball" Working.app
cargo packager signer sign "$tarball"

ls -l "$dist"
