// Ink and paper: the page follows the theme, code sits on paper (#ffffff, a 1px #d0d0d9 edge) and terminals on ink
// (#06070d, a lilac #b1a9ff prompt). Theme colours come from Brand tokens, with the ink and paper values as fallbacks.
export const STORY_CODE_CSS = `
.sc-panel, .sc-products {
  --sc-paper: #ffffff; --sc-paper-edge: #d0d0d9; --sc-paper-text: #1b1c2a; --sc-paper-dim: #6b6d80;
  --sc-ink: #06070d; --sc-ink-edge: #26283a; --sc-ink-text: #e9e9f2; --sc-ink-dim: #9a9cb3; --sc-lilac: #b1a9ff;
  --sc-page-text: var(--text-primary, #14151f); --sc-page-dim: var(--text-secondary, #5a5c70);
  --sc-card: var(--depth-1, #ffffff); --sc-edge: var(--border-default, #dcdce6); --sc-accent: var(--accent-text, #5b4ee6);
  --sc-ok: var(--surface-success-text, #12805c); --sc-bad: var(--surface-danger-text, #c23434);
  --sc-mono: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); --sc-sans: var(--font-sans, Inter, system-ui, sans-serif);
  font-family: var(--sc-sans); color: var(--sc-page-text); min-width: 0;
}
.sc-panel *, .sc-products * { box-sizing: border-box; }
.sc-panel button, .sc-products button { font: inherit; color: inherit; }
.sc-panel :focus-visible, .sc-products :focus-visible { outline: 2px solid var(--sc-accent); outline-offset: 2px; }

/* Agent picker */
.sc-panel { container: story-panel / inline-size; }
.sc-agents { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 14px; }
.sc-agent { position: relative; display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 12px 14px 16px; border: 1px solid var(--sc-edge); border-radius: 14px; background: var(--sc-card); cursor: pointer; text-align: left; transition: border-color .2s, box-shadow .2s; }
.sc-agent:hover { border-color: color-mix(in srgb, var(--sc-accent) 45%, var(--sc-edge)); }
.sc-agent[aria-checked="true"] { border-color: var(--sc-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sc-accent) 18%, transparent); }
.sc-mark { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 11px; background: #fff; border: 1px solid #e4e4ec; flex: none; }
.sc-mark .story-agent-mark { display: grid; color: var(--terminal-background); width: 28px; height: 28px; }
.sc-mark-lg { width: 56px; height: 56px; border-radius: 14px; }
.sc-mark-lg .story-agent-mark { width: 36px; height: 36px; }
.sc-agent-name { display: grid; min-width: 0; }
.sc-agent-name b { font-size: 16px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-agent-name small { font: 13px/1.3 var(--sc-mono); color: var(--sc-page-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-agent-time { font: 600 15px/1 var(--sc-mono); font-variant-numeric: tabular-nums; }
.sc-agent-bar { position: absolute; left: 14px; right: 14px; bottom: 7px; height: 3px; border-radius: 2px; background: color-mix(in srgb, var(--sc-edge) 70%, transparent); overflow: hidden; }
.sc-agent-bar i { display: block; height: 100%; background: var(--sc-accent); transform-origin: 0 50%; }
@media (max-width: 600px) {
  .sc-agents { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -2px 12px; padding: 2px; }
  .sc-agents::-webkit-scrollbar { display: none; }
  .sc-agent { flex: none; width: 76px; grid-template-columns: 1fr; justify-items: center; gap: 6px; padding: 8px 4px 10px; text-align: center; }
  .sc-agent .sc-mark { width: 56px; height: 56px; border-radius: 14px; }
  .sc-agent .sc-mark .story-agent-mark { width: 34px; height: 34px; }
  .sc-agent-name b { font-size: 12px; line-height: 1.2; white-space: normal; overflow: visible; overflow-wrap: anywhere; }
  .sc-agent-name small, .sc-agent-time { display: none; }
  .sc-agent-bar { left: 10px; right: 10px; bottom: 4px; }
}

/* Keep all six choices on screen as the panel advances, including on a phone. */
@container story-panel (max-width: 1159px) {
  .sc-agents[data-count="6"] { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@container story-panel (min-width: 1160px) {
  .sc-agents[data-count="6"] { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .sc-agents[data-count="6"] .sc-agent:not(:has(.sc-agent-time)) { grid-template-columns: 44px minmax(0, 1fr); gap: 9px; }
}
@container story-panel (max-width: 660px) {
  .sc-agents[data-count="6"] .sc-agent { width: auto; grid-template-columns: minmax(0, 1fr); justify-items: center; gap: 6px; text-align: center; }
  .sc-agents[data-count="6"] .sc-mark { width: 40px; height: 40px; }
  .sc-agents[data-count="6"] .sc-mark .story-agent-mark { width: 28px; height: 28px; }
}
@container story-editor (max-width: 400px) {
  .sc-file { display: none; }
  .sc-editor-bar { gap: 2px; padding-inline: 4px 8px; }
  .sc-editor .sc-tab, .sc-editor .sc-copy { font-size: 13px; }
}

/* Editor beside terminal */
.sc-split { display: grid; grid-template-columns: minmax(0, 9fr) minmax(0, 16fr); gap: 14px; align-items: start; }
@media (max-width: 900px) { .sc-split { grid-template-columns: minmax(0, 1fr); } }
.sc-editor { container: story-editor / inline-size; display: flex; flex-direction: column; min-width: 0; background: var(--sc-paper); color: var(--sc-paper-text); border: 1px solid var(--sc-paper-edge); border-radius: 16px; overflow: hidden; }
.sc-editor-bar { display: flex; align-items: center; gap: 10px; padding: 0 10px 0 14px; min-height: 48px; border-bottom: 1px solid var(--sc-paper-edge); }
.sc-tabs { display: flex; gap: 4px; align-self: stretch; }
.sc-tab { border: 0; background: none; padding: 0 10px; font-size: 14px; font-weight: 500; color: var(--sc-paper-dim); border-bottom: 2px solid transparent; cursor: pointer; }
.sc-tab[aria-selected="true"] { color: var(--sc-paper-text); border-bottom-color: #5b4ee6; }
.sc-file { font: 13px var(--sc-mono); color: var(--sc-paper-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
.sc-copy { margin-left: auto; display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: 84px; height: 30px; border-radius: 8px; border: 1px solid var(--sc-paper-edge); background: #fff; color: var(--sc-paper-text); font-size: 13px; cursor: pointer; flex: none; }
.sc-copy svg { width: 14px; height: 14px; }
.sc-copy[data-copy-state="done"] { color: #12805c; }
.sc-editor-body { flex: 1; min-height: 0; height: 540px; overflow: auto; }
.sc-result { flex: none; border-top: 1px solid var(--sc-paper-edge); }
.sc-standalone .sc-editor-body { flex: none; height: var(--sc-editor-height, 24rem); }
@media (max-width: 900px) { .sc-editor-body { height: 380px; } }
.sc-code { margin: 0; padding: 12px 0; font: 12.5px/1.65 var(--sc-mono); counter-reset: none; min-width: max-content; }
.sc-line { display: grid; grid-template-columns: 44px auto; padding-right: 16px; transition: background .25s; }
.sc-line[data-lit] { background: #ecebff; }
.sc-ln { color: #a5a7b8; text-align: right; padding-right: 10px; margin-right: 4px; user-select: none; border-radius: 0 4px 4px 0; }
.sc-line[data-changed] .sc-ln { animation: sc-changed 2.2s ease-out both; }
.sc-line[data-changed] { animation: sc-changed-line 2.2s ease-out both; }
@keyframes sc-changed { 0%, 55% { background: #b1a9ff; color: #1b1c2a; } 100% { background: transparent; color: #a5a7b8; } }
@keyframes sc-changed-line { 0%, 55% { background: #ecebff; } 100% { background: transparent; } }
.sc-src { white-space: pre; }
@container story-editor (max-width: 560px) {
  .sc-code { min-width: 0; }
  .sc-line { grid-template-columns: 36px minmax(0, 1fr); padding-right: 10px; }
  .sc-src { white-space: pre-wrap; overflow-wrap: anywhere; padding-left: 2ch; text-indent: -2ch; }
}
.sc-t-comment { color: #7d7f93; font-style: italic; }
.sc-t-string { color: #0f7b52; }
.sc-t-keyword { color: #7a3fd1; }
.sc-t-number { color: #b35400; }
.sc-t-call { color: #2556c7; }
.sc-t-type { color: #a1306b; }
.sc-install { display: flex; align-items: center; gap: 10px; padding: 10px 10px 10px 14px; background: var(--sc-ink); color: var(--sc-ink-text); font: 13px/1.4 var(--sc-mono); }
.sc-install-line { flex: 1; min-width: 0; display: flex; gap: 10px; white-space: nowrap; overflow-x: auto; scrollbar-width: none; }
.sc-install-line::-webkit-scrollbar { display: none; }
.sc-install .sc-copy { background: transparent; color: var(--sc-ink-text); border-color: var(--sc-ink-edge); }
.sc-prompt { color: var(--sc-lilac); user-select: none; }
.sc-run { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.sc-term { background: var(--sc-ink); color: var(--sc-ink-text); border: 1px solid var(--sc-ink-edge); border-radius: 16px; padding: 12px; overflow: hidden; }
.sc-location { display: flex; align-items: center; gap: 8px; margin: 0 4px 10px; font: 500 12.5px/1.35 var(--sc-mono); color: var(--sc-ink-dim); overflow-wrap: anywhere; }
.sc-location svg { flex: none; }
.sc-location [data-region] { color: var(--sc-lilac); font-weight: 650; }
/* The prompt is the terminal's first line. Its box is three lines tall, so switching agents never moves the panel. */
.sc-term-prompt { margin: 0 0 10px; padding: 2px 4px 10px; min-height: calc(3 * 1.45em + 12px); border-bottom: 1px solid var(--sc-ink-edge); font: 500 14px/1.45 var(--sc-mono); color: var(--sc-ink-text); overflow-wrap: anywhere; }
.sc-term-prompt b { color: var(--sc-lilac); font-weight: 600; }
.sc-term-screen { min-width: 0; }
/* A phone keeps the clip at 12 px and scrolls it sideways; the mask on the scroller fades its visible right edge. */
.sc-term-screen[data-narrow] { overflow-x: auto; scrollbar-width: none; -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 36px), transparent); mask-image: linear-gradient(90deg, #000 calc(100% - 36px), transparent); }
.sc-term-screen[data-narrow]::-webkit-scrollbar { display: none; }
.sc-term-screen[data-narrow] .sc-term-wide { width: max-content; }
@media (max-width: 600px) { .sc-term { padding: 8px; border-radius: 12px; } .sc-term-prompt { font-size: 13px; min-height: calc(4 * 1.45em + 12px); } }
.sc-term .mk-term { border: 0; background: transparent; border-radius: 0; }
.sc-term .mk-term-host { color: var(--sc-ink-text); }
.sc-term .mk-term-note { color: var(--sc-ink-dim); }
.sc-watch { display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 14px; border: 1px solid var(--sc-edge); border-radius: 12px; background: var(--sc-card); min-width: 0; }
.sc-watch-label { font-size: 13px; font-weight: 600; white-space: nowrap; }
.sc-watch-url { flex: 1; min-width: 0; font: 12.5px/1.4 var(--sc-mono); color: var(--sc-accent); overflow-wrap: anywhere; }
.sc-watch:not([data-open]) .sc-watch-url { color: var(--sc-page-dim); }
@media (max-width: 600px) { .sc-watch { flex-wrap: wrap; } .sc-watch-url { flex-basis: 100%; } }
.sc-watch .sc-copy { background: var(--sc-card); color: var(--sc-page-text); border-color: var(--sc-edge); }

/* Runs from one prompt */
.sc-ask { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 6px 16px; align-items: baseline; padding: 16px 18px; margin-bottom: 14px; border-radius: 16px; background: var(--sc-ink); color: var(--sc-ink-text); border: 1px solid var(--sc-ink-edge); }
.sc-ask-label { font: 600 13px/1.5 var(--sc-mono); color: var(--sc-lilac); }
.sc-ask-text { margin: 0; font: 15px/1.5 var(--sc-mono); overflow-wrap: anywhere; }
.sc-ask-count { font: 13px/1.5 var(--sc-mono); color: var(--sc-ink-dim); white-space: nowrap; }
.sc-ask-count b { color: var(--sc-ink-text); }
@media (max-width: 600px) { .sc-ask { grid-template-columns: minmax(0, 1fr); } }
.sc-grid { display: grid; grid-template-columns: repeat(var(--sc-cols, 2), minmax(0, 1fr)); gap: 14px; }
@media (max-width: 900px) { .sc-grid { grid-template-columns: repeat(min(2, var(--sc-cols, 2)), minmax(0, 1fr)); } }
@media (max-width: 600px) { .sc-grid { grid-template-columns: minmax(0, 1fr); } }
.sc-card { position: relative; display: flex; flex-direction: column; gap: 12px; padding: 14px; border: 1px solid var(--sc-edge); border-radius: 18px; background: var(--sc-card); color: inherit; text-align: left; text-decoration: none; min-width: 0; transition: border-color .3s, box-shadow .3s; }
button.sc-card, a.sc-card { cursor: pointer; }
.sc-card[data-state="done"] { border-color: color-mix(in srgb, var(--sc-ok) 55%, var(--sc-edge)); box-shadow: 0 12px 34px -18px color-mix(in srgb, var(--sc-ok) 60%, transparent); }
.sc-card[data-state="failed"] { border-color: color-mix(in srgb, var(--sc-bad) 55%, var(--sc-edge)); }
.sc-card[data-celebrate][data-state="done"] { animation: sc-pop .6s cubic-bezier(.2, 1.6, .4, 1); }
.sc-card[data-celebrate][data-state="failed"] { animation: sc-shake .5s ease; }
.sc-card-head { display: grid; grid-template-columns: 56px minmax(0, 1fr) auto; gap: 12px; align-items: center; }
.sc-card-who { display: grid; min-width: 0; }
.sc-card-who b { font-size: 17px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-card-who small { font: 13px/1.35 var(--sc-mono); color: var(--sc-page-dim); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sc-card-state { display: grid; justify-items: end; gap: 4px; font-size: 13px; font-weight: 600; }
.sc-card-state i { display: none; }
.sc-card-state[data-state="working"] { color: var(--sc-accent); }
.sc-card-state[data-state="done"] { color: var(--sc-ok); }
.sc-card-state[data-state="failed"] { color: var(--sc-bad); }
.sc-card-state[data-state="starting"] { color: var(--sc-page-dim); }
.sc-card-time { font: 500 15px/1 var(--sc-mono); color: var(--sc-page-text); font-variant-numeric: tabular-nums; }
.sc-card-prompt { margin: 0; font: 13px/1.5 var(--sc-mono); color: var(--sc-page-dim); overflow-wrap: anywhere; }
.sc-card-stage { position: relative; aspect-ratio: 16 / 10; border-radius: 12px; }
.sc-trace { position: absolute; inset: 0; margin: 0; padding: 14px; list-style: none; display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; border-radius: 12px; background: var(--sc-ink); color: var(--sc-ink-text); font: 13px/1.45 var(--sc-mono); overflow: hidden; }
.sc-trace li { overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; opacity: .62; }
.sc-trace li:last-child { opacity: 1; }
.sc-trace li:last-child::before { content: "❯ "; color: var(--sc-lilac); }
.sc-trace .sc-trace-wait { color: var(--sc-ink-dim); }
.sc-trace .sc-trace-error { color: #ff9a9a; opacity: 1; -webkit-line-clamp: 6; }
.sc-trace .sc-trace-error::before { content: "✕ "; color: #ff9a9a; }
.sc-preview { position: absolute; inset: 0; overflow: hidden; border-radius: 12px; border: 1px solid var(--sc-paper-edge); background: #fff; animation: sc-reveal .7s ease both; }
.sc-preview iframe { position: absolute; top: 0; left: 0; border: 0; transform-origin: 0 0; pointer-events: none; background: #fff; }
.sc-preview img { width: 100%; height: 100%; object-fit: cover; object-position: top; }
.sc-card-bar { height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--sc-edge) 70%, transparent); overflow: hidden; }
.sc-card-bar i { display: block; height: 100%; background: var(--sc-accent); transform-origin: 0 50%; }
.sc-card-bar[data-indeterminate] i { width: 35%; animation: sc-shimmer 1.4s ease-in-out infinite; }
@keyframes sc-shimmer { from { transform: translateX(-100%); } to { transform: translateX(290%); } }
.sc-trace li[data-thinking] { color: var(--sc-ink-dim); }
.sc-card[data-state="done"] .sc-card-bar i { background: var(--sc-ok); }
.sc-card[data-state="failed"] .sc-card-bar i { background: var(--sc-bad); }
.sc-bill { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; color: var(--sc-page-dim); }
.sc-bill b { font: 600 14px var(--sc-mono); color: var(--sc-page-text); margin-left: 4px; }
.sc-bill em { font-style: normal; margin-left: 4px; color: var(--sc-page-text); }
.sc-burst { position: absolute; left: 50%; top: 45%; width: 0; height: 0; pointer-events: none; z-index: 2; }
.sc-burst i { position: absolute; width: 7px; height: 11px; border-radius: 2px; opacity: 0; animation: sc-confetti 1.3s cubic-bezier(.15, .8, .3, 1) forwards; }
.sc-burst i[data-wide] { width: 10px; height: 6px; }
.sc-burst i[data-tone="0"] { background: #b1a9ff; }
.sc-burst i[data-tone="1"] { background: #5b4ee6; }
.sc-burst i[data-tone="2"] { background: #3ccf91; }
.sc-burst i[data-tone="3"] { background: #ffb547; }
@keyframes sc-confetti {
  0% { opacity: 1; transform: translate(0, 0) rotate(0) scale(.6); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translate(var(--dx), calc(var(--dy) + 70px)) rotate(var(--turn)) scale(1); }
}
@keyframes sc-pop { 0% { transform: scale(1); } 35% { transform: scale(1.035); } 100% { transform: scale(1); } }
@keyframes sc-shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(3px); } }
@keyframes sc-reveal { from { opacity: 0; transform: scale(.97); } to { opacity: 1; transform: scale(1); } }
/* Compact cards: the page and one line. While the run works its page fills in from the top, faint until done. */
.sc-products[data-compact] .sc-ask { grid-template-columns: auto minmax(0, 1fr); }
.sc-products[data-compact] .sc-ask-count { grid-column: 2; white-space: normal; }
.sc-card[data-compact] { gap: 10px; padding: 10px; border-radius: 16px; }
.sc-fill { position: absolute; inset: 0; border-radius: 12px; overflow: hidden; background: var(--sc-ink); }
.sc-fill .sc-preview { animation: none; clip-path: inset(0 0 calc((1 - var(--sc-fill, 0)) * 100%) 0); opacity: calc(.35 + var(--sc-fill, 0) * .45); filter: saturate(calc(.4 + var(--sc-fill, 0) * .6)); }
.sc-fill[data-done] .sc-preview { opacity: 1; filter: none; transition: opacity .35s, filter .35s; }
.sc-card-note { margin: 0; display: flex; flex-wrap: wrap; gap: 2px 10px; align-items: baseline; font-size: 14px; }
.sc-card-note b { font-weight: 600; }
.sc-card-note span { font: 13px/1.3 var(--sc-mono); color: var(--sc-page-dim); }
@media (max-width: 600px) {
  .sc-products[data-compact] .sc-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .sc-products[data-compact] .sc-ask { grid-template-columns: minmax(0, 1fr); }
  .sc-products[data-compact] .sc-ask-count { grid-column: 1; }
  .sc-card[data-compact] { padding: 6px; gap: 6px; border-radius: 12px; }
  .sc-card[data-compact] .sc-card-stage, .sc-fill, .sc-fill .sc-preview { border-radius: 8px; }
  .sc-card-note { font-size: 12px; } .sc-card-note span { font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .sc-card, .sc-preview, .sc-burst i, .sc-card-bar i, .sc-ln, .sc-line { animation: none !important; }
  .sc-burst { display: none; }
}
`;
