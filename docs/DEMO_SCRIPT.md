# Android demo script

Target runtime 2:45. Record these scenes only after the associated tests pass on the signed Android release. Expected results below are capture instructions. See [judge tests](TESTING_INSTRUCTIONS.md) and [submission evidence](SUBMISSION_CHECKLIST.md).

| Time | Screen and taps | Expected screen and voiceover |
|---|---|---|
| 0:00–0:18 | Show the physical phone, open Deep Work, tap **Try without an account**. | Today opens. “Deep Work turns rough notes and big goals into a focused day. It’s for people who need a planner to keep working on an unreliable connection.” |
| 0:18–0:38 | Today avatar → **AI diagnostics**. Show available model and the SDK model name. Cut to the AICore preview model detail on the physical phone. | Match the reported Nano 4 variant. “Firebase AI Logic can run this planner on the phone using Gemini Nano through AICore.” |
| 0:38–1:08 | Back to Settings → **Device only**. Turn on airplane mode. Today → **Brain dump**. Paste the offline snippet and tap **Find tasks**. | Show real **On device** badge with airplane mode visible. “This request ran on the phone with the connection off. The label comes from Firebase’s response.” |
| 1:08–1:30 | Deselect one task, edit another, then tap **Save**. Return to Today. | Only approved actions appear. “The proposal is editable. Deep Work adds a task when I choose to save it.” |
| 1:30–2:00 | On a connected phone without a ready Nano 4 model, enable **Hybrid** and leave diagnostics on **Auto**. Submit the cloud snippet, review the input, then tap **Allow cloud fallback**. | Show the **Cloud** badge and metadata. “When Gemini Nano is unavailable, Hybrid can use Google’s cloud after I review the input and allow fallback.” |
| 2:00–2:30 | Select **Cloud only** in diagnostics, switch on airplane mode, and allow cloud fallback for the manual-recovery snippet. Tap **Add tasks yourself**, enter the task and save. | Show the connection error and matching notes. “If the request can’t run, my notes are still here and I can keep planning.” |
| 2:30–2:45 | Today → start focus from the task. Show pause or resume. Restore connectivity and return diagnostics to **Auto** after recording. | “Deep Work helps me turn an idea into something I can do now, whether I’m online or offline.” |

Source evidence is the SDK result in the app and the [native generation call](../modules/deep-work-ai/android/src/main/java/expo/modules/deepwork/DeepWorkAiModule.kt). Include release screenshots only after the corresponding tests pass.
