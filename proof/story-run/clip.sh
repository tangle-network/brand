#!/bin/bash
# Proof only (not for merge): build Storybook and print viewport frames of the main board playing, as B64FILE lines.
set -euo pipefail
pnpm install --frozen-lockfile >/dev/null
pnpm --filter @tangle-network/brand build >/dev/null
pnpm build-storybook --quiet >/dev/null
rm -rf clip-out
node proof/story-run/clip.mjs
