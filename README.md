# Deep Work

Deep Work is a native Android productivity app being built for the #BuildHybridAI 2026 hackathon. It helps people turn ambitions into SMART goals, break them into daily tasks, and follow through with focused work.

**Core journey:** Set a goal → clarify it with AI → approve next steps → plan today → focus → reflect.

The intended experience is calm, clean, and professionally designed. Genuine Firebase AI Logic hybrid inference is a core requirement.

## Current status

The repository contains an Expo starter with Expo Router, TypeScript strict mode, sample screens, and starter assets. The manifest specifies Expo 58, React Native 0.88, and React 19.3. Product features and approved final designs are pending implementation.

NativeWind v5 RC0 is configured with Tailwind CSS v4 and the matching React Native CSS engine. Zustand, AsyncStorage, Firebase Authentication, Firebase AI Logic, App Check, and optional Firestore sync are planned; they are not installed in the current manifest. Google sign-in, Calendar publishing, local inference, cloud fallback, and offline AI have not been verified. Dependency additions require approval under [the engineering instructions](AGENTS.md).

## Local setup

Run commands from this directory (`Deepwork/`):

```bash
npm install
npm start
```

To open the development server for Android:

```bash
npm run android
```

This starts Expo for an Android target; it does not produce an installable release build. Expo Go can preview supported starter functionality but must not be assumed to support the required native AI integration.

Before implementing AI, verify official Firebase Android hybrid APIs, supported devices, native SDK requirements, and the smallest viable React Native bridge. Explain any bridge or stack adjustment before proceeding. Prove genuine local inference and permitted cloud fallback on a compatible physical Android device. Native modules unavailable in Expo Go require a development build; native integration and EAS configuration remain pending.

## Styling

The setup follows the [NativeWind v5 installation guide](https://www.nativewind.dev/v5/getting-started/installation), using exact versions `nativewind@5.0.0-rc.0`, `react-native-css@3.1.0-rc.0`, `tailwindcss@4.1.12`, and `@tailwindcss/postcss@4.1.12`. Lightning CSS is pinned and overridden to `1.30.1`.

`metro.config.js` wraps Expo's default configuration with `withNativewind`. `postcss.config.mjs` enables Tailwind. The root layout imports `src/global.css` and loads the bundled fonts. `nativewind-env.d.ts` supplies the v5 types and is included by `tsconfig.json`. Babel uses Expo's default preset without a custom config.

The starter home screen uses `className` for its outer layout and title alignment. After changing the styling configuration, restart Metro with:

```bash
npx expo start --clear
```

## Checks

```bash
npm run lint
npx tsc --noEmit
```

ESLint and the SDK-compatible Expo configuration are installed with approval. The web tab button uses the native element ref type expected by Pressable, and the web color-scheme hook uses React's hydration snapshots.

Verified on Windows on 2026-11-25: lint, TypeScript checking, Tailwind utility generation, native CSS compilation, and Android/web bundle exports passed. Physical-device rendering and native inference remain unverified.

## Documentation

- [Project-wide engineering instructions](AGENTS.md)
- [Product requirements, user flows, and design rules](docs/PRODUCT.md)
- [Stitch screen PNGs and typography](designs%20systems/README.md)
- [Architecture, privacy, persistence, and native integrations](docs/ENGINEERING.md)
- [Acceptance checks, physical-device evidence, and delivery](docs/VERIFICATION.md)

AI processing mode, optional cloud sync, and Calendar access are separate choices. Personal productivity data stays on-device by default, and AI proposals require approval before saving.

## Delivery and license

An installable Android build, installation/judging instructions, screenshots, a public English demo video under three minutes, and Devpost submission remain pending. Verify current official hackathon requirements before final submission; see the [delivery checklist](docs/VERIFICATION.md#hackathon-delivery).

The existing [MIT license](LICENSE) retains its Expo attribution. Public repository availability and final submission readiness have not been verified.
