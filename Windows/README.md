# Choghok for Windows

[Download installer](https://github.com/ohmydevops/choghok/releases/download/windows-v1.4.1/Choghok-Setup-x64.exe) · [Portable ZIP](https://github.com/ohmydevops/choghok/releases/download/windows-v1.4.1/Choghok-Portable-x64.zip) · [فارسی](README.fa.md)

Offline transcription, live captions and dictation for Windows 10/11 x64.

<details>
<summary>Install and run</summary>

Run the installer for your user account or extract the portable ZIP to a writable folder. Both builds are unsigned. WebView2, .NET Framework 4.8 and Media Foundation are required. Windows N may need the Media Feature Pack. Supported formats depend on installed codecs.

Both editions check [choghok.fun](https://choghok.fun/updates.json) for updates at launch. After the background download is verified, select **Exit and install update** at the top of the window or quit normally to install it. Minimizing to the tray keeps Choghok running. The updater verifies the signed release information and archive checksum before replacing app files. Installed languages and settings are preserved. You can keep working offline.

The installer adds a Start menu shortcut and offers a desktop shortcut. In Settings, both editions can start in the tray at sign-in without recording. This is off by default. Turn it off before moving the portable folder or uninstalling. It uses a shortcut in the current user's Startup folder.

Minimize to the tray and double-click the icon to restore. Closing the window quits by default. Choose **Minimize to tray** to keep recordings running when you click ×. To quit or apply pending updates, right-click the tray icon and choose **Exit**.

To uninstall, exit and remove %LOCALAPPDATA%\Programs\Choghok and its shortcuts. Settings and models remain in %LOCALAPPDATA%\Choghok. Portable mode keeps them in Data beside the executable.

</details>

<details>
<summary>Shortcuts and privacy</summary>

Select the spoken language before recording. Persian is included. Other packs download once. Drop multiple recordings to combine their transcripts.

For important meetings or interviews, choose the original audio or video file. Choghok processes each speech segment in context, so the transcript may be more accurate than live captions.

- **Ctrl + Alt + Space** starts or stops floating dictation.
- **Ctrl + Alt + V** pastes the full transcript into the focused field, replacing the clipboard. Use manual copy if a shortcut is unavailable.
- Live captions capture the default playback device. Get permission before transcribing a meeting.

The app keeps no transcript history. Save or copy your text before closing.

</details>

<details>
<summary>Build and test</summary>

Run ./build.ps1 in PowerShell 7 on Windows x64. Run ./package.ps1 to create and verify the installer payload and build the portable archive. The first build downloads pinned NuGet packages. No Android checkout is needed.

Run dist\Choghok.exe --test "C:\path\sample.wav" on a nonprivate Persian fixture. Test mode writes logs, a screenshot, a Word file and a PDF in TestData beside the executable. It transcribes the fixture twice, then feeds it through the live caption pipeline. It does not capture device audio. For English, place the matching en-ru-uk.tzf.pack under TestData\models and append en to the command. Use only test fixtures.

The Windows host uses C# and WebView2, NAudio and Windows Media Foundation. The UI, Persian model, language manifest, VAD and WebAssembly are local copies of the Choghok Android assets. See LICENSE and ui/licenses for notices. The Windows binaries are unsigned.

</details>

<details>
<summary>GitHub Actions</summary>

[Windows build](https://github.com/ohmydevops/choghok/actions/workflows/windows.yml) runs when Windows sources change on main, on manual dispatch, and on Windows version tags. Open a successful run and download **Choghok-Windows-x64** from Artifacts. It contains the installer, portable archive and checksums.

To prepare a release, push a tag such as `windows-v1.4.1` from the reviewed commit. The owner’s tag creates a draft for review. Existing releases stay unchanged. Verify the files, update the root download links and publish the draft. Android uses its own tags.

After publishing a stable version, run `./packaging/Sign-Update.ps1 -Version 1.4.1` with its version number in PowerShell 7. Commit the resulting `docs/updates.json` with the website download links. This publishes the update to existing clients. The signing key is protected by Windows DPAPI under the release owner’s profile at `%LOCALAPPDATA%\ChoghokSigning\windows-update-v1.dpapi`. Preserve that profile and its recovery material. Never commit the private key.

</details>
