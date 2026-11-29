# Architecture

```mermaid
flowchart LR
  UI[Expo Router screens] --> AI[Typed AI service]
  AI --> Bridge[Kotlin Expo module]
  Bridge --> Firebase[Firebase AI Logic]
  Firebase --> Nano[AICore and Gemini Nano]
  Firebase --> Gemini[Cloud Gemini]
  Bridge --> Check[Firebase App Check]
  Bridge --> Auth[Firebase Authentication]
  Bridge --> Config[Firebase Remote Config]
  UI --> Storage[Account-scoped AsyncStorage]
```

- [Native model creation and inference](../modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt) creates a Firebase AI Logic generative model and calls `generateObject` using Firebase-generated schemas. It forwards the response's actual inference source and separately queries the configured on-device model name through `onDeviceExtension`.
- [Generated schema definitions](../modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/AiResponses.kt) use Firebase's KSP processor for hybrid-compatible structured output. The [TypeScript service](../src/lib/ai-service.ts) scopes the prompt to the feature, and the [output parser](../src/lib/ai-output.ts) validates before review.
- [Firebase setup at runtime](../modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkFirebase.kt) initializes App Check before Auth, Remote Config, and AI calls. Android Credential Manager supplies a Google ID token directly to Firebase Auth. The bridge returns the user ID and display name for local scope and display.
- [Local workspace](../src/data/preview-state.tsx) uses a versioned key per guest or account. Tasks, approved goals and plans, habit check-ins, drafts, and focus sessions are stored locally. The focus timer calculates elapsed time from timestamps and requires a separate action to complete a task.
- Hybrid asks for approval of the exact user data for each cloud-eligible request. Selecting Device only or disabling cloud AI forces on-device inference. Diagnostics keeps only recent task, route, latency, and SDK-reported source and model metadata in memory.
