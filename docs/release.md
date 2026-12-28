# Releasing Working

How a release is built, signed, and published, and how the app updates itself. The rules every release follows (`just release`, the changelog section, commit subjects) are in [AGENTS.md](../AGENTS.md#release).

## Cutting a release

- `just release <version>` checks for a clean `main`, bumps `[workspace.package].version`, commits `chore(release): v<version>`, tags `v<version>`, and pushes.
- A version with a `-` (`0.0.7-rc1`) makes a draft prerelease to test by hand.
- A stable version needs its `CHANGELOG.md` section first, or `just release` refuses.

## The publish workflow

`.github/workflows/publish.yml` runs on every `v*` tag.

- One release runs at a time: a newer tag cancels an older run.
- Every OS builds with `WORKING_UPDATES=1`, which turns the self-updater on. Only release builds have it.

### Per-OS builds

| OS | Runners | Script | Assets |
|---|---|---|---|
| macOS | `macos-26` | `scripts/release.sh` | `Working_<v>_arm64.dmg`, `Working_<v>_arm64.app.tar.gz` and its `.sig` |
| Linux | `ubuntu-24.04`, `ubuntu-24.04-arm` | `scripts/package-linux.sh` | `Working_<v>_{x86_64,aarch64}.AppImage` and their `.sig` |
| Windows | `windows-latest`, `windows-11-arm` | `scripts/package-windows.ps1` | `Working_<v>_{x64,arm64}-setup.exe` and its `.sig` |

### macOS

- Working runs on Macs with Apple silicon and macOS 13 or newer. The workflow builds the app for `aarch64-apple-darwin` with a matching libvpx (`scripts/libvpx.sh`).
- `scripts/release.sh` bundles the binary and signs the app with Developer ID, with the hardened runtime and `crates/app/assets/Working.entitlements`.
- It notarizes the dmg once and staples the ticket to the dmg and to the app.

### Linux

- The AppImage carries the binary (with the emoji font inside), the emoji font's license, the desktop entry, and the icon. Nothing else.
- GTK 3, WebKitGTK 4.1, and libsoup 3 come from the system.
- The runner's Ubuntu sets the oldest glibc the AppImage runs on.

### Windows

- The installer is a per-user NSIS installer.
- The installer and the exe are not Authenticode-signed, so SmartScreen warns before the installer runs.

### The publish job

The `publish` job runs on Linux after every build finishes. It:

1. Writes `latest.json` with one `{os}-{arch}` key per supported target and the signature of its update file. The only macOS key is `macos-aarch64`. A missing or empty `.sig` fails the run.
2. Writes the release notes with `scripts/release_notes.py`: the conventional commits since the latest published release, grouped in release-notes categories.
3. Creates the release, as a draft first, with every asset.
4. Publishes a stable tag as the latest release. A tag with a `-` stays a draft prerelease.

## Homebrew

- Stable releases then run `.github/workflows/homebrew.yml`, called from `publish.yml` in the same run.
- It writes only `Casks/working.rb` in the shared `felipefdl/homebrew-tap`, with the deploy key `HOMEBREW_TAP_DEPLOY_KEY`.
- It is called, not triggered by the release event, because a release published with the workflow token triggers no other workflow.
- For a release that is already published, run it by hand (`workflow_dispatch`) with the tag.

## Secrets

| Secret | Used for |
|---|---|
| `APPLE_CERTIFICATE` | Developer ID certificate (base64 p12) |
| `APPLE_CERTIFICATE_PASSWORD` | the certificate's password |
| `APPLE_SIGNING_IDENTITY` | the signing identity name |
| `APPLE_API_KEY` | App Store Connect API key ID, for notarization |
| `APPLE_API_ISSUER` | App Store Connect issuer ID |
| `APPLE_API_KEY_CONTENT` | App Store Connect API key file |
| `PACKAGER_SIGN_PRIVATE_KEY` | minisign key that signs update files (`.sig`) |
| `PACKAGER_SIGN_PRIVATE_KEY_PASSWORD` | that key's password |
| `HOMEBREW_TAP_DEPLOY_KEY` | deploy key for `felipefdl/homebrew-tap` |

The minisign public key in `crates/app/src/updater/` must match `PACKAGER_SIGN_PRIVATE_KEY`, or no update verifies.

## Self-update

The updater lives in `crates/app/src/updater/`: the shared loop and its card in `mod.rs`, then one file per OS.

- There is no setting. Only builds made with `WORKING_UPDATES=1` check for updates.
- It downloads the `.app.tar.gz` on macOS, the raw `.AppImage` on Linux, or the `-setup.exe` on Windows.

| OS | How it updates |
|---|---|
| macOS | replaces the app bundle |
| Linux | writes the new AppImage over `$APPIMAGE`, then relaunches it |
| Windows | runs the downloaded installer at Restart, with `/P /R /NS` |

### Linux

- Only an AppImage updates itself, and only when its folder is writable. Otherwise it downloads nothing and logs why, once per run.
- The relaunch closes every inherited descriptor, so the old image's mount goes away. See "Relaunching the AppImage after an update" in [workarounds.md](workarounds.md).

### Windows

- `/NS` keeps a Desktop shortcut the user deleted from coming back.
- The installer is written to `%LOCALAPPDATA%\dev.felipefdl.working\updates`, which the next launch empties. See "Where the Windows update installer is written" in [workarounds.md](workarounds.md).
