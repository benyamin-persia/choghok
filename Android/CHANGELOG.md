# Android changelog

[فارسی](CHANGELOG.fa.md)

<details open><summary>Version 1.4.8</summary>

- Tap the eraser to clear the current transcript and its details. It appears only when there is text. Saved files are unchanged.
- Added an illustrated voice typing guide and improved dictation and transcript recovery.

</details>

<details><summary>Version 1.4.7</summary>

- Speech recognition now uses a beam width of 4 for files and live captions.
- Supported WebViews use up to four threads according to available memory, processor count, battery saver and thermal status. Older WebViews keep using one thread.

</details>

<details><summary>Version 1.4.6</summary>

- Add the quick recording widget from **Settings & help** or your home screen’s widget picker.
- Tap the bird to open Choghok and start listening. The first time, allow microphone access if prompted.
- The widget shows the selected speech language and updates when you change it. The bird blinks and moves gently.

</details>

<details><summary>Version 1.4.5</summary>

- Short permission guides adapt to your Android version, device and current access.
- If microphone access was denied, Choghok shows how to allow it and resumes your task when you return from Settings.
- Tap a dimmed tool to see why it’s unavailable and what you can do instead.
- Stop voice typing or live captions directly from the home screen.

</details>

<details><summary>Version 1.4.4</summary>

- Reduced the corner radius of the recorder, transcript panel, buttons and help sheets.

</details>

<details><summary>Version 1.4.3</summary>

- At launch, Choghok checks choghok.fun for stable Android releases in the background. Choose **Download** to open the new APK in your browser or **Later** to dismiss. Installed languages work offline.
- **Settings & help** explains Android permissions and links to the source code for the installed release.
- The smaller APK still includes Persian. The guide recommends opening the original recording for important meetings.

</details>

<details><summary>Version 1.3</summary>

- **Voice typing (Android 13+)** replaces the floating Microphone tool. Choose a speech language, tap **Voice typing**, enable **Choghok voice typing** in Accessibility and allow the microphone. Tap a text field in another app, tap the Choghok logo and speak. Tap the red button to finish.
- **Live feedback** shows the language code and a moving sound meter. Compatible fields update as you speak. Some insert text only when you finish. Password fields are excluded.
- **Device audio (Android 10+)** still captions supported videos and podcasts. The illustrated guide covers both tools in English and Persian.

</details>

<details><summary>Version 1.2</summary>

What's new in 1.2

- **Live captions** display speech from videos, podcasts and voice messages while they play. Choose **Device audio**.
- **Floating dictation** lets you speak over other apps. Choose **Microphone**, then copy and paste the text into a chat or note.
- **Transcript review** lets you drag the bar, tap it to review earlier words and see the word count, or use **Copy all** to copy the entire session so far.
- **Live text** appears as you speak and updates as the recognizer refines its wording.
- **Illustrated instructions and simpler exports** show video and chat examples before capture. On the main screen, choose **Save** and select PDF or Word.

Device audio requires Android 10 or later and screen sharing consent. Some apps block capture. Speech processing stays on your device. Copy the transcript before closing the floating bar.

[Full comparison with 1.0](https://github.com/ohmydevops/choghok/compare/v1.0...v1.2)

</details>
