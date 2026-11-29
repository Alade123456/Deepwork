---
trigger: model_decision
description: "Apply when touching Firebase AI Logic, on-device or cloud inference, App Check, Firebase Auth, Remote Config, Firestore, build or release config, secrets, the README, licenses, repo hygiene, or any #BuildHybridAI submission material."
---
# Deep Work: #BuildHybridAI 2026 submission rules

Verified 28 Nov 2026 against the official rules (firebasehybridaihackathon.devpost.com/rules) and the Firebase AI Logic docs. If a doc has changed, the doc wins; say so in your plan.
Deadline: Mon 30 Nov 2026, 2:00 pm PST (11:00 pm Lagos). Judging: 10 to 16 Dec 2026. Commits after the deadline are not evaluated.

## Pass/fail requirements (Stage One)
R1  Gen AI app built on Firebase AI Logic. The repo must show it at runtime: imported and actually called, not just named in the README.
R2  Android platform: Gemini Nano 4 through Firebase AI Logic hybrid inference, with cloud fallback.
R3  Firebase App Check in place (AI Logic requires it). Debug tokens are accepted in submissions.
R4  Other Firebase products are encouraged: Authentication, Remote Config, Firestore.
R5  Installs and runs consistently on Android and behaves as the video and description say.
R6  Testing access: a signed APK with a direct download link, free, no restrictions, available until 16 Dec 2026. Include instructions. No login should be required (guest mode); if one is, provide credentials.
R7  Public GitHub or GitLab repo with all source, assets and instructions needed to run it, plus the value proposition.
R8  An open source license file, detectable and shown in the repo's About section. Apache-2.0 is preferred.
R9  No production API keys, live Google Cloud secrets, confidential data or PII in the repo, the submission form or the testing instructions.
R10 Demo video: 3 minutes or less (only the first 3 minutes are judged), shows the app running on Android, public on YouTube, English or English subtitles.
R11 Text description: how Firebase AI Logic is used, features and functionality, value proposition.
R12 Platform selected on Devpost; all team members added.
R13 Pre-existing code is disclosed, with a summary of what was built during the submission period (11 to 30 Nov 2026).
R14 Third-party SDKs and APIs are authorized and licensed. No third-party advertising, slogans, logos or trademarks implying endorsement.
R15 Original work that doesn't violate anyone's IP.
R16 English supported; no offensive or unlawful content.
R17 Free of charge. No paywall.
R18 Nothing is pushed after the deadline.

## Technical facts (do not guess; cite the doc URL for anything you use)
- SDK (docs of 18 Nov 2026): com.google.firebase:firebase-ai:18.2.0 and com.google.firebase:firebase-ai-ondevice:16.0.0-beta08 (the on-device SDK is not in the BoM); firebase-appcheck-debug:20.1.0 for debug builds. On-device needs minSdk 26. Check the docs and release notes for newer versions before pinning, and say which you chose.
- Model: Firebase.ai(backend = GenerativeBackend.googleAI()).generativeModel(modelName = <cloud model>, onDeviceConfig = OnDeviceConfig(mode = InferenceMode.X, modelOption = OnDeviceModelOption.Y)). Needs @OptIn(PublicPreviewAPI::class).
- Modes: PREFER_ON_DEVICE (hybrid), ONLY_ON_DEVICE (device only), PREFER_IN_CLOUD and ONLY_IN_CLOUD (diagnostics).
- Gemini Nano 4: OnDeviceModelOption.PREVIEW (Gemini Nano 4 Full, nano-v4-full) or PREVIEW_FAST (nano-v4-fast). It needs a supported device with AICore Developer Preview turned on. STABLE is the default and may pick Nano 3 or 2, which would not satisfy R2.
- Source of a result: response.inferenceSource is ON_DEVICE or IN_CLOUD. Never infer it.
- Use OnDeviceExtension on the configured model for checkStatus(), download(), warmUp(), and getModelName(). See https://firebase.google.com/docs/reference/kotlin/com/google/firebase/ai/OnDeviceExtension.
- On-device limits: single-turn text only (no chat), at most one Bitmap, structured output (JSON, enums) is supported, 4000 tokens per request, outputs under 256 tokens recommended, English and Korean validated, foreground only, use no tools or function calling in Deep Work. AICore enforces a per-app quota: ErrorCode.BUSY (retry with exponential backoff) and PER_APP_BATTERY_USE_QUOTA_EXCEEDED. On-device requests don't show in Firebase AI monitoring.
- Cloud model: the SDK has no default. Name it explicitly, use a stable name (never preview, experimental or -latest), and avoid Gemini 2.5 names (rerouted from 1 Dec 2026). Read current names at https://firebase.google.com/docs/ai-logic/models. Keep the name in Remote Config with a safe default.
- App Check: Firebase auto-enforced it for AI Logic on 2 Nov 2026. Debug provider for development. Debug tokens and debug builds stay private. Use reCAPTCHA Enterprise for the public APK. See https://firebase.google.com/docs/app-check/android/recaptcha-enterprise-provider.
- Production checklist: enforce App Check, restrict API keys (package name and SHA-1, with firebasevertexai.googleapis.com allowed), per-user rate limits, monitoring, budget alerts, Remote Config for the model name.

## Invariants
- Runtime evidence: Firebase AI Logic calls live in clearly named Kotlin files (for example android/.../DeepWorkAiModule.kt). The README links to them with path and line.
- No secrets in git: google-services.json, keystores, debug tokens, service accounts, .env, local.properties. Provide *.example files and setup docs instead. Scan before every commit.
- No PII anywhere (real emails, names, phone numbers) in code, sample data, screenshots or docs.
- No third-party logos or trademarks beyond what a platform's required sign-in button needs. No reference screenshots from other brands in the repo.
- LICENSE (Apache-2.0) at the repo root and THIRD_PARTY_NOTICES.md.
- Never claim in the README, the description or the video script what isn't implemented and verified. Write "not verified" instead.

Release decisions: use a sanitized new public repository, preserve the private history, and attempt Firestore and Calendar only after the core QA and draft materials clear the Sunday cutoff. Require actual Nano 4 and clean-install production App Check evidence.
