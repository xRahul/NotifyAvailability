# NotifyAvailability

[![CI](https://github.com/xRahul/NotifyAvailability/actions/workflows/ci.yml/badge.svg)](https://github.com/xRahul/NotifyAvailability/actions/workflows/ci.yml)
[![GitHub license](https://img.shields.io/github/license/xRahul/NotifyAvailability.svg)](https://github.com/xRahul/NotifyAvailability/blob/master/LICENSE)
[![Releases](https://img.shields.io/github/release/xRahul/NotifyAvailability.svg)](https://github.com/xRahul/NotifyAvailability/releases/latest)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/xRahul/NotifyAvailability/badge)](https://scorecard.dev/viewer/?uri=github.com/xRahul/NotifyAvailability)

NotifyAvailability is an Android app that watches a webpage for you and posts a local notification when a piece of text appears on it. You pick a URL, the search text, and whether you care about presence or absence; the app re-checks about every 15 minutes in the background until you press Stop. The classic use case: get pinged when a movie booking site finally opens sales for your date.

## Features

- **Background watch** — press Start Checking to schedule a periodic background job (~15-minute cadence) and Stop Checking to cancel it
- **Found or absent** — notifies when the search text shows up by default; the "Search Absence of Text" switch flips that so you hear about disappearance instead (useful for outage or delisting watches)
- **Case-sensitive search** — on by default; the switch turns it off
- **Webpage type** — Mobile, Desktop, or Tablet rendering. Desktop sends a desktop User-Agent on both the background fetch and the in-app preview
- **Last Checked** — timestamp shown as relative time ("5 minutes ago"), or "Never" before any check has run
- **Live preview** — while a watch is active, the page loads in an embedded WebView so you can eyeball what the checker sees
- **Loading indicator** — spins during the first check after Start
- **URL validation** — Start refuses URLs that lack the `https://` prefix
- **Threshold alerts** — notifies when the alert condition starts holding, then at most once per hour while it continues to hold
- **Auto-resume** — if the app closes while a watch is running, the watch resumes on next launch

## Tech Stack

| Layer                 | Library                                                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Framework             | React Native 0.89 (React 19.3.0), TypeScript strict                                                                                                |
| Notifications         | [react-native-notify-kit](https://www.npmjs.com/package/react-native-notify-kit) 10.5                                                            |
| Background scheduling | [react-native-background-fetch](https://www.npmjs.com/package/react-native-background-fetch) 4.4 (JobScheduler-backed periodic fetch on Android) |
| Persistence           | @react-native-async-storage/async-storage 3.1                                                                                                    |
| In-app browser        | react-native-webview 14                                                                                                                          |
| Picker                | @react-native-picker/picker 2.11                                                                                                                 |
| Tooling               | Jest 29 + Testing Library, ESLint, Prettier                                                                                                      |

The 2019 version used `react-native-push-notification` and a JS timer (`react-native-background-timer`). Both are gone: notifications moved to notify-kit and scheduling moved to native background fetch.

## Requirements

- Node.js >=22.13.0 (enforced via `engines` in package.json)
- Yarn 1.x
- JDK 17 (Android builds; RN-required — RNGP JdkConfiguratorUtils forces Java 17 toolchain for RN 0.89, JDK 21 breaks plugin — do not bump)
- Android SDK set up for React Native 0.89

Toolchain waiver: RN 0.89 native toolchain deliberately retained at Gradle 8.14.5 (android/gradle/wrapper/gradle-wrapper.properties) / AGP 8.12.3 / Kotlin 2.2.20 (scripts/patch-rn-gradle.js): KSP/AsyncStorage compatibility; SDK 36/NDK 27.1; revisit at targetSdk 37 deadline.

## Getting Started

```sh
yarn install        # dependencies
yarn start          # Metro bundler
yarn android        # build and install on a connected device/emulator
```

### Lint, types, tests

```sh
yarn lint
yarn typecheck
yarn test
```

CI runs all three on Node 24 for every push and pull request (`.github/workflows/ci.yml`).

### Building an APK

```sh
cd android && ./gradlew assembleRelease
```

Release builds produce one APK per ABI (`armeabi-v7a`, `x86`, `arm64-v8a`, `x86_64`) instead of a single universal APK — roughly 20 MB each, and `arm64-v8a` covers most modern phones. Builds are signed in CI with a dedicated keystore supplied through four repository secrets (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`). When the secrets are absent, a release build produces unsigned APKs and never falls back to the debug key. The workflow cuts version releases on `v*` tags and republishes the rolling [`latest` pre-release](https://github.com/xRahul/NotifyAvailability/releases/tag/latest) with fresh per-ABI APKs on every merge to `master`. To rotate the signing key: generate a new keystore and update the four secrets.

## Architecture

```
src/
├── App.tsx                     Composition root: UI wiring, validation display,
│                               Start/Stop actions, WebView preview
├── Styles.ts                   Shared StyleSheet
├── constants.ts                Desktop User-Agent string, web platform values
├── hooks/
│   └── useWatchConfig.ts       Config state, persistence, mount resume, start/stop flows
├── domain/                     Pure TypeScript, no native/IO imports
│   ├── watchConfig.ts          WatchConfig shape and defaults
│   ├── codec.ts                yes/no <-> boolean helpers
│   ├── relativeTime.ts         formatRelativeTime helper
│   ├── escapeRegExp.ts         regex escaping helper
│   └── checkDecision.ts        matchesText, isAlertState, userAgentFor
├── application/
│   └── runCheck.ts             Fetch, match, persist lastChecked, notify
├── adapters/
│   ├── notifications.ts        Channel setup and local notifications (notify-kit)
│   ├── backgroundFetch.ts      startWatch / stopWatch / resumeWatchIfNeeded
│   │                           over react-native-background-fetch
│   └── configStorage.ts        loadWatchConfig / saveWatchConfig over AsyncStorage
└── components/
    ├── UrlInput.tsx            URL field (memoized)
    ├── SearchInput.tsx         Search text field (memoized, forwards ref)
    ├── SettingsSwitch.tsx      Labeled switch: case sensitivity, absence mode
    └── PlatformPicker.tsx      Mobile/Desktop/Tablet picker
```

`useWatchConfig.ts` loads the persisted config on launch, resumes a running watch if there was one, and wires the memoized components to `saveWatchConfig`. Adapters own everything native: notifications, page checks, and the periodic schedule; the domain layer (`src/domain/`) stays pure TypeScript.

Package manager: Yarn 1.x only (`yarn.lock` is tracked; `package-lock.json` is ignored).

Storage keys have not changed since the 2019 app (`url`, `searchText`, `taskSet`, `webPlatformType`, `lastChecked`, `caseSensitiveSearch`, `searchAbsence`, with `yes`/`no` values), so existing installs upgrade with zero migration.

## Known Quirks

- **Tablet behaves like Mobile** — Tablet uses the same default User-Agent as Mobile; there is no tablet-specific one. Kept as-is to match the original app.
- **Background cadence belongs to the OS** — Android's job scheduler enforces a 15-minute minimum interval and batches jobs under Doze, so checks can land later than the nominal ~15 minutes.
- **Notification permission prompt** — the first Start triggers it. Notifications post to the channel id `availability`.

## Privacy

No analytics, tracking, or data collection. Configuration and check state stay on-device in AsyncStorage; the app contacts only the URL you configure. Notifications are local.

## Use Case

One use case: enter the URL of a movie booking website and get notified when it opens booking for a Cinema on the day you want.

![Movie Booking Use Case](screenshots/movie-use-case-notify-availability.jpg)
