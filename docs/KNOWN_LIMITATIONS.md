# Known limitations

- The Android hybrid SDK is experimental and the underlying ML Kit Prompt API is beta. Model availability varies by phone, software version, and AICore rollout. Use [the official device and setup guide](https://developers.google.com/ml-kit/genai/aicore-dev-preview).
- The UI and prompts are in English. On-device generation is foreground-only and has input, output, and usage limits. Large prompts may fall back to the cloud only in Hybrid.
- Diagnostics reports the model name the SDK returns. A preview option or an available model alone is insufficient evidence of Gemini Nano 4.
- Google Calendar publishing is unavailable in this release candidate. Manual planning, tasks, focus, habits, and reflections use the local workspace by default, with optional opt-in Firestore cloud sync in Settings.
- Judge readiness is tracked in [the submission checklist](SUBMISSION_CHECKLIST.md). Device performance, accessibility, production App Check, and signed APK acceptance remain unverified until recorded there.
