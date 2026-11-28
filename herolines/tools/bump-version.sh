#!/usr/bin/env bash
# Stamp a new build id into index.html (cache-busting ?v= params + menu label) and sw.js.
# Usage: tools/bump-version.sh 2026.11.28-2
set -euo pipefail
cd "$(dirname "$0")/.."
NEW="$1"
sed -i -E "s/\?v=[0-9.]+-[0-9]+/?v=$NEW/g; s/(name=\"lb-build\" content=\")[^\"]+/\1$NEW/; s/version [0-9.]+-[0-9]+/version $NEW/" index.html
sed -i -E "s/lanebreakers-[^']+'/lanebreakers-$NEW'/" sw.js
grep -c "$NEW" index.html sw.js
