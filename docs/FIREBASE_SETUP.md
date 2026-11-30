# Firebase setup for Android

Use a Firebase project you control for judging. A temporary hackathon quota account may expire before the judging window ends. Keep Firebase AI Logic and App Check active through 16 December 2026 at 11:00 pm Lagos time.

1. In the existing Deep Work Firebase project's settings, register the Android app with package `com.aladevisuals.deepwork`. Add SHA-1 for both the debug and release certificates you use. See [Android build instructions](BUILD.md) for commands.
2. Enable Firebase AI Logic with the Gemini Developer API backend on Spark. The bundled cloud model is `gemini-4-hydrogen`. Verify that it responds using this project's free quota with a synthetic prompt. Keep guest AI access enabled. App Check protects the install while Firebase Authentication remains optional. [Supported models](https://firebase.google.com/docs/ai-logic/models?api=dev)
3. In Firebase Authentication, enable the **Google** provider (and **Anonymous** sign-in if you want guest opt-in cloud sync). For optional Firestore cloud sync, create the `(default)` Firestore database in `africa-south1` and deploy `firestore.rules` using `firebase.json`. Download the updated Android `google-services.json` after adding the signing fingerprints and enabling providers. Save it in the project root or set `DEEP_WORK_GOOGLE_SERVICES` to its private path before Expo prebuild. The example file shows the format only.
4. In Google Cloud Fraud Defense in the same project, enable reCAPTCHA Enterprise and create an Android score-based key for `com.aladevisuals.deepwork`. In Firebase Security → App Check, register the Android app with that key. Supply the site key as `DEEP_WORK_RECAPTCHA_SITE_KEY` when building the release APK. Retain the default one-hour TTL and check that legitimate clean sideloads pass attestation with the configured threshold.
5. For development, install the debug APK and make a cloud request while watching local Logcat for the Firebase App Check debug provider. Register the emitted token in Firebase App Check → Manage debug tokens. Keep both the token and debug APK private. Use a separate sanitized log when you capture evidence. Confirm the release APK succeeds independently of the debug token.
6. In Google Cloud Credentials, restrict the Firebase Android key to the Android package and authorized SHA-1 fingerprints. Keep `firebasevertexai.googleapis.com` and the required Firebase services in the API allowlist. Keep the Gemini backend API key that Firebase manages separate from the Android client configuration. Review Firebase's [required APIs for restricted keys](https://firebase.google.com/docs/projects/api-keys).
7. In Firebase AI Logic, review per-user limits and usage. Start with a modest limit appropriate for the demo and verify the judge flow. Check App Check and AI Logic metrics following the clean-install cloud test. Confirm billing remains disabled. [App Check pricing and limits](https://docs.cloud.google.com/recaptcha/docs/billing-information)
8. Publish the Remote Config parameters below if you need to override the defaults. Relaunch after publishing and check the diagnostics values. Fetch uses a short deadline and Firebase's activation cache.

| Parameter | Default | Accepted values |
|---|---|---|
| `ai_cloud_model` | `gemini-4-hydrogen` | `gemini-3.5-flash-lite`, `gemini-3.8-flash`, `gemini-4-hydrogen` |
| `ai_on_device_model_option` | `PREVIEW` | `PREVIEW` prefers Nano 4 Full, and `PREVIEW_FAST` prefers Nano 4 Fast. |
| `ai_retry_max` | `3` | Integer between 1 and 3 |
| `ai_cloud_enabled` | `true` | Boolean. Set false to force Hybrid requests to device only, including if Hydrogen becomes unavailable on Spark. |

On a compatible Android device, enable AICore Developer Preview and verify the SDK-reported model name in AI diagnostics. A ready Nano 4 Fast can process requests while Full downloads. [Hybrid model options](https://firebase.google.com/docs/ai-logic/hybrid/android/configuration-options) · [AICore setup](https://developers.google.com/ml-kit/genai/aicore-dev-preview)

References [Firebase AI Logic App Check](https://firebase.google.com/docs/ai-logic/app-check) · [reCAPTCHA Enterprise on Android](https://firebase.google.com/docs/app-check/android/recaptcha-enterprise-provider) · [Google sign-in on Android](https://firebase.google.com/docs/auth/android/google-signin) · [Production checklist](https://firebase.google.com/docs/ai-logic/production-checklist).
