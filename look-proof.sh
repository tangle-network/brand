#!/usr/bin/env bash
# Proof only, never merged. Builds once, then runs the independent checks beside each other.
set -uo pipefail
export CI=1
pnpm --filter @tangle-network/ui... build || exit 1
logs=$(mktemp -d)
(pnpm -r exec tsc --noEmit) > "$logs/types" 2>&1 & types=$!
(pnpm exec vitest run packages/ui/src/chat packages/ui/src/primitives) > "$logs/units" 2>&1 & units=$!
pnpm build-storybook --test --quiet > "$logs/storybook" 2>&1; book=$?
pictures=1 checks=1
if [ "$book" = 0 ]; then
  pnpm exec playwright test tests/visual/look-sheet.spec.mjs tests/visual/chat-sidebar.spec.mjs tests/visual/settings-atoms.spec.mjs \
    tests/visual/chat-account-menu.spec.mjs tests/visual/chat-workspace.spec.mjs
  checks=$?
else
  tail -60 "$logs/storybook"
fi
wait "$types"; types=$?
wait "$units"; units=$?
[ "$types" = 0 ] || tail -60 "$logs/types"
[ "$units" = 0 ] || tail -80 "$logs/units"
echo "PROOF types=$types units=$units storybook=$book visual=$checks"
[ "$types$units$book$checks" = 0000 ]
