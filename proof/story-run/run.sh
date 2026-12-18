#!/bin/bash
# Proof only (not for merge): build Storybook, photograph every Story/Run story, print each picture as one B64FILE line.
set -euo pipefail
pnpm install --frozen-lockfile >/dev/null
pnpm --filter @tangle-network/brand build >/dev/null
pnpm build-storybook --quiet >/dev/null
rm -rf proof-out
node proof/story-run/record.mjs
for f in proof-out/*.jpg; do printf 'B64FILE %s %s\n' "$(basename "$f")" "$(base64 -w0 "$f")"; done
