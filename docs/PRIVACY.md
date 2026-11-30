# Deep Work privacy

| Data | Handling |
|---|---|
| Tasks, goals, focus sessions, habits and preferences | Stored on this phone in the selected local workspace. Guest and Google account workspaces use different keys. |
| Notes, coaching answers, and reflections | Stored locally as drafts or saved work. Hybrid asks you to choose on-device processing or approve sending the current request to Gemini when needed. |
| Device-only request input and output | Processed through the compatible on-device model. The app makes no cloud inference call for this mode. Firebase configuration, installation attestation, or account traffic are distinct from inference. |
| Hybrid request input and output | If you approve that request and Gemini Nano cannot finish it, Firebase AI Logic may send the current request to cloud Gemini. Google may use free-tier requests and responses to improve its services. Choose **Device only** (or **On device** for an individual request) for personal, confidential, or sensitive data. [Gemini API unpaid-service terms](https://aistudio.google.com/docs/terms#unpaid-services) |
| Google account information | Firebase Auth manages the credential. The workspace uses the account UID and can display a profile name. Sign-in by itself uploads no workspace content. |
| AI diagnostics | Up to ten request entries in memory with task name, source, mode, latency, and model name when available. Deep Work does not store AI prompt or response text in diagnostics or write them to application logs. |

Local workspace data uses Android app-private AsyncStorage. It is not separately encrypted by Deep Work. Firebase credentials are managed by the native Firebase Auth SDK. Cloud sync starts off. If you enable it, Firestore stores the workspace, including raw Brain dump notes, drafts, saved reflections, the AI mode preference, and timer state. This opt-in applies to workspace storage. Cloud AI asks separately before processing request input. Guests sync under an anonymous Firebase identity and can link Google to use the workspace on another phone. Turning off sync stops new uploads. Clearing local data leaves previously synced data in Firebase. Google Calendar remains unavailable.

To export or clear your local workspace, use Settings → Your data. An export can include private text and goes to the destination you select. Clearing a workspace does not delete the Google account. Select the account you wish to clear before confirming.
