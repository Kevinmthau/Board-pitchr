# Pitchr

Board Web SDK game based on the Pitchr vignette spec. Two players act as
movie executives, stamp green or red inkpads, review movie pitches against
changing Hot and Not trends, and compare final box office totals.

## Gameplay

- Stamp a player's Start pad to ready that side, or use Start Now in browser
  preview.
- During the round, stamp Green then the pitch card to approve it, or stamp
  Red then the pitch card to pass.
- Approved pitches are evaluated against the active Hots and Nots, with
  delayed phone notifications showing money and rating.
- Trend changes are queued by time and only apply when that player's next
  pitch appears.
- After 60 seconds, the results screen shows total profit, average rating,
  biggest hit, and biggest flop for each player.

## Layout

- `web/`: Vite + TypeScript web game source copied from the SDK example.
- `android/`: Android harness project with this game's package identity.
- `vendor/`: Local Board Web SDK npm tarball used by `web/package.json`.
- `scripts/build_android.sh`: Builds web + Android, copies the debug APK,
  and can install/launch with `bdb`.

## Identity

- Android package/application id: `com.harrishill.pitchr`
- Android display label: `Pitchr`
- Board app id: `pitchr`
- APK output path: `Builds/Android/pitchr-debug.apk`
- Current model path: `android/app/src/main/assets/model.tflite`

Android treats the package/application id as the install identity. The display
label is only the name shown to users.

## Build

```bash
./scripts/build_android.sh
```

The script builds `web/dist`, runs the Android wrapper build, and copies the
debug APK to `Builds/Android/pitchr-debug.apk`. It detects common local JDK and
Android SDK settings before invoking Gradle, so `JAVA_HOME` and
`ANDROID_HOME` usually do not need to be set manually. Use
`--install --launch` to deploy through `bdb` when Board device tooling is
installed.

```bash
bdb status
./scripts/build_android.sh --install --launch
adb install Builds/Android/pitchr-debug.apk
```

The Android build copies `web/dist` into APK assets by default. Use
`./scripts/build_android.sh --web-target raw` only for the raw bridge test
page.

## Version Control

This game is published as a public standalone repository:

```text
https://github.com/Kevinmthau/Board-pitchr
```

## Board Web SDK Updates

This game vendors the Board Web SDK npm tarball in `vendor/` and references it
from `web/package.json`. From the SDK repo, update the vendored SDK with:

```bash
./scripts/update-game-sdk.sh --game ../games/pitchr
```
