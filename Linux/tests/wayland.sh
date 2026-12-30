#!/bin/bash
set -euo pipefail
export QT_QPA_PLATFORM=wayland WAYLAND_DISPLAY=wayland-test XDG_SESSION_TYPE=wayland
unset DISPLAY
app=$(realpath "$1")
mock=$(realpath tests/portal.py)
work=$(mktemp -d)
cd "$work"
weston -B headless --socket=wayland-test --idle-time=0 >weston.log 2>&1 & compositor=$!
python3 "$mock" >portal.log 2>&1 & portal=$!
trap 'kill "$compositor" "$portal" ${app_pid:+"$app_pid"} 2>/dev/null || true; cat portal.log app.log' EXIT
sleep 1
"$app" >app.log 2>&1 & app_pid=$!
sleep 2
pactl list short source-outputs | grep .
sleep 3
test -z "$(pactl list short source-outputs)"
kill -0 "$app_pid"
grep 'bind CTRL+ALT+d' portal.log
grep 'activate 2' portal.log
echo 'Wayland window with test portal: shortcut start and stop passed'
