<h1 align="center">چُغُک · Choghok</h1>
<p align="center">Offline speech to text for Android and Windows</p>

<p align="center">
  <a href="https://github.com/ohmydevops/choghok/releases/download/v1.2/Choghok-1.2.apk"><img width="150" height="35" alt="Download Android APK" src="docs/android.svg"></a>
  &nbsp;
  <a href="https://github.com/ohmydevops/choghok/releases/download/windows-v1.2.0/Choghok-Setup-x64.exe"><img width="150" height="35" alt="Download Windows x64 installer" src="docs/windows.svg"></a>
</p>

<p align="center">
  <a href="https://github.com/ohmydevops/choghok/releases/download/windows-v1.2.0/Choghok-Portable-x64.zip">Portable Windows ZIP</a>
  · <a href="https://github.com/ohmydevops/choghok/releases">Releases and checksums</a>
</p>

<p align="center" dir="rtl">گفتار، فایل صوتی و ویدیو را روی دستگاهت به متن تبدیل کن. فارسی همراه برنامه است و زبان‌های دیگر فقط یک بار دانلود می‌شوند.</p>

<p align="center"><img src="Android/docs/choghok.svg" width="100%" alt="You speak. Choghok writes. 73 speech languages."></p>

Record a voice note, transcribe a meeting or follow a video with live captions. Copy the text or save a PDF or Word document. Audio is processed locally. Choghok keeps no transcript history, so save your text before closing.

| Platform | Download | Source and build instructions |
| --- | --- | --- |
| Android 9+ | [APK · 1.2 · 44 MiB](https://github.com/ohmydevops/choghok/releases/download/v1.2/Choghok-1.2.apk) | [Android](Android/) |
| Windows 10/11 x64 | [Setup · 1.2.0 · 39 MiB](https://github.com/ohmydevops/choghok/releases/download/windows-v1.2.0/Choghok-Setup-x64.exe) · [Portable ZIP](https://github.com/ohmydevops/choghok/releases/download/windows-v1.2.0/Choghok-Portable-x64.zip) | [Windows](Windows/) |

## Windows

Drag files into the window or use **Live captions** to transcribe the default playback device. Press **Ctrl + Alt + Space** to start or stop floating dictation. **Ctrl + Alt + V** inserts the transcript into the focused text field and replaces the clipboard.

Windows builds are unsigned. They require WebView2, .NET Framework 4.8 and Media Foundation. Extract the complete portable ZIP to a writable folder before running Choghok.exe.

<img src="docs/windows-light.png" width="100%" alt="Persian interface with recording, file import and floating controls">

<details>
<summary>Windows in dark mode</summary>
<img src="docs/windows-dark.png" width="100%" alt="English interface in dark mode">
</details>

## Android

Choose a speech language, then record or open a file. Floating captions for device audio require Android 10+ and permission to capture eligible playback.

<p align="center">
  <img width="30%" src="Android/docs/1.2/home.png" alt="Persian home screen">
  <img width="30%" src="Android/docs/1.2/video.png" alt="Live video captions">
  <img width="30%" src="Android/docs/1.2/chat.png" alt="Floating dictation">
</p>

[Android guide](Android/docs/1.2/guide.png) · [TinyASR](https://github.com/dkaraush/tinyasr) · [License](LICENSE)
