#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
case "$(uname -m)" in
 x86_64) arch=x64 ;;
 aarch64) arch=arm64 ;;
 *) exit 1 ;;
esac
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
if [[ "${CROSS_ARM64:-0}" == 1 ]]; then
  arch=arm64
  export PKG_CONFIG_LIBDIR=/usr/lib/aarch64-linux-gnu/pkgconfig:/usr/share/pkgconfig
  bash native/cross.sh "$stage"
else
  bash build.sh
  cmake --install build --prefix "$stage" --strip
fi
install -m 755 native/launcher.sh "$stage/Choghok"
dir=$(pkg-config --variable=libdir Qt6Core)
plugins=$(pkg-config --variable=pluginsdir Qt6Core)
if [ -z "$plugins" ]; then plugins="$dir/qt6/plugins"; fi
mkdir -p "$stage"/{plugins,lib,licenses}
for category in platforms platforminputcontexts xcbglintegrations wayland-shell-integration wayland-decoration-client wayland-graphics-integration-client wayland-egl-client-buffer-integration tls networkinformation imageformats iconengines; do
  if [[ -d "$plugins/$category" ]]; then cp -r "$plugins/$category" "$stage/plugins/"; fi
done
find "$stage/plugins/platforms" -type f ! -name 'libqxcb.so' ! -name 'libqwayland*.so' ! -name 'libqoffscreen.so' -delete
printf '[Paths]\nPrefix=..\nPlugins=plugins\nLibraries=lib\n' > "$stage/bin/qt.conf"
# Bundle Qt alongside the application. Keep the system's graphics drivers and libc.
python3 native/bundle.py "$stage" "$dir"
cp /usr/share/common-licenses/{GPL-2,GPL-3,LGPL-2,LGPL-2.1,LGPL-3} "$stage/licenses/"
cp cache/tiny/LICENSE "$stage/licenses/TinyASR.txt"
mkdir -p release
out="release/Choghok-Native-$arch.run"
tar -C "$stage" -czf "$stage.tgz" .
hash=$(sha256sum "$stage.tgz" | cut -d' ' -f1)
line=$(($(wc -l < native/installer.sh)+1))
sed -e "s/@ARCH@/$arch/g" -e "s/@HASH@/$hash/g" -e "s/@LINE@/$line/g" native/installer.sh > "$out"
cat "$stage.tgz" >> "$out"
rm "$stage.tgz"
chmod +x "$out"
sha256sum "$out"
