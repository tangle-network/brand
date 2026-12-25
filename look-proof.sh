#!/usr/bin/env bash
# Proof only, never merged. Builds once, then runs every check of this repository beside the others.
set -uo pipefail
export CI=1
pnpm --filter @tangle-network/ui... build > /dev/null || exit 1
logs=$(mktemp -d)
(pnpm -r exec tsc --noEmit) > "$logs/types" 2>&1 & types=$!
(pnpm exec vitest run) > "$logs/units" 2>&1 & units=$!
pnpm build-storybook --test --quiet > "$logs/storybook" 2>&1; book=$?
checks=1
if [ "$book" = 0 ]; then
  pnpm exec playwright test --reporter=list > "$logs/visual" 2>&1; checks=$?
  grep '^SHEET' "$logs/visual"
  grep -v '^SHEET' "$logs/visual" | grep -vE '^ +(✓|ok) ' | cut -c1-600 | tail -160
else
  tail -60 "$logs/storybook"
fi
wait "$types"; types=$?
wait "$units"; units=$?
[ "$types" = 0 ] || tail -60 "$logs/types"
if [ "$units" = 0 ]; then tail -6 "$logs/units"; else tail -100 "$logs/units"; fi
echo "PROOF types=$types units=$units storybook=$book visual=$checks"
[ "$types$units$book$checks" = 0000 ]
