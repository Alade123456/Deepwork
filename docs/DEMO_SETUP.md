# Prepare the Android demo

1. Use the signed judge APK on the compatible test phone. Back up personal app data before resetting if this is your own device. Set up the model and prove both AI paths using [judge testing instructions](TESTING_INSTRUCTIONS.md).
2. Set the device language to English. Silence notifications and hide previews. Charge the phone, set readable brightness, and keep portrait orientation. Use guest mode with synthetic data only.
3. Prepare these snippets before recording.

| Scene | Text to paste |
|---|---|
| Offline Brain Dump | Outline the study guide on Monday. Draft three practice questions. |
| Cloud Brain Dump | Draft a one-page portfolio outline. Pick three sample projects to describe. |
| Manual recovery | Update the practice schedule. |
| Goal answers if shown | Publish a study guide / Three worked examples / Two evenings of work / Next Friday |

4. Record with Android screen recording or use `adb shell screenrecord --time-limit 175 /sdcard/deep-work-demo.mp4`, then `adb pull /sdcard/deep-work-demo.mp4`. Record voiceover separately if the recorder does not capture it. Trim to 2:50 or less and publish publicly to YouTube.
5. Review the exported footage for account names, notification previews, certificate or debug data, actual model metadata, and legibility. Use footage of the actual signed release.

If Nano 4 or cloud attestation is unverified, leave the affected scene and the submission gate open. Mark any test rehearsal as a rehearsal.
