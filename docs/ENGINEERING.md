# Deep Work — Engineering Specification

Read [AGENTS.md](../AGENTS.md) and applicable [product requirements](PRODUCT.md) before implementation. [Verification requirements](VERIFICATION.md) define the evidence needed for completion.

## Stack and working method

Use clean, maintainable TypeScript and the smallest focused change. Inspect the implementation and configuration, follow existing patterns, separate business logic from presentation, build end to end, fix relevant lint/type errors, and verify meaningful behavior. Avoid speculative abstractions and unrelated rewrites.

The app uses Expo, React Native, TypeScript, Expo Router, NativeWind, AsyncStorage, and a local Android Kotlin module for Firebase Authentication, Firebase AI Logic, App Check, and Remote Config. Firestore sync is optional. Inspect `package.json` and the module's Gradle dependencies before adding or upgrading packages.

## Architecture

Preserve the existing `src/` layout. Routes and screens belong in `src/app/`, with `(auth)/` and `(tabs)/` route groups added there when needed. Screens compose components and call hooks or stores; substantial logic stays outside routes. Do not restructure the existing project to match a new-project template.

Use these responsibilities as features are implemented; do not create empty modules preemptively:

- `src/components/`: reusable or clearly defined UI concepts, such as TaskRow, GoalCard, HabitRow, FocusTimer, InferenceBadge, and PrimaryButton. Extract for readability or reuse; avoid unnecessary wrappers.
- `src/constants/`: shared design values and centralized asset references.
- `src/data/`: typed static content and development fixtures. Never present fixtures as real AI output.
- `src/hooks/`: reusable interaction and feature logic.
- `src/lib/`: Firebase configuration, authentication, AI, Calendar and persistence adapters, plus date/timer domain helpers.
- `src/data/preview-state.tsx`: Shared local state and persistence for tasks, goals, habits, active focus sessions, and preferences.
- `src/types/`: simple, readable domain and service types.
- `assets/`: supplied and approved assets; retain the existing root-level location.

Use Expo Router for all navigation. Intended tabs are Today, Goals, and Habits; starter screens do not establish the final structure.

## Styling and images

Use the installed NativeWind version once approved and installed. Do not upgrade without approval. Prefer `className` for static styling. Use StyleSheet or inline styles for animated values, runtime dimensions, platform behavior, native component compatibility, or styles unsupported by that version. Behavioral props such as modal visibility and keyboard avoidance remain normal props.

Reuse approved design tokens rather than scattering arbitrary colors or spacing. Follow [the design rules](PRODUCT.md#design-sources-of-truth).

Centralize image references in `src/constants/images.ts`, using the existing asset alias. Once the approved PNG is actually supplied at the corresponding location, its reference can follow this pattern:

```ts
import splashIllustration from '@/assets/images/splash-illustration.png';

export const images = {
  splashIllustration,
};
```

Use the centralized object in screens and components. Preserve aspect ratios and avoid cropping essential artwork. This example does not establish that the asset currently exists or is approved.

## Native AI feasibility gate

Before implementing AI:

1. Verify current official Firebase Android hybrid-inference APIs.
2. Confirm compatible devices and native SDK requirements.
3. Confirm how those APIs can be accessed from React Native.
4. Identify the required Expo development build or native module.
5. Prove real local inference and cloud fallback on a compatible physical Android device.

Do not assume Firebase JavaScript web hybrid APIs work in React Native or that Expo Go supports the native functionality. Do not replace Firebase AI Logic with another provider or a simulated implementation. If a bridge or stack adjustment is necessary, explain the smallest viable approach before proceeding. API feasibility and device support remain unverified; this document does not prescribe an unverified SDK call or bridge.

## Shared AI service

Use a shared typed service for task extraction, SMART-goal refinement, goal breakdown, daily planning, and progress reflection. Validate external and AI-generated output at runtime before use. Keep loading, empty, success, and failure states explicit. Require approval before AI changes saved productivity data; uncertain dates/details remain unset or clearly marked.

- Prefer on-device inference through Firebase AI Logic using the SDK's actual Android local-first configuration, not copied web APIs.
- Permit cloud fallback only in hybrid mode. Device-only mode must never silently use cloud inference.
- Explain cloud fallback before the first applicable request.
- Use genuine SDK metadata for source labels. Never infer source from network status or selected mode.
- Keep processing source, local-model availability, connectivity, and privacy mode as distinct states. See [required labels](PRODUCT.md#consent-and-ai-experience).
- Handle unavailable models, setup requirements, invalid output, and failed requests clearly.
- Send only context needed for each guided coaching step. Do not claim offline support before physical-device verification.

Firebase AI Logic client inference is intentional. Do not route every AI request through a server, since that would defeat the on-device path.

## State, persistence, and time

- Keep shared client state in the existing workspace provider and use local component state for temporary UI state.
- Keep suitable persisted MVP data in AsyncStorage behind a small adapter, so storage can change without rewriting screens.
- Use stable IDs and version persisted data. Store timestamps consistently and handle the user's timezone explicitly.
- Base timer recovery on timestamps rather than interval counts. Preserve pause/resume semantics, record actual focused time, and never auto-complete tasks at timer end.
- Handle daily/weekly habit boundaries and streaks using the user's relevant local dates.
- Prevent duplicate task imports and Calendar events during retries.
- Track actual goal progress separately from task completion.

## Privacy and account isolation

AI processing mode, cloud sync, and Calendar access are independent choices. Keep productivity data on-device by default. Google sign-in does not authorize sync or upload of existing local data. Sync is off by default and requires explicit consent.

- Keep guest and account data isolated; never expose one account's cached data to another account.
- Keep cloud sync off by default and show an explicit consent notice disclosing that enabled Firestore sync stores workspace records (including raw notes, drafts, reflections, AI preferences, and active timer state).
- Do not include personal content in analytics or error logs.
- AsyncStorage is not encrypted storage. Never use it for credentials, access tokens, or secrets. Use supported authentication SDK persistence and secure platform storage where required.
- Optional cloud sync must enforce account ownership with user-scoped Firestore rules.
- Provide data export and deletion as specified in the product requirements.

## Authentication, security, and Calendar

Use Firebase Authentication for Google sign-in and provide device-local guest use. Do not implement custom password authentication. Request Calendar permission separately through supported native OAuth flows.

Never embed service-account credentials, OAuth client secrets, or private API credentials. Use official client SDK configuration where appropriate; public Firebase client configuration is not a server secret. Keep privileged operations on a secure backend. Apply App Check and user-scoped Firestore rules where supported and required.

Publish only explicitly approved focus sessions after reviewing event details. Use Calendar reminders for phone notifications. Make publishing retry-safe to avoid duplicate events. No two-way Calendar synchronization in the MVP.

## TypeScript and verification

Keep strict mode enabled, avoid `any`, keep types readable, and validate external data at runtime. Follow lint, typecheck, and documentation lookup requirements in [AGENTS.md](../AGENTS.md). Mocks and emulator behavior alone cannot establish native inference support; use [the verification checklist](VERIFICATION.md).
