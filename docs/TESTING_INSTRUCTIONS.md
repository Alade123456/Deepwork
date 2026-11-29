# Judge testing instructions

**Release candidate.** Add the signed APK download and checksum to the README after the final verification. The judge APK uses guest mode and is free through 16 December 2026 at 11:00 pm Lagos time.

1. Download the signed Deep Work APK. On Android 8 or later, install it from Downloads and allow installation from that app if Android prompts. Open Deep Work and tap **Try without an account**.
2. For Nano 4, use a compatible physical Android phone with updated AICore. Enable **AICore Developer Preview**, accept the terms, and download the supported model on Wi-Fi. In Today → Settings → AI diagnostics, wait for **Available** and check the SDK-reported model name. [Device setup](https://developers.google.com/ml-kit/genai/aicore-dev-preview)
3. In Settings choose **Device only**, then turn on airplane mode. In Today → Brain dump enter “Outline the study guide on Monday. Draft three practice questions.” Tap **Find tasks**. The expected result on a verified compatible phone is an editable result with **On device**. Select an item and save it. Today should contain only the approved task.
4. On a phone without a ready Nano 4 model, connect to the internet, select **Hybrid**, and leave diagnostics on **Auto**. Enter synthetic Brain Dump notes, tap **Find tasks**, review the exact input, and tap **Allow cloud fallback**. The expected source is **Cloud**, with Hydrogen confirmed by SDK metadata when available. Use **Cloud only** as a separate diagnostic for connectivity and App Check.
5. Open Goals → **Add goal** to write a goal or use the coach. Apply a reviewed plan in Today and start a focus session. Pause it, close and reopen Deep Work, and use **Resume focus session**. Completing focus does not complete the task until you confirm.
6. Repeat with **Cancel** and **Use device only** in the review. Cancel keeps the notes and starts no request. Device only keeps the request on the phone. To check cloud connectivity failure, turn airplane mode on with **Cloud only** selected and approve a synthetic request. Use **Add tasks yourself** after the connection message. Return **Force path** to **Auto**.

Phones without a supported Nano model can try Hybrid with connectivity or use manual tools. Calendar and cloud sync are unavailable in this build. Google sign-in is optional for judging.
