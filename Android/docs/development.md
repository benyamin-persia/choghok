# چُغُک · Choghok

An on-device dictation and media transcription app for Android. Persian and English UI, with 73 speech languages across 94 speech, dialect and script options. Search by localized or native name. The UI defaults to Persian and has an automatic system language option. Appearance follows Android unless overridden. Select one spoken language before recording or opening a file. Text is read-only and can be copied or shared. The app keeps preferences but does not save a transcript history.

## Build

Use JDK 17+ (tested with Android Studio JBR), Android SDK 37.0 and build tools 36.0.0. Set ANDROID_HOME or create a local.properties with sdk.dir. Build with ./gradlew assembleDebug or gradlew.bat assembleDebug. Minimum Android API 28. Use an updated Android System WebView with WebAssembly support. Only Persian is bundled by default. The language picker downloads optional packs once over HTTPS and verifies their SHA-256 before installation. Shared languages use one file. Use clean assembleDebug with -PbundleLanguages=bilingual (adds English/Russian/Ukrainian), standard (also Turkish/Azerbaijani/Arabic), or extended (also French/German/Spanish/Italian/Portuguese).

Kotlin manages the Android lifecycle, microphone and picker. Decoder.java reads the first audio track via Android MediaCodec and converts it to 16 kHz mono. The local HTML/JS interface runs a single-threaded TinyASR WebAssembly worker. No remote pages are loaded. The main microphone session ends when the activity stops. Floating dictation and device captions use an explicit foreground service with an overlay, a stop control and a notification. Closing the window discards its text. Copy before closing. Screen off stops capture. Android 10+ playback capture needs fresh projection consent and works only for eligible media. No virtual display is created. Actual file support depends on device codecs.

## Live regression checks

Run node bench/live.cjs for partial and commit handling. To exercise the Android streaming UI with the existing debug fixture, pass both --ez fixture true and --ez streamFixture true to the activity after placing sample.wav in the debug app's files directory. Check partialUpdates in TinyBench and compare the final text with file mode.

Test both overlay modes over another app. Drag, minimize, expand, stop, copy and close. Confirm that stopping device captions releases MediaProjection and stopping dictation releases the microphone. Check denial of each permission and silence from restricted players.

## Reproducing the Persian check

- Install the debug APK on a dedicated device, select Persian and leave it unlocked. The benchmark restarts this app for each clip. Use Python 3.11+ and adb on PATH.
- From https://huggingface.co/datasets/google/fleurs/tree/main/data/fa_ir get test.tsv and the first 5000001 bytes of audio/test.tar.gz (HTTP Range bytes=0-5000000). Put both under bench/. No speech dataset is redistributed.
- Run python bench/extract.py then python bench/run.py SERIAL 0 1 2 3 4 5 and python bench/score.py SERIAL. Only public test clips should be used with this debug path. It logs fixture results to logcat. Normal runs do not log transcripts.
- The first six complete test clips ran on SM-S918B in 30.82 seconds for 85.62 seconds of audio including model initialization, excluding app launch. 9 word edits / 143 normalized words (6.29% WER). The score normalizes Persian digits, Arabic kaf/yeh, punctuation and half-spaces. Small sample of read speech, not a general benchmark. Emulator results differed from the physical device including empty output on a video fixture.
- node bench/smoke.cjs exercises file and streaming sessions for the full catalog after checkout of the pinned TinyASR repository under upstream/. Without that checkout, pass bundled codes, e.g. node bench/smoke.cjs fa en tr ar. It looks for optional language_region.wav fixtures (16 kHz mono PCM16, 44 byte WAV header) and uses silence for languages without samples. This is not an accuracy evaluation.

## Licensing and attribution

GPL-3.0-or-later. See LICENSE. The included WebAssembly binary, VAD and six repository language packs are from [TinyASR](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b) and [TelegramMessenger/TinyASR](https://huggingface.co/TelegramMessenger/TinyASR). The .pack files are the original gzip files renamed for Android packaging. engine.js adapts the upstream demo worker. See upstream web/build.sh for WebAssembly build instructions and the model card for checkpoints and training data attribution. Vazirmatn from Google Fonts is bundled under SIL Open Font License 1.1 (assets/licenses/OFL.txt). Gradle wrapper from gradle/gradle v9.6.0 (Apache-2.0).

## Files, language and privacy

The language menu defaults to Persian. Select the main language manually. Each session uses one language. The app does not detect language or switch languages mid-recording.

Tap the PDF or Word icon below the transcript to name, save or share a PDF or DOCX. Share sends plain text. The source name is shown in the app. Files created for sharing are in a private cache, with read permission for the receiving app. Old shared items are eligible for cleanup during a later share after 24 hours. Saving or sharing outside the app is controlled by the user. The INTERNET permission is used for language downloads. Audio and transcripts stay on the device unless shared by the user.
