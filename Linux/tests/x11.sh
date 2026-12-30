#!/bin/bash
# Run in a disposable, isolated Xvfb session with a test PulseAudio sink.
set -euo pipefail
export QT_QPA_PLATFORM=xcb
export XDG_SESSION_TYPE=x11
unset WAYLAND_DISPLAY
app=$(realpath "$1")
sample=$(realpath "$2")
work=$(mktemp -d)
g++ -std=c++17 tests/target.cpp -o "$work/target" $(pkg-config --libs --cflags Qt6Widgets)
cd "$work"
sink=$(pactl load-module module-null-sink sink_name=voice_check rate=16000 channels=1)
export PULSE_SOURCE=voice_check.monitor
"$app" >app.log 2>&1 & pid=$!
./target >target.log 2>&1 & target=$!
trap 'kill "$target" "$pid" 2>/dev/null || true; pactl unload-module "$sink"; cat app.log' EXIT
a=$(timeout 10 xdotool search --onlyvisible --sync --pid "$pid" --name Choghok | head -1)
w=$(timeout 10 xdotool search --sync --name TestTarget | head -1)
xdotool windowfocus "$w"
ffmpeg -v error -i "$sample" -ar 16000 -ac 1 -t 4 sample.wav
xdotool key ctrl+alt+d
sleep 1
pactl list short source-outputs | grep .
paplay -d voice_check sample.wav
xdotool key ctrl+alt+d
sleep 2
test -s received.txt
cat received.txt
echo
cp received.txt first.txt
xdotool key ctrl+alt+d
sleep .5
paplay -d voice_check sample.wav
xdotool windowfocus "$a"
xdotool key ctrl+alt+d
sleep 2
cmp received.txt first.txt
echo 'X11 hotkey, speech, insertion and focus-change checks passed'
