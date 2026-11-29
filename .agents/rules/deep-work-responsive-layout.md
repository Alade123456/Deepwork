---
trigger: model_decision
description: "Apply whenever building or changing any Deep Work screen, component, sheet, dialog, layout, size, spacing, positioning, text or image sizing, or anything that depends on screen size, orientation, font scale or insets."
---
# Deep Work responsive layout rules

The Stitch screens are drawn at 412 x 915 dp. Use that size as the design reference. Every screen must adapt to any Android window without clipping, overlap, overflow or crashes.

## Mental model — Auto Layout

Treat every container like Figma Auto Layout. Specify direction, gap, padding and alignment, then decide which children are fixed, hug their contents or fill the available space. In React Native, use `flexDirection`, `gap`, `padding`, `alignItems`, `justifyContent`, `flexGrow`, `flexShrink` and `flexBasis`, with `minWidth`, `maxWidth`, `minHeight` and `maxHeight`.

## Never

- Do not hard-code screen-sized numbers such as `412`, `915`, `360`, `800`, `top: 150` or `height: 176` on content. Derive screen-dependent sizes from `useWindowDimensions` or the layout kit.
- Do not set fixed heights on anything that holds text. Use `minHeight`, padding and wrapping.
- Reserve `position: absolute` for deliberate overlays such as the clipped aurora ring, FAB, nav pill, toasts, sheets, scrims and spark effects. Anchor overlays to an inset or parent edge.
- Do not set pixel widths on text columns. Use `flex: 1` and `flexShrink: 1` so text wraps.
- Use safe-area insets for the status bar, gesture bar and cutout.
- Make content scroll when it can exceed the available height so everything remains reachable.

## Always

- Use the `Screen` wrapper on every screen for safe area, scrolling when needed, keyboard avoidance, bottom padding for the nav pill and FAB, and a centered max-width column on wide windows.
- Compute size classes from the current window width in dp. Compact is under 600, medium is 600 to under 840, and expanded is 840 and up. Flag tiny windows under 360 dp wide, short windows under 600 dp tall, and landscape orientation.
- Use 16 dp margins on tiny windows, 20 dp on other compact windows, 24 dp on medium windows, and 32 dp on expanded windows. Use an 8 dp grid for gaps.
- Center content and cap its width at 560 dp on medium and expanded windows. Cap sheets and dialogs at 480 dp wide.
- Allow text scaling. Set `maxFontSizeMultiplier` to 1.2 for timer and display text and 1.5 for titles. Let body text scale to 2.0 and reflow without truncation. Use `numberOfLines` only for non-essential text, with the full text in an accessibility label.
- Scale hero shapes from available space with minimum and maximum clamps. This applies to splash artwork, the Focus dial, orbs, rings, illustrations and cards.
- Compute grid column count with `floor(available width / minimum card width)`.
- Keep touch targets at least 48 dp at every size and font scale.
- Size images with `aspectRatio` and use `resizeMode="contain"`. Let the aspect ratio determine image height.
- Cap sheet height at 92% of the window height minus the top inset. Keep the footer visible, scroll the content inside the sheet, and account for the keyboard.
- Design for portrait phones first and support landscape and resized windows on every screen. Give Focus a dedicated landscape layout. Deep Work targets API 36. On Android 16, the system can override the manifest portrait lock and other size restrictions on displays with a smallest width of at least 600 dp. Compute the app's layout from its current window. Recheck the platform behavior when the target SDK changes. [Android 16 adaptive layout behavior](https://developer.android.com/about/versions/16/behavior-changes-16#adaptive-layouts)
- Give measured values safe defaults. Use those defaults until `onLayout` reports measurements and guard against division by unmeasured sizes. Wrap every screen in an error boundary.

## Verify

- Test these window sizes in dp: 320x568, 360x640, 360x800, 393x852, 412x915 (the reference), 440x956, 600x960 and 840x1280. Also test landscape at 600 dp and up, and resize the app window.
- Test at font scales 1.3 and 2.0 and with Android Display size set to Large.
- Check for clipping, overlap, overflow, crashes, and content that is hidden under a bar or unreachable.
