# Choghok maintenance

Android and Windows ship independently. A website or README change alone does
not require an app release. Follow the requested scope for pushes, publication
and installation. Report each of those outcomes separately.

## Screenshots and documentation

- Check the screenshots on every release. Refresh affected screens when the
  UI changes. The site and both root READMEs share the PNGs in `docs/`.
- Run from the repository root with Node, Chrome and Playwright Core. In
  PowerShell, install the capture dependency outside the checkout if needed.

  ```powershell
  $deps = Join-Path $env:TEMP 'choghok-capture'
  npm install --prefix $deps --ignore-scripts playwright-core@1.66.1
  $env:NODE_PATH = Join-Path $deps 'node_modules'
  node tools/screenshots.cjs
  ```

  Pass `android` or `windows` to refresh just one platform. The script renders
  the real WebView HTML with simulated native bridges and sample text. It
  overwrites the gallery PNGs in place. Use a device for native permission
  screens and system overlays. Never capture private recordings or messages.
- Review Persian and English images for clipping, incorrect language, empty
  dialogs and stale labels. Check extra images referenced by platform READMEs
  separately. Keep the root README image pairs borderless and equal in height,
  with relative paths and localized alt text.
- Update `README.md`, `README.fa.md` and the affected platform READMEs together.
  Check the five homepages in `docs/{index,fa,ar,ru,tr}.html`, the download
  links in `docs/details.{html,js}` and the matching gallery and guide
  fragments in `docs/content/` for URLs, version labels in all numeral
  systems, dimensions and cache query strings.
  Bump CSS/JS query strings when their contents change.
- Keep Studio within a single viewport. Check playback, the timed paper text,
  drag rotation, gentle zoom, reset after 3 seconds of inactivity, reduced motion
  and the no-WebGL fallback.
  Refresh both PNG fallback images and their transparent AVIF versions
  (original dimensions, 4:4:4, quality 70) when the model or preview text changes.
  Check that automatic locale selection downloads only one poster, and that
  the speech sample does not download until playback. Keep
  source credits with speech samples and use plain ه for Persian ezafe.
- Test both gallery tabs at phone and desktop widths in all five locales.
  Check image loading, swipe, zoom, keyboard navigation, closing and focus
  return. Confirm that the README image links resolve in the same commit.

## Link previews

- After Studio artwork or copy changes, serve `docs/` on localhost with the
  same Playwright setup as above and run `node tools/social.cjs`. Set
  `STUDIO_URL` for a port other than 4318. Inspect the five pairs of 1200×630
  cards at mobile width. Regenerate previews after home or web app copy edits
  and whenever the details layout changes.
- Edit the shared details layout in `docs/details.html`. Run
  `node tools/metadata.cjs` to regenerate the four localized details pages
  and the static social tags for all pages. Check the canonical links, image
  URLs and locale tags in the delivered HTML without JavaScript.

## Release sequence

1. Inspect the worktree, remote tags and published releases. Keep unrelated
   edits intact. Do not reuse an existing release tag or overwrite its files.
2. Android uses `versionName` and increasing `versionCode` in
   `Android/app/build.gradle.kts`. Add entries to both Android changelogs,
   preserving historical entries. Run `./gradlew assembleDebug` in Android.
   Windows uses both four-part versions in `Windows/Version.cs` with a final
   zero. About reads the assembly version. Run `./build.ps1` in Windows and
   check the full version in both languages.
3. Push the reviewed release commit to main and tag that commit for the
   requested platforms. Android uses `vX.Y.Z` and Windows uses
   `windows-vX.Y.Z`. Monitor the tag runs of `release.yml` and `windows.yml`.
   A successful main build alone does not create a release.
4. Review the drafts, bilingual notes, APK signing check, installer, portable
   ZIP and checksums as applicable. Publish the requested stable releases.
   Keep Android as GitHub Latest and publish Windows with `--latest=false`.
5. After the assets are public, run the following from the root in PowerShell 7.
   Omit the flag for an unchanged platform. Use the actual versions.

   ```powershell
   ./Windows/packaging/Sign-Update.ps1 -Version $windowsVersion -AndroidVersion $androidVersion
   ```

   This generates `docs/updates.json` from release metadata. Never hand-edit
   the signed fields. Keep signing keys, passwords and local backups outside
   the repository. Android signing runs in GitHub Actions. Windows update
   signing requires the release owner's Windows profile.
6. Push the feed with the verified public links, screenshots and documentation.
   Wait for Pages, then check the live pages and `https://choghok.fun/updates.json`.
   Compare the Windows size and SHA-256 with the public portable ZIP and verify
   the signature with the application public key. Confirm the worktree and
   remote commit, and report any remaining deployment or cache delay.
