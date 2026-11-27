# Deep Work — Verification and Delivery

These are acceptance criteria, not evidence that features work. Leave items unchecked until relevant behavior is verified. Record the build/commit, environment, device where relevant, scenario, observed outcome, and remaining limitations when reporting results. Never record personal productivity content or credentials in evidence or logs.

## Baseline checks

- [ ] Read applicable [engineering instructions](../AGENTS.md), [product requirements](PRODUCT.md), and [integration constraints](ENGINEERING.md).
- [ ] Run `npm run lint` and `npx tsc --noEmit` from the project root; fix relevant errors and report blockers truthfully.
- [ ] Verify changed behavior end to end, including relevant loading, empty, success, and failure states.
- [ ] Match approved layouts, typography, spacing, colors, radii, and assets; resolve missing or contradictory guidance before finalizing affected UI.
- [ ] Check Android system bars, keyboard, back behavior, touch targets, contrast, and focused-flow navigation.

The starter currently lacks ESLint dependencies/configuration. Expo lint can attempt to install them automatically even in CI mode; obtain approval for that setup before rerunning it. A blocked lint check must be reported rather than marked passed.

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
- [ ] Confirm raw brain dumps/coaching drafts are not stored in Firestore and personal content is absent from analytics/error logs.
- [ ] Confirm AsyncStorage contains no credentials, tokens, or secrets and supported auth persistence is used.
- [ ] Verify App Check where supported/required and Firestore rules: an owner can access permitted records, another user cannot, and unauthenticated access is denied for account-owned records.
- [ ] Verify data export and deletion for applicable local and enabled cloud data.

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
