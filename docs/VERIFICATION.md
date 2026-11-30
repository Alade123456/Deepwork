# Deep Work — Verification and Delivery

These are acceptance criteria, not evidence that features work. Leave items unchecked until relevant behavior is verified. Record the build/commit, environment, device where relevant, scenario, observed outcome, and remaining limitations when reporting results. Never record personal productivity content or credentials in evidence or logs.

## Baseline checks

- [ ] Read applicable [engineering instructions](../AGENTS.md), [product requirements](PRODUCT.md), and [integration constraints](ENGINEERING.md).
- [ ] Run `npm run lint` and `npx tsc --noEmit` from the project root; fix relevant errors and report blockers truthfully.
- [ ] Verify changed behavior end to end, including relevant loading, empty, success, and failure states.
- [ ] Match approved layouts, typography, spacing, colors, radii, and assets; resolve missing or contradictory guidance before finalizing affected UI.
- [ ] Check Android system bars, keyboard, back behavior, touch targets, contrast, and focused-flow navigation.

Run the configured ESLint and TypeScript checks. The release checklist records observed results separately from acceptance criteria.

The cloud-review change passed the output tests, ESLint, TypeScript, Expo Android bundling, and debug and release Kotlin compilation for the native module. A local check with a stubbed Android bridge verified that Hybrid waits for approval, sends the reviewed data, and skips cloud inference after cancellation, a workspace change, a device-only choice, or a disabled cloud setting. Live inference and App Check still require a configured Firebase build and a physical Android device.

Firebase shows the Android app registration and both sets of signing fingerprints in the existing Spark project. The downloaded Android config matched the package and app ID, and Gradle processed it successfully. The Android client key is restricted to the app package and the registered debug and release certificates. The initial config download preceded Google Sign-In activation and lacks the web OAuth client required by Credential Manager.

The ARM64 debug APK assembled successfully with the workspace-local Ninja 1.13.1. `apksigner` verified its v2 signature and confirmed the registered debug certificate. `aapt2` confirmed `com.aladevisuals.deepwork` and version `1.0.0`. APK SHA-256 was `81AC490B12F2855BA9AF50770208E3232517ECCB211126A7674B61D3B4AEFB17`. This build used the initial Firebase config. No device appeared in ADB, so installation, inference, and sign-in were not tested.

The refreshed Firebase config contains the web OAuth client and both Android signing certificate entries. The rebuilt ARM64 debug APK contains `default_web_client_id` and has SHA-256 `B5494F95EB1C7B35319F902AED3311DD2823E434C07FEA99CD6A9E02A15A0FFD`. The first live Gemini request still requires a development install with an App Check debug token. Expo Go can preview the UI, while Firebase AI Logic and App Check require Deepwork’s native module.

The signed ARM64 release APK passed `apksigner` verification against the registered release certificate and contains the Google OAuth client and release App Check resources. Its SHA-256 is `B3FD41838FA24336212CB33E1E1B5B8F647F7A89BDCDB1C8DBC9666C204344AF`. Device installation, release attestation, sign-in, and Gemini inference remain unverified.

## Native AI feasibility and truthfulness

- [ ] Verify current official Firebase Android hybrid APIs, native SDK versions, supported devices, and React Native access. Document any required bridge or stack adjustment before proceeding.
- [ ] Use a suitable development/native build and compatible physical Android device; record device and model availability/setup state.
- [ ] Prove genuine Firebase AI Logic local inference on that device, using SDK metadata to establish processing source.
- [ ] Demonstrate real permitted cloud fallback in hybrid mode and show actual cloud processing metadata.
- [ ] Show “On device” / “Cloud” badges and the specified expanded explanations only when supported by genuine metadata.
- [ ] Confirm source is not inferred from connectivity or settings; verify model availability, network state, privacy mode, and source remain distinct.
- [ ] In device-only mode, confirm no cloud inference is attempted, including when the local model is unavailable or fails.
- [ ] Verify setup-required, unavailable-model, invalid-output, and request-failure states clearly.
- [ ] Explain cloud fallback before the first applicable AI request.
- [ ] Verify offline inference on the target physical device before making any offline-support claim.

