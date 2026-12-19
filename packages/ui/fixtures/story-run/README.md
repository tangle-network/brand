# Run story recordings

Real terminal recordings (asciinema v2) of coding agents in Tangle sandboxes, used by the run stories in
`src/story/run/run.stories.tsx`. They are fixtures for Storybook and are not published with the package.

A TUI redraws its whole screen many times a second, so a raw recording can run to tens of megabytes. Each recording here
was rewritten by `recast.mjs`: it plays the raw recording in xterm.js headless (the parser `TerminalReplay` uses) and, for
every original event, writes only the screen cells that changed, at the same moment. It then plays the new file in a second
terminal and checks that every cell and the cursor match the original at every event; a recording ships only with zero
mismatches. OpenCode's /evolve run went from 64.4 MB to 1.2 MB this way, and Codex's cron run from 4.3 MB to 79 KB.

The three Claude Code recordings were rewritten with the drop phrase `focus-events`: the frames that show tmux's
focus-events hint are cut whole, so the screen holds the frame before the hint until the hint is gone. No text is changed.

```sh
node recast.mjs <path to @xterm/headless> raw.cast out.cast 0 [drop phrase]
```
