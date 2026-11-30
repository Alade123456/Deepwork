# Deep Work

Turn rough notes and ambitious goals into focused days on Android.

**Release verification is in progress.** The signed APK and public demo links will be added after the device and release tests. [Submission checklist](docs/SUBMISSION_CHECKLIST.md)

## Who it’s for

Deep Work helps students and independent workers keep planning when connectivity is expensive or unreliable. Start as a guest, turn notes into actions, review a daily plan, and work through a focus session.

## How Firebase AI Logic is used

React Native screens call a typed service and a Kotlin Expo module. Firebase AI Logic routes Hybrid requests to the on-device model first and can fall back to cloud Gemini. Device only keeps inference on the phone. The hardening and judge scripts require proof of the actual Nano 4 model and cloud fallback from a signed Android build.

- The Kotlin module imports Firebase AI Logic and opens a named model with an explicit on-device configuration. [SDK import](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt#L5-L30) · [Model creation](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt#L116-L139)
- The bridge requests structured results and reads `inferenceSource` from the SDK response. [Generation call](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt#L291-L299) · [Source mapping](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt#L300-L304) · [Schemas](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/AiResponses.kt) · [Runtime validation](src/lib/ai-output.ts)
- [App Check, Remote Config and Auth](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkFirebase.kt) handle attestation, model controls, and optional Google sign-in, while [Workspace sync](modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/WorkspaceSync.kt) and [Firestore rules](firestore.rules) provide optional opt-in sync. [Architecture and data flow](docs/ARCHITECTURE.md)

## Features

- Brain Dump with editable task suggestions and a manual task path.
- SMART goal coaching and a separate approval step for goals, milestones, and tasks.
- An editable day plan, timestamp-based focus sessions, habit check-ins, and reflections.
- Separate device-local guest and account workspaces, optional opt-in Firestore cloud sync (off by default), data export and deletion, and AI diagnostics.

[Screenshot checklist](docs/SCREENSHOTS.md) · [Five-minute judge test](docs/TESTING_INSTRUCTIONS.md)

## Device requirements

Android API 26 or newer and a signed Android APK. Nano 4 needs a compatible physical phone with updated AICore and an available model. Hybrid can use cloud Gemini on unsupported phones when allowed. Manual tools work without a model. [Supported devices](https://developers.google.com/ml-kit/genai/) · [AICore Developer Preview](https://developers.google.com/ml-kit/genai/aicore-dev-preview)

## Build from source

Use Node 22.18+, npm, JDK 17, and the Expo 58 Android toolchain.

1. Run `npm ci`, `npm test`, `npm run lint`, and `npx tsc --noEmit`.
2. Set up the Android Firebase project, obtain its configuration privately, and enable the intended providers. [Firebase setup](docs/FIREBASE_SETUP.md)
3. Run `npx expo prebuild --platform android --no-install`, then `npx expo run:android --device` for development. Use Gradle and a private release signing key for the judge APK. [Full build and signing instructions](docs/BUILD.md)

## Privacy and limitations

Productivity data is stored locally by workspace. Hybrid asks you to choose on-device processing or approve cloud fallback for each request. Signing in does not sync productivity data. AI proposals are saved when approved. [Privacy and data flow](docs/PRIVACY.md)

The Android hybrid SDK is experimental. On-device inference needs foreground access and is subject to device support and quotas. Google Calendar publishing is unavailable in this candidate; optional Firestore cloud sync is off by default and signing in does not enable it. [Known limitations](docs/KNOWN_LIMITATIONS.md)

## Submission-period work and reuse

Deep Work’s planner, screen journeys, and Android Firebase integration were built during the 11–30 November 2026 submission window. The project uses the Expo starter, the named libraries and fonts, and Stitch and AI coding tools for design and development. [Third-party notices](THIRD_PARTY_NOTICES.md)

## License

Deep Work’s original source is available under [Apache-2.0](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md) for the Expo starter, fonts, libraries, and platform terms.