Mocks, fixtures, and emulator behavior may support development but do not satisfy physical-device inference acceptance. Never replace the required integration with a simulation or another provider.

## Privacy, authentication, and ownership

- [ ] Verify Google sign-in through Firebase Authentication and device-local guest use.
- [ ] Verify sign-in leaves cloud sync off and does not upload existing local productivity data.
- [ ] Verify explicit sync consent is required before cloud upload.
- [ ] Change AI mode, sync choice, and Calendar permission independently; confirm no choice implicitly grants another.
- [ ] Sign out and switch accounts; verify guest/account isolation and no exposure of another account's cached data.
- [ ] Confirm Firestore receives no data while cloud sync is off, explicit disclosure precedes opt-in sync, and personal content is absent from analytics/error logs.
- [ ] Confirm AsyncStorage contains no credentials, tokens, or secrets and supported auth persistence is used.
- [ ] Verify App Check where supported/required and Firestore rules: an owner can access permitted records, another user cannot, and unauthenticated access is denied for account-owned records.
- [ ] Verify data export and deletion for applicable local and enabled cloud data.

Use a private debug build for the Firebase network audit. Record sanitized host and path metadata when the debugger exposes it. Compare guest startup, Device only, Hybrid on-device success, Hybrid fallback, and Google sign-in with sync disabled. Keep prompt and response content, authorization headers, and App Check tokens out of the evidence. An unobserved transport path stays unverified.

## Productivity flows and persistence

- [ ] Today shows three top priorities, a task list/completion count, Brain Dump, “Plan my day”, and task-to-focus entry.
- [ ] Manual goal creation works; guided AI questions clarify outcome, measurement, and deadline and produce an editable SMART proposal with milestones and next actions.
- [ ] Verify actual goal progress changes independently from task-completion counts.
- [ ] Brain Dump suggestions can be edited and selected; uncertain dates/details remain unset or clearly marked.
- [ ] Validate AI outputs for extraction, goal refinement/breakdown, day planning, and reflection; malformed output is handled safely.
- [ ] AI proposals do not change saved data before approval. Cancelled/rejected suggestions remain unsaved, and repeated approval/import does not create duplicate tasks.
- [ ] Focus defaults to 25 minutes and supports custom duration, start/pause/resume/end, and optional breaks.
- [ ] Interrupt, background, and relaunch during active and paused sessions; confirm timestamp-based recovery and actual focused-time accounting.
- [ ] Timer expiry never automatically completes a task.
- [ ] Verify daily/weekly habits and streaks around local midnight, week boundaries, timezone changes, and daylight-saving transitions where relevant. Reflections remain optional.
- [ ] Verify stable IDs, persisted-data version handling, and appropriate state restoration after relaunch.

## Calendar publishing

- [ ] Request Calendar authorization separately from sign-in and handle denial/disconnection clearly.
- [ ] Show event details for review; publish focus sessions only after explicit approval.
- [ ] Verify Calendar reminders provide the configured phone notifications.
- [ ] Retry publishing after failure/interruption and confirm a single event is created.
- [ ] Confirm no two-way synchronization is introduced in the MVP.

## Hackathon delivery

Verify current official #BuildHybridAI 2026 requirements before final submission. This checklist reflects the supplied brief and does not certify current eligibility or submission compliance.

- [ ] Working installable Android build with clear installation and judging instructions.
- [ ] Genuine Firebase AI Logic runtime integration.
- [ ] Demonstrated physical-device local inference and permitted cloud fallback, with visible actual processing source.
- [ ] Public GitHub repository and open-source license. Preserve third-party attribution; the existing MIT license includes Expo attribution.
- [ ] Accurate README and setup instructions for the completed integration/build.
- [ ] Screenshots showing the working app.
- [ ] Public English demo video under three minutes.
- [ ] Devpost submission meeting verified official requirements.

Prioritize a beautiful, working core journey over extra features. Report what changed, what was actually tested, and remaining blockers; do not mark a requirement complete based only on documentation or mocks.
