# Deep Work Devpost draft

Replace the APK, repository, and video fields using the verified links in [submission checklist](SUBMISSION_CHECKLIST.md). Claims about observed inference require recorded device evidence before publication.

## The problem

A plan often starts as scattered notes, a vague goal, or a half-finished list. For students and independent workers on expensive or unreliable connections, a planner that depends on the network can interrupt the moment they are ready to act.

## What Deep Work does

Deep Work is an Android planner that turns notes into editable tasks, converts goals into reviewable steps, and proposes a daily focus schedule. You can apply each proposal, edit it, or write it yourself. Focus sessions and habit check-ins help you follow through. The core workspace is available as a guest.

## How Firebase AI Logic is used

The React Native app calls an Android Kotlin Expo module. The module creates a Firebase AI Logic model for Hybrid, Device only, or the diagnostic Cloud only path. It requests structured responses and the app validates the results before showing them. The **On device** and **Cloud** badges come from the SDK response. Settings includes model status, the SDK-reported model name, and recent request metadata.

The model preference starts at Nano Preview, with availability checked through AICore. Add the actual Nano 4 variant and airplane-mode test evidence after verification. The release configuration selects Firebase App Check with Android reCAPTCHA Enterprise. Remote Config can change the cloud model or pause cloud inference. The app uses Firebase Authentication for optional Google sign-in and a separate local workspace. Verify the signed build and live Firebase behavior before publishing this description. [Implementation](ARCHITECTURE.md)

## What makes it useful

The design keeps manual steps, AI permission, source labels, and approval visible in the same journey. A person can clear a connection error and finish making a task with the same notes. The core idea is to make where AI processed a request a choice that the product surfaces at the point of use.

## Challenges and what’s next

The native layer handles model availability, download status, SDK limits, and malformed responses while keeping the manual workflow available. Opt-in Firestore cloud sync (off by default) is available in Settings; Google Calendar publishing is planned for a future release.

## Built with and submission-period work

Expo 58, React Native, TypeScript, Kotlin, Firebase AI Logic, Gemini and AICore, Firebase App Check, Authentication, Cloud Firestore, Remote Config, and AsyncStorage. During the 11–30 November 2026 submission window, Deep Work’s Android planner, screens, native hybrid integration, and judge workflow were developed on the Expo starter. The project used the bundled fonts and development and design tools listed in the repository. Confirm the final attribution and describe only the shipped work. [Third-party notices](../THIRD_PARTY_NOTICES.md)
