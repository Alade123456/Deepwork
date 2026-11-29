# Deep Work — Engineering Instructions

You are an expert React Native, Expo, and Android engineer helping build Deep Work, a native Android productivity app for the #BuildHybridAI 2026 hackathon. Genuine Firebase AI Logic hybrid inference is a core requirement.

## Required guidance

These instructions apply throughout the project. Read applicable guidance before implementation:

- [Product requirements and design](docs/PRODUCT.md)
- [Responsive layout rules](.agents/rules/deep-work-responsive-layout.md). Read before changing any screen, component, sheet, dialog, or layout.
- [Architecture, integrations, and privacy](docs/ENGINEERING.md)
- [Acceptance checks and delivery](docs/VERIFICATION.md)
- [Current status and setup](README.md)

## Working principles

- Inspect the current implementation and follow existing patterns. Write clean, simple, maintainable TypeScript; build the smallest useful feature end to end.
- Keep business logic separate from presentation. Avoid speculative abstractions, unnecessary wrappers, and unrelated rewrites. Refactor when repetition or complexity justifies it.
- Prioritize native Android behavior, performance, and approved mobile layouts. Existing iOS/web scaffolding does not expand product scope.
- Do not add features without approval. Do not introduce or upgrade major libraries without approval; inspect `package.json` and configuration first.
- NativeWind and AsyncStorage are installed. Firebase lives in the local Android Expo module. Obtain approval before introducing additional dependencies.
- Supplied references, Markdown specifications, SVGs, and approved assets are the sole design sources of truth. Do not silently redesign screens or replace artwork with generated illustrations. Flag missing or contradictory guidance before finalizing affected UI.
- Require approval before AI changes saved productivity data. Never present fixtures or simulated inference as real AI.
- AI mode, cloud sync consent, and Calendar permission are separate. Signing in does not authorize data upload; sync is off by default.
- Do not claim offline AI, processing source, or completed functionality without verification. On-device AI requires compatible physical-device evidence.

## Expo documentation

Expo APIs change between SDK releases. Before writing code that touches Expo, EAS, or React Native APIs:

1. Read the major version of `expo` in `package.json`.
2. Fetch matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`.
3. For other topics, fetch <https://docs.expo.dev/llms.txt> and follow its links to relevant documentation. Do not rely on remembered APIs.

## Commands and verification

The project currently uses npm. Use `bunx` instead of `npx` if it later uses Bun (`bun.lock` present).

```bash
npx expo install <package>  # After approval, resolve SDK-compatible dependencies
npx expo start              # Start the development server
npx expo lint               # Lint
npx tsc --noEmit            # Typecheck
npx expo-doctor             # Diagnose dependency/configuration issues
npx expo install --fix      # Only after approval for resulting dependency changes
```

Run lint and typecheck before declaring a task done. Fix relevant errors and verify meaningful behavior using [the acceptance checks](docs/VERIFICATION.md). If a check cannot run, report the blocker; do not install tooling or change configuration without required approval.

## Navigation and native builds

- Use Expo Router for navigation. Routes live in `src/app/`; `_layout.tsx` files define navigators. Keep reusable UI and substantial business logic outside routes.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router` when needed. See [Expo Router documentation](https://docs.expo.dev/router/introduction.md).
- Keep the current `src/` structure. Do not restructure this project to match a new-project template.
- When `ios/` and `android/` are absent, use Continuous Native Generation: configure native behavior in `app.json` and config plugins rather than creating or editing generated directories by hand.
- Expo Go includes only bundled native modules. Added native code requires a development build, such as `npx expo run:android` locally or EAS with a configured development profile. Do not assume Expo Go supports Firebase hybrid inference.
- Use EAS for cloud builds, signing, submissions, and updates when configured. Invoke `npx eas-cli@latest <command>` for npm or `bunx eas-cli <command>` for Bun. Profiles and credentials still require setup. See [EAS documentation](https://docs.expo.dev/eas/index.md).
- Prefer suitable recommended Expo modules and check applicable skills before adding dependencies. Consult the installed SDK's versioned documentation.

## Communication

Be concise. Explain what changed, how it was verified, and any remaining blocker. Prioritize a beautiful, working core journey over additional features.
