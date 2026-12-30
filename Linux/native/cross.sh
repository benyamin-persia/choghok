#!/bin/bash
# Cross-build on Debian amd64 with the arm64 Qt, audio and X11 development packages.
set -euo pipefail
stage=$1
export PKG_CONFIG_LIBDIR=/usr/lib/aarch64-linux-gnu/pkgconfig:/usr/share/pkgconfig
out=build-arm64
mkdir -p "$stage"/{bin,lib/choghok,share/choghok} "$out"
cargo build --manifest-path cache/tiny/Cargo.toml --release --features c-api --target aarch64-unknown-linux-gnu --offline --target-dir build/cargo
moc=/usr/lib/qt6/libexec/moc
for header in engine desktop microphone; do
  "$moc" "native/$header.h" -o "$out/moc_$header.cpp"
done
"$moc" native/main.cpp -o "$out/main.moc"
qt='Qt6Widgets Qt6DBus Qt6Network libpulse sndfile samplerate x11 xtst zlib'
flags=(-std=c++17 -O2 -fPIC -Icache/tiny/include -Inative -I"$out")
aarch64-linux-gnu-g++ "${flags[@]}" -s native/{main,engine,desktop,microphone}.cpp "$out"/moc_*.cpp \
  build/cargo/aarch64-unknown-linux-gnu/release/libtinyasr.a $(pkg-config --cflags --libs $qt) \
  -ldl -lpthread -o "$stage/bin/choghok"
aarch64-linux-gnu-g++ "${flags[@]}" -s -shared native/ibus.cpp $(pkg-config --cflags --libs ibus-1.0) -o "$stage/lib/choghok/libchoghok_ibus.so"
cp ../docs/{bird.svg,vazir.ttf,vazir-license.txt} ../docs/webapp/{languages.json,fa.tzf.pack,silero_vad.onnx.pack} ../LICENSE "$stage/share/choghok/"
