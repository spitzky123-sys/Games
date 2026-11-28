#!/usr/bin/env bash
# Copy the playable game into ./www for Capacitor (Android) packaging.
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p www
cp -R index.html manifest.webmanifest sw.js css js icons www/
echo "Game copied to $(pwd)/www"
