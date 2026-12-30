#!/bin/sh
# Native Choghok installer. Everything after the marker is a gzip archive.
set -eu
[ "$(uname -s)" = Linux ] || { echo "Linux required"; exit 1; }
case "$(uname -m)" in
  x86_64) arch=x64 ;;
  arm64|aarch64) arch=arm64 ;;
  *) echo "Unsupported CPU"; exit 1 ;;
esac
[ "$arch" = '@ARCH@' ] || { echo 'Download the matching CPU build.'; exit 1; }
umask 077
if [ "${1:-}" = --extract ]; then
  base=$PWD
else
  [ "$(id -u)" != 0 ] || { echo 'Run as your desktop user, without sudo.'; exit 1; }
  base="$HOME/.local/share/choghok-native"
  mkdir -p "$base"
fi
work=$(mktemp -d "$base/.install.XXXXXXXX")
trap 'rm -rf -- "$work"' EXIT
trap 'exit 1' INT TERM
tail -n +@LINE@ "$0" > "$work/data.tgz"
echo "@HASH@  $work/data.tgz" | sha256sum -c -
mkdir "$work/app"
tar -xzf "$work/data.tgz" -C "$work/app"
if [ "${1:-}" = --extract ]; then
  [ ! -e "$PWD/Choghok" ] || { echo 'Choghok already exists'; exit 1; }
  mv "$work/app" "$PWD/Choghok"
  echo 'Run ./Choghok/Choghok'
  exit 0
fi
launcher="$HOME/.local/bin/choghok"
apps="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$HOME/.local/bin" "$apps"
if [ -e "$launcher" ] || [ -L "$launcher" ]; then
  grep -qx '# Choghok Linux launcher' "$launcher" || { echo "Existing launcher: $launcher"; exit 1; }
fi
"$work/app/Choghok" --version || { echo 'Incompatible system libraries. See Linux/README.md for the source build.'; exit 1; }
version="0.2.0-${work##*.}"
dest="$base/$version"
mv "$work/app" "$dest"
cat > "$work/launcher" <<LAUNCH
#!/bin/sh
# Choghok Linux launcher
exec "\$HOME/.local/share/choghok-native/$version/Choghok" "\$@"
LAUNCH
chmod 755 "$work/launcher"
mv -Tf "$work/launcher" "$launcher"
cat > "$apps/fun.choghok.Choghok.desktop" <<DESKTOP
[Desktop Entry]
Type=Application
Name=Choghok
Name[fa]=چُغُک
Comment=Offline speech recognition
Exec="$launcher"
Icon=$dest/share/choghok/bird.svg
Categories=AudioVideo;Audio;Accessibility;
Terminal=false
StartupWMClass=Choghok
DESKTOP
echo "Installed. Start Choghok from Applications or $launcher"
exit 0
