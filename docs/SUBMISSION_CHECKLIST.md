# #BuildHybridAI 2026 submission checklist

Target submission is 4:00 pm Lagos time on 30 November 2026. The official deadline is 11:00 pm Lagos time. Keep the APK and required access free through 11:00 pm Lagos time on 16 December. [Official rules](https://firebasehybridaihackathon.devpost.com/rules)

Local checks passed on 28 November 2026 for ESLint, TypeScript, five AI output tests, the Android JavaScript bundle, and Expo prebuild. A separate source snapshot passed clean dependency installation and the source checks. Prebuild generated the Google Services plugin using the example config. A live Firebase project and the device results are still needed.

| Requirement | Current evidence and remaining gate |
|---|---|
| R1 Runtime Firebase AI Logic | Kotlin implementation exists. Record debug and signed release runtime evidence. |
| R2 Android Nano 4 with cloud fallback | Pending offline Nano 4 model name and both inference sources on a compatible physical device. |
| R3 App Check | Debug and reCAPTCHA Enterprise variant source exists. Prove a clean APK passes production attestation and that a rejected request preserves input. |
| R4 Additional Firebase products | Auth, Remote Config, and opt-in Firestore sync source plus emulator rules checks (`tests/firestore-rules.mjs`) exist. Verify Google sign-in, guest isolation, a Remote Config change, and live opt-in Firestore sync on a device. |
| R5 Consistent install and functionality | Pending clean signed install, dark/light readability, TalkBack and 200% scaling, launch and focus profiling, and physical QA. |
| R6 Working test access | Pending direct signed APK link, file checksum, and logged-out guest test. |
| R7 Public source and instructions | README and setup docs are drafted. Pending sanitized public repo and clean-clone build. |
| R8 Open source license | Apache-2.0 for Deep Work source and preserved third-party terms. Verify GitHub About detection. |
| R9 No secrets or identifying data | Pending final source snapshot, Git history, demo media, and APK string review. Use a GitHub noreply commit address. |
| R10 Video | Script is drafted. Pending a public English physical-Android demo on YouTube. |
| R11 Project description | Draft exists. Remove unverified claims before submitting. |
| R12 Platform and team | Select Android and confirm the entrant or team in Devpost. |
| R13 Pre-existing work | Disclose Expo starter, fonts, tools and contest-period work. Owner confirmed no additional pre-contest reuse. |
| R14 Third-party integrations | Preserve licenses and rights. Review the published screens and branding before release. |
| R15 Original work | Owner confirmed reuse scope. Complete asset provenance and release media review. |
| R16 English and appropriate content | English app and docs. Review the final app and evidence. |
| R17 Free and unrestricted for judging | Guest flow exists. Verify APK and judge access through the end of judging. |
| R18 Freeze | Create `v1.0.0-submission` and matching GitHub release only when the required evidence is complete. |

## Devpost fields

- Project name — Deep Work
- Short pitch — Turn rough notes into tasks and focused days with AI that can start on your Android phone.
- Platform — Android
- Description — [Devpost draft](DEVPOST_DESCRIPTION.md)
- Built with — Expo, React Native, TypeScript, Kotlin, Android, Firebase AI Logic, Firebase App Check, Firebase Authentication, Remote Config, Gemini Nano and AICore
- Code URL — Pending sanitized public repo
- APK and testing — Pending direct signed APK and checksum. [Judge instructions](TESTING_INSTRUCTIONS.md)
- Video URL — Pending public YouTube upload
- Gallery — [Screenshot capture list](SCREENSHOTS.md)
- Team — Confirm in Devpost and include all eligible members

## Freeze evidence

Record the exact source commit, APK size and SHA-256, certificate SHA-256, app ID, version, merged permissions, release test device, and observed results. Open all URLs signed out. Keep any raw debug token, unredacted Logcat, Firebase config, and keystore in private storage.
