# Deep Work — Product and Design

## Purpose and scope

Deep Work is a native Android productivity app for the #BuildHybridAI 2026 hackathon. Help users turn ambitions into SMART goals and daily tasks, then follow through with focused work. Genuine Firebase AI Logic hybrid inference is required.

Core journey: Set a goal → clarify it with AI → approve next steps → plan today → focus → reflect.

Build the smallest useful version of each feature. Do not add extra features without approval. These requirements describe intended behavior, not completed functionality; consult the [README](../README.md) for status and [engineering guidance](ENGINEERING.md) for implementation constraints.

## Feature requirements

### Authentication

- Google sign-in through Firebase Authentication, with a secondary guest option for device-local use.
- Signing in must not automatically enable cloud sync or upload existing local data.
- Request Google Calendar permission separately.

### Today

- Three top priorities, a simple task list, and completion count.
- Contextual “Plan my day” AI action and Brain Dump entry point.
- Start a focus session from a task.

### Goals

- Manual or AI-assisted creation, with guided questions clarifying outcome, measurement, and deadline.
- An editable SMART-goal proposal, milestones, and daily next actions.
- User approval before saving AI suggestions.
- Track actual goal progress separately from completed tasks.

### Brain Dump

- Convert messy notes into suggested tasks.
- Let users edit and select suggestions before adding them.
- Leave uncertain dates or details unset or clearly marked.

### Focus

- Custom task duration, defaulting to 25 minutes; start, pause, resume, and end.
- Optional breaks and session recovery after app interruption.
- Record actual focused time. Never automatically complete a task when its timer ends.

### Habits

- Daily and weekly habits, simple completion tracking, and streaks.
- Brief optional AI reflections.

### Google Calendar

- Publish only explicitly approved focus sessions after review of event details.
- Use Calendar reminders for phone notifications and prevent duplicate events during retries.
- No two-way synchronization in the MVP.

### Settings

- Hybrid or device-only AI mode.
- Optional cloud sync, off by default.
- Calendar connection, account and sign-out, data export, and deletion.

## Consent and AI experience

Treat AI processing mode, cloud data synchronization, and Calendar access as three separate choices. Keep personal productivity data on-device by default. Explain cloud fallback before the first applicable AI request. Enabling sync requires explicit consent.

Keep AI contextual; do not make every screen a chat interface. Send only relevant context at each coaching step. Validate proposals and require approval before AI changes saved productivity data.

Display actual inference source using genuine SDK metadata:

- Compact labels: “On device” and “Cloud”.
- Expanded explanations: “Processed on device with Gemini Nano” and “Enhanced in the cloud”.

Keep actual processing source, local-model availability, network connectivity, and selected privacy mode distinct. Do not derive source from connectivity or settings. Clearly handle unavailable models, setup requirements, invalid output, and failed requests. Device-only mode must never silently use cloud inference. Do not claim offline AI before target-device verification.

## Design sources of truth

Supplied references, Markdown specifications, SVGs, and other approved assets are the sole sources of truth for design. Match approved layouts, spacing, typography, colors, radii, alignment, and proportions.

- Preserve supplied artwork. Do not replace it with generated illustrations or invent an unrelated visual direction.
- Flag missing or contradictory instructions before finalizing affected UI. Never silently change approved designs.
- The supplied splash illustration is a PNG; use its actual format. Do not treat it as an SVG unless an SVG is provided.
- The approved illustration has not been identified in this repository. Do not assume a starter splash asset is the supplied artwork.
- Existing screen batches remain provisional until approved design materials establish the final structure.

## UI and navigation

- Main navigation: Today, Goals, Habits.
- Hide bottom navigation during authentication and focused flows where approved designs specify it.
- Use Android mobile layouts, one visually dominant action per screen, short natural text, and generous spacing.
- Provide comfortable touch targets, accessible text and contrast, and correct system-bar, keyboard, and Android back behavior.
- Avoid dense dashboards, decorative metrics, excessive controls, and long explanations. Reveal optional details progressively.
