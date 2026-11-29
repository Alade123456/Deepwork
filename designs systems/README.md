# Deep Work design system

Use the screen PNGs as visual references when implementing the Android UI. Each PNG shows a single Stitch screen in its initial state at 2× scale. Longer screens include the full scrollable content.

## Typography

Use **Plus Jakarta Sans** for headings, body copy, buttons, form labels, and navigation. Use bold or extra bold for headings, medium for body copy, and bold for action labels. Use **Space Mono** for timers, prominent numerals, and compact metadata such as timestamps, durations, and progress counts. Use regular for secondary metadata and bold for prominent values.

The [bundled fonts and licenses](../assets/fonts/) come from the supplied archives. The [app theme](../src/constants/theme.ts) defines the shared text styles. Use `ThemedText` with `metadata`, `numeral`, or `timer` for those roles.

## Screen index

### Daily planning

- [1.1 Splash](screens/1.1_splash.png)
- [1.2 Sign In](screens/1.2_sign_in.png)
- [1.2b Sign-up](screens/1.2b_sign_up.png)
- [1.3 Today](screens/1.3_today.png)
- [1.4 Plan My Day](screens/1.4_plan_my_day.png)
- [1.5 Daily Reflection](screens/1.5_daily_reflection.png)

### Goals

- [2.1 Goals](screens/2.1_goals.png)
- [2.2 Add Goal](screens/2.2_add_goal.png)
- [2.3 AI Coach Question](screens/2.3_ai_coach_question.png)
- [2.4 Review Your Goal](screens/2.4_review_your_goal.png)
- [2.5 Goal Detail](screens/2.5_goal_detail.png)

### Brain dump and focus

- [3.1 Brain Dump](screens/3.1_brain_dump.png)
- [3.2 Brain Dump Results](screens/3.2_brain_dump_results.png)
- [3.3 Focus Setup](screens/3.3_focus_setup.png)
- [3.4 Focus Running](screens/3.4_focus_running.png)
- [3.5 Focus Complete](screens/3.5_focus_complete.png)

### Habits, Calendar, and settings

- [4.1 Habits](screens/4.1_habits.png)
- [4.2 Add Habit](screens/4.2_add_habit.png)
- [4.3 Publish to Google Calendar](screens/4.3_publish_to_google_calendar.png)
- [4.4 Settings](screens/4.4_settings.png)
- [4.5 AI Privacy](screens/4.5_ai_privacy.png)

### Additional states

- [5.1 Today, Planned](screens/5.1_today_planned.png)
- [5.2 Brain Dump, Request Failed](screens/5.2_brain_dump_failed.png)
- [5.3 AI Unavailable](screens/5.3_ai_unavailable.png)
- [5.4 Calendar Published](screens/5.4_calendar_published.png)
- [5.5 Focus Break](screens/5.5_focus_break.png)

The [original Stitch HTML](source/) keeps its original font and asset links. The PNGs use the supplied fonts and the [local illustration](source/assets/monochrome-man-with-laptop-and-headphones.png) for Splash and Sign In.
