# Choghok for Android

[Download APK 1.4.8](https://github.com/ohmydevops/choghok/releases/download/v1.4.8/Choghok-1.4.8.apk) · Android 9+ · 37 MiB · [فارسی](README.fa.md)

Transcribe offline, caption videos or dictate directly into other apps.

<p align="center">
<a href="../docs/android-app.png"><img src="../docs/android-app.png" width="30%" alt="Recording, captions and voice typing on Android"></a>
<a href="../docs/android/typing-en.png"><img src="../docs/android/typing-en.png" width="30%" alt="Voice typing in another app"></a>
<a href="../docs/android/video-en.png"><img src="../docs/android/video-en.png" width="30%" alt="Live video captions"></a>
</p>

## Getting started

Persian is included. Download other languages once. To change the interface, go to **Settings & help → App language**.

When online, Choghok checks [choghok.fun](https://choghok.fun/updates.json) for updates at launch. On Android, choose **Download** or **Later**.

Open **Settings & help → Which permissions does Choghok need and why?** to see what each permission does or review [the Android source for this version](https://github.com/ohmydevops/choghok/tree/v1.4.8/Android).

For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.

- **Recording and files** — Choose the spoken language. Select **Tap to record**, **Audio file** or **Video**. Use **Save** for PDF or Word.
- **Android recording widget** — Open **Settings & help** and tap **Add quick recording widget**. Tap the bird on your home screen to start recording in the selected language.
- **Live captions (Android 10+)** — Tap **Device audio**, grant the requested permissions and play a video. Some apps block audio capture.
- **Voice typing (Android 13+)** — Tap **Voice typing**, enable **Choghok voice typing** in Accessibility and allow the microphone. Tap a text field in another app, tap the Choghok logo and speak. Tap the red button to finish.

On Android, each tool shows only the setup steps you still need. Tap a dimmed tool to see why it’s unavailable and what you can do instead.

The logo shows the speech language, for example FA or EN. Some fields insert text only at the end. Password fields are excluded. Tap **Voice typing** again in Choghok to turn it off.

[Voice typing walkthrough](../docs/android/guide-typing-en.png) · [Settings](../docs/android/settings.png) · [Languages](../docs/android/lang.png) · [Permissions](../docs/android/permissions-en.png)

<details>
<summary>Developer resources</summary>

[Build and tests](docs/development.md) · [Changelog](CHANGELOG.md) · [TinyASR](https://github.com/dkaraush/tinyasr) · [GPL-3.0](LICENSE)

</details>
