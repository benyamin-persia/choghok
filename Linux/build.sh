#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -f cache/tiny/Cargo.toml ]; then
  git clone --filter=blob:none --no-checkout https://github.com/dkaraush/tinyasr.git cache/tiny
  git -C cache/tiny sparse-checkout set src include
  git -C cache/tiny checkout --detach 39021c5372df3d311c9968583c60331e03ab097b
fi
cmake -S . -B build -G Ninja -DCMAKE_BUILD_TYPE=Release
cmake --build build --parallel 3
