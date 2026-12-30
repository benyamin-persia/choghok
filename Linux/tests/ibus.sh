#!/bin/bash
set -eu
plugin=$(realpath "$1")
work=$(mktemp -d)
g++ -std=c++17 tests/ibus.cpp -o "$work/check" $(pkg-config --libs --cflags Qt6Widgets)
ibus-daemon -drx --panel=disable --config=disable
sleep 1
ibus engine xkb:us::eng
export QT_IM_MODULE=ibus
"$work/check" "$plugin" & pid=$!
window=$(timeout 5 xdotool search --onlyvisible --sync --name "TestIBus" | head -1)
xdotool windowfocus "$window"
wait "$pid"
