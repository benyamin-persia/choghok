# Choghok for Android

[فارسی](development.fa.md)

Build instructions, tests and credits.

<details><summary>Build</summary>

Use JDK 17+ (tested with Android Studio JBR), Android SDK 37.0 and build tools 36.0.0. Set ANDROID_HOME or create a local.properties with sdk.dir. Build with ./gradlew assembleDebug or gradlew.bat assembleDebug. Minimum Android API 28. Use an updated Android System WebView with WebAssembly support. Only Persian is bundled by default. The language picker downloads optional packs once over HTTPS and verifies their SHA-256 before installation. Shared languages use one file. Use clean assembleDebug with -PbundleLanguages=bilingual (adds English/Russian/Ukrainian), standard (also Turkish/Azerbaijani/Arabic), or extended (also French/German/Spanish/Italian/Portuguese).

Kotlin manages the Android lifecycle, microphone and picker. Decoder.java reads the first audio track via Android MediaCodec and converts it to 16 kHz mono. The local HTML/JS interface runs a single-threaded TinyASR WebAssembly worker. No remote pages are loaded. The main microphone session ends when the activity stops. Device audio uses a foreground service and a floating caption bar. Copy the text before closing the bar. Voice typing on Android 13+ uses an accessibility input method and a microphone foreground service. It inserts speech into the active text field, skips passwords and cancels capture on focus changes. Screen off stops capture. Android 10+ playback capture needs fresh projection consent and works only for eligible media. No virtual display is created. Actual file support depends on device codecs.

</details>

<details><summary>Live regression checks</summary>

Run node bench/live.cjs for partial and commit handling. To exercise the Android streaming UI with the existing debug fixture, pass both --ez fixture true and --ez streamFixture true to the activity after placing sample.wav in the debug app's files directory. Check partialUpdates in TinyBench and compare the final text with file mode.

Run node bench/panel.cjs to check Copy all. Drag, expand, stop, copy and close the caption bar. Check the typing button in a text field, switch fields during dictation and verify it stays hidden in password fields. Confirm that stopping device captions releases MediaProjection and stopping dictation releases the microphone. Check denial of each permission and silence from restricted players.

</details>

<details><summary>Reproducing the Persian check</summary>

- Install the debug APK on a dedicated device, select Persian and leave it unlocked. The benchmark restarts this app for each clip. Use Python 3.11+ and adb on PATH.
- From https://huggingface.co/datasets/google/fleurs/tree/main/data/fa_ir get test.tsv and the first 5000001 bytes of audio/test.tar.gz (HTTP Range bytes=0-5000000). Put both under bench/. No speech dataset is redistributed.
- Run python bench/extract.py then python bench/run.py SERIAL 0 1 2 3 4 5 and python bench/score.py SERIAL. Only public test clips should be used with this debug path. It logs fixture results to logcat. Normal runs do not log transcripts.
- The first six complete test clips ran on SM-S918B in 30.82 seconds for 85.62 seconds of audio including model initialization, excluding app launch. 9 word edits / 143 normalized words (6.29% WER). The score normalizes Persian digits, Arabic kaf/yeh, punctuation and half-spaces. Small sample of read speech, not a general benchmark. Emulator results differed from the physical device including empty output on a video fixture.
- node bench/smoke.cjs exercises file and streaming sessions for the full catalog after checkout of the pinned TinyASR repository under upstream/. Without that checkout, pass bundled codes, e.g. node bench/smoke.cjs fa en tr ar. It looks for optional language_region.wav fixtures (16 kHz mono PCM16, 44 byte WAV header) and uses silence for languages without samples. This is not an accuracy evaluation.

</details>

<details><summary>Licensing and attribution</summary>

GPL-3.0-or-later. See LICENSE. The included WebAssembly binary, VAD and six repository language packs are from [TinyASR](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b) and [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR). The .pack files are the original gzip files renamed for Android packaging. engine.js adapts the upstream demo worker. See upstream web/build.sh for WebAssembly build instructions and the model card for checkpoints and training data attribution. Vazirmatn from Google Fonts is bundled under SIL Open Font License 1.1 (assets/licenses/OFL.txt). Gradle wrapper from gradle/gradle v9.6.0 (Apache-2.0).

</details>

<details><summary>Files, language and privacy</summary>

The language menu defaults to Persian. Select the main language manually. Each session uses one language. The app does not detect language or switch languages mid-recording.

Tap Save below the transcript, choose PDF or Word and pick a destination. Share sends plain text. The source name is shown in the app. Files created for sharing are in a private cache, with read permission for the receiving app. Old shared items are eligible for cleanup during a later share after 24 hours. Saving or sharing outside the app is controlled by the user. The app uses INTERNET for language downloads and the shared update check at https://choghok.fun/updates.json. ACCESS_NETWORK_STATE lets it skip the check when offline. Recognition runs locally. Voice typing inserts text into the receiving app, which may store or sync it.

</details>

After publishing a stable Android APK, run `./Windows/packaging/Sign-Update.ps1 -AndroidVersion 1.4.8` from the repository root with the new version number. Commit `docs/updates.json` with the updated links. The script preserves the Windows entry and requires no Windows signing key for Android-only releases.
