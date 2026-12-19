#!/bin/bash
# Proof only (not for merge): build Storybook, play the /evolve board with the re-encoded recordings and with the raw
# 64 MB OpenCode recording from #742 served in its place, and print pictures and measurements as B64FILE / FACT lines.
set -euo pipefail
pnpm install --frozen-lockfile >/dev/null
pnpm --filter @tangle-network/brand build >/dev/null
pnpm build-storybook --quiet >/dev/null
curl -sfL -o old-opencode-evolve.cast https://raw.githubusercontent.com/tangle-network/brand/0820b02654edb144b765e0799d4cf01897a84ca5/packages/ui/fixtures/story-run/opencode-evolve.cast
ls -l old-opencode-evolve.cast
rm -rf proof-out
node proof/story-run-components/proof.mjs
for f in proof-out/*.jpg; do printf 'B64FILE %s %s\n' "$(basename "$f")" "$(base64 -w0 "$f")"; done
