# Choghok for Windows

[Download installer](https://github.com/ohmydevops/choghok/releases/download/windows-v1.5.2/Choghok-Setup-x64.exe) · [Portable ZIP](https://github.com/ohmydevops/choghok/releases/download/windows-v1.5.2/Choghok-Portable-x64.zip) · [فارسی](README.fa.md)

Offline transcription, live captions and dictation for Windows 10/11 x64.

![Transcript in Choghok for Windows](../docs/sample-en.png)

Turn on **Choghoki mode** at the top of the window and select **Start recording**. The bird types your speech on paper, appending each recording to the transcript. Drag to rotate, scroll to zoom and double-click to reset the view. The speaker button turns on typewriter sounds. Press **Esc** to edit or save in the main view. Switching views keeps your recording running.

![Choghok typing a transcript offline in Choghoki mode](../docs/windows-studio-en.png)

<details>
<summary>Install and run</summary>

Run the installer for your user account or extract the portable ZIP to a writable folder. Both builds are unsigned. WebView2, .NET Framework 4.8 and Media Foundation are required. Windows N may need the Media Feature Pack. Supported formats depend on installed codecs.

Both editions check [choghok.fun](https://choghok.fun/updates.json) at launch and every 30 minutes while running. You can also check from Settings. When an update is available, choose **Download** or **Later**. Save your work first. The progress bar shows the percentage, with download speed and file size below it. The download and verification temporarily block other actions. You can cancel the download.

Choose **Exit and install** to quit fully and install the verified update, even if the close button normally minimizes to the tray. **Later** leaves installation pending. The updater checks the signed release information and archive checksum. Settings and installed languages are preserved.

The installer adds a Start menu shortcut and offers a desktop shortcut.

Minimize to the tray and double-click the icon to restore. Closing the window quits by default. Choose **Minimize to tray** to keep recordings running when you click ×. To quit without installing an update, right-click the tray icon and choose **Exit**.

To uninstall, exit and remove %LOCALAPPDATA%\Programs\Choghok and its shortcuts. Settings and models remain in %LOCALAPPDATA%\Choghok. Portable mode keeps them in Data beside the executable.

</details>

<details>
<summary>Shortcuts and privacy</summary>

Select the spoken language before recording. Persian is included. Other packs download once. Drop multiple recordings to combine their transcripts.

For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.

Open **Settings & help → Keyboard shortcuts** to see which shortcuts are available.

- **Ctrl + Alt + Space** starts or stops floating dictation.
- Press **Ctrl + Alt + D** in the destination field, speak and press again. The final text is typed without replacing the clipboard. If focus changes or the app ignores Unicode input, use manual copy.
- **Ctrl + Alt + V** pastes the full transcript into the focused field, replacing the clipboard. Use manual copy if a shortcut is unavailable.
- Live captions capture the default playback device. Get permission before transcribing a meeting.

Choose **Word** or **PDF** under the transcript, enter a filename and choose **Save** or **Save and share**. The installed version appears at the bottom of the main window.

The app keeps no transcript history. Save or copy your text before closing.

</details>

<details>
<summary>Build and test</summary>

Run ./build.ps1 in PowerShell 7 on Windows x64. Run ./package.ps1 to create and verify the installer payload and build the portable archive. The first build downloads pinned NuGet packages. No Android checkout is needed.

Keep the adjacent `docs/` directory in the checkout. The build copies the scene, fonts and typewriter sounds listed in `packaging/StudioFiles.txt` into the offline package along with their licenses. Run `node tools/windows-studio.cjs --ui Windows/dist/ui` from the repository root with the screenshot dependencies to check the 3D view and fallback.

Run dist\Choghok.exe --test "C:\path\sample.wav" on a nonprivate Persian fixture. Test mode writes logs, a screenshot, a Word file and a PDF in TestData beside the executable. It transcribes the fixture twice, then feeds it through the live caption pipeline. It does not capture device audio. For English, place the matching en-ru-uk.tzf.pack under TestData\models and append en to the command. Use only test fixtures.

The Windows host uses C# and WebView2, NAudio and Windows Media Foundation. For each file or live session, Windows samples CPU idle time and available physical RAM and selects 1–6 recognition threads. Beam width stays at 4. If shared memory or worker startup is unavailable, the single-thread engine runs instead. The threaded engine and helper code come from [TinyASR](https://github.com/dkaraush/tinyasr/tree/39021c5372df3d311c9968583c60331e03ab097b/web). Run `./tests/RecognitionResources.ps1` after building to check the selection rules. See LICENSE and ui/licenses for notices. The Windows binaries are unsigned.

</details>

<details>
<summary>GitHub Actions</summary>

[Windows build](https://github.com/ohmydevops/choghok/actions/workflows/windows.yml) runs when Windows sources change on main, on manual dispatch, and on Windows version tags. Open a successful run and download **Choghok-Windows-x64** from Artifacts. It contains the installer, portable archive and checksums.

To prepare a release, push a tag such as `windows-v1.5.2` from the reviewed commit. The owner’s tag creates a draft for review. Existing releases stay unchanged. Verify the files, update the root download links and publish the draft. Android uses its own tags.

After publishing a stable version, run `./packaging/Sign-Update.ps1 -Version 1.5.2` with its version number in PowerShell 7. Commit the resulting `docs/updates.json` with the website download links. This publishes the update to existing clients. The signing key is protected by Windows DPAPI under the release owner’s profile at `%LOCALAPPDATA%\ChoghokSigning\windows-update-v1.dpapi`. Preserve that profile and its recovery material. Never commit the private key.

</details>
