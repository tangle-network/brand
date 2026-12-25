# Drift ratchet

`tangle-drift` counts design-system drift in each product surface and fails a consumer's gate when a count rises.
The scanner is `packages/brand/bin/tangle-drift.mjs`; the baseline it compares against is `packages/brand/bin/drift-baseline.json`.
Both ship in `@tangle-network/brand`, so the baseline a consumer checks against is the one in the brand version it installs.

It ports the company scanner `wiki/evidence/ui-unification-2026-10-05/drift.py` with the same patterns and pathspecs.
Counts are regex matches on source read from a git tree with `git grep`, not rendered output.

## Gate a local product

Pin the full SHA of a reviewed default-branch commit in the product's release script and name its UI source directories. Every check measures that commit and the candidate with the installed scanner. The checkout needs both commits and their ancestry.

```sh
pnpm exec tangle-drift check --repo-dir . --root src --against "$BASELINE_COMMIT"
```

Repeat `--root` for additional directories. Use `--worktree` while editing, or `--rev` for a committed candidate. Keep the roots and baseline under review in the product repository. When improvements reach the default branch, pin that commit to keep their lower counts.

## What is gated

| Metric | Pattern | Files |
| --- | --- | --- |
| `raw_palette` | Tailwind palette utilities such as `bg-amber-500`, `text-slate-50` | `.tsx .jsx .astro .ts` |
| `hex` | `#rgb` and `#rrggbb` literals | `.tsx .jsx .astro .css` |
| `arbitrary_color` | `-[#…]`, `-[rgb(…)]`, `-[hsl(…)]`, `-[oklch(…)]` | `.tsx .jsx .astro .ts` |
| `css_var_defs` | `--name:` definitions | `.css` |
| `local_primitive_count` | `export function/const Button` and the other primitive names the shared packages own | `.tsx .jsx` |
| `font_size_literal` | Literal font sizes: `text-[13px]`, inline `fontSize: 13`, CSS `font-size: 13px` | `.tsx .jsx .astro .ts .css` |
| `size_literal` | Literal heights and squares: `h-[34px]`, `min-h-[2.5rem]`, `size-[30px]` | `.tsx .jsx .astro .ts` |
| `native_control` | `<button>`, `<input>` (except `type="hidden"` form data), `<select>`, `<textarea>` elements | `.tsx .jsx .astro` |
| `control_override` | `Button`, `Input`, `Textarea` or `SelectTrigger` with a `className` height, padding, text size, corner or weight on the tag's line | `.tsx .jsx` |
| `page_heading` | A hand-written `<h1>`; `PageHeader` owns page titles | `.tsx .jsx .astro` |
| `shell_override` | Product code re-drawing the conversation shell `AgentWorkspaceCompanion` draws ([owner](brand-guidelines.md#package-boundary)): the `md3-surface-dim` backdrop, `PanelLeft`/`PanelRight` toggle icons (with or without `Open`/`Close`), the `collapsedControlsPlacement` or `centerHeaderVisibility` layout seams, or `surface="flat"` | `.tsx .jsx .css` |
| `header_height_literal` | A header row given its own height: a CSS rule whose last compound is `header` or a class ending in `-header`, `-head`, `-bar`, `-toolbar` (not a progress, scroll, side or meter bar) with a literal `height`, `min-height` or `max-height`; a `<header>` or header-row class with `h-16`, `min-h-[58px]` | `.css .tsx .jsx .astro .vue .svelte` |
| `transcript_type_override` | Product CSS setting `font-size`, `line-height`, `font-family` or `font` on `.tangle-prose`, `.tangle-transcript-text` or a timeline step, or a `tangle-prose` className with a text size or leading | `.css .tsx .jsx` |
| `settings_layout` | A settings page file that imports nothing from `@tangle-network/agent-app/settings-react`, nor `SettingsPage` from `@tangle-network/ui/primitives`, and sits under no settings layout that does | `.tsx .jsx .astro` |
| `primitive_control_composition` | One per `import { … }` from `@tangle-network/ui/primitives` naming a `DropdownMenu`, `Popover`, `Select` or `Command` part (`import type` is not counted); a picker comes from agent-app `web-react` (`ModelPicker`, `HarnessPicker`, `EffortPicker`; [owners](brand-guidelines.md#package-boundary)) | `.tsx .jsx .ts` |
| `local_mark_composition` | Each `<HarnessLogo>` or `<ModelBrandStack>` in product code, a seat or model mark assembled by hand; sandbox-ui `SeatMark` draws the mark beside its name | `.tsx .jsx` |
| `typed_logo` | "Tangle" typed as text beside the knot (`<TangleKnot />`, `<Logo variant="icon" />`, `knotSvg()` or an image of it), alone or in a short label such as "Tangle Admin". The official logo draws both: Brand `Logo` or `TangleWordmark`, or `wordmarkSvg` without React | `.tsx .jsx .astro .ts` |
| `nav_row_hand_painted` | A selected row painted by hand instead of `ixRow` + `ixSelected` on `aria-current`: CSS on `[data-state=selected]`, `[aria-selected]`, `[aria-current]` or `[data-selected/active/current]` in the selector's last compound setting a colour, background, border, shadow or outline, or an `aria-current:`/`data-[active=true]:` colour utility; or an action nav item (`label: "New …"`, `Create`, `Add`, `Start`) whose id an `activeId` names, so the action reads as the current location | `.tsx .jsx .css` |

`font_size_literal` through `page_heading` measure deviation from the [control and type scale](control-scale.md); token references such as `h-[var(--control-height-sm)]` are not counted.
`shell_override` keeps products inside the shared chat shell: the companion draws the conversation's raised surface, gutter and header, and the header's top-right corner holds the tools toggle.
A product that draws its own card or gutter around the conversation, floats or adds pane toggles, or moves the layout's controls raises the count. Header content goes through the companion's `header` prop.
`control_override` reads one line, so a `className` on a later line of the tag is not counted.
`header_height_literal` and `transcript_type_override` read whole files, because a CSS rule spans lines: a `git grep -l` prefilter with the same pathspecs picks candidate files, and the patterns run over each file's text. Each match is one rule or element, reported at the line where it starts.
`header_height_literal` keeps the shell's one header height (`--shell-header-height`, Sandbox UI `ShellHeader`) from being re-set by a product; Hospitality's 66px and 50px inbox heads put their dividers off the sidebar's 56px line. A height inside a header row (`.x-header .avatar`, `.x-header-avatar`) is not counted.
`settings_layout` counts files, not matches, and stops new local settings pages: a product composes its settings page from agent-app's `settings-react` (section nav, frame, rows and save behaviour; [owners](brand-guidelines.md#package-boundary)) or from ui's `SettingsPage`.
A settings page file is a file whose path names `settings` and that is a route or page module under a `routes`, `pages` or `views` directory, a Next.js `page` or `layout` file, or a file elsewhere named for its settings: its name's last word is `Settings` or a page word (`Page`, `Tab`, `View`, `Screen`), as in `BusinessSettings.tsx`, `SSOSettings.tsx` and `SettingsTab.tsx`.
A hook (`useSettings.tsx`) and a control or provider named for settings (`SettingsMenu.tsx`, `SettingsButton.tsx`, `SettingsProvider.tsx`) are not pages.
A route or page module whose name ends in a part word (`Card`, `Section`, `Dialog`, `Modal`, `Sheet`, `Drawer`, `Panel`, `Form`, `Row`, `Field`) is drawn inside a page and is not one.
A page is not counted when it imports from `settings-react`, or when it sits under a layout that does.
Only a layout covers its children: a Next.js `layout` file, or a `routes` module other than an index (a flat route parent or a `route.tsx` folder route), because only these render the routes nested beneath them.
A composing Next.js `page`, or a pages-router or Astro `index`, covers only itself: it does not wrap the files beside or beneath it, so `app/settings/team/page.tsx` beneath a composing `app/settings/page.tsx`, or `src/pages/settings/billing.tsx` beside a composing `src/pages/settings/index.tsx`, still counts.
Nesting is read from the path at `/` and at the dots of flat route names, so a composing `app.workspace.settings.tsx` covers `app.workspace.settings.team.tsx` and `app.workspace.settings/billing.tsx`, but not `app.workspace.settings_.team.tsx`, which leaves its parent's layout, and a composing `app/settings/layout.tsx` covers `app/settings/team/page.tsx`.
A wrapper that re-exports `settings-react` from inside the product does not count as composing; a section page outside a composing layout (Hospitality's `BusinessSettings.tsx` beside its `SettingsNav` frame) imports what it uses from `settings-react` itself.
A settings interface in component files that are neither pages nor named for settings (Blueprint's `components/@settings` control panel) is not counted.

SUPER also counts `.js` and `.html` for palette and hex, because its interface is plain JavaScript and HTML.
Tests, stories, fixtures, `dist`, `node_modules`, `.d.ts`, generated, proof and evidence paths are excluded.
The owning surface may declare additional exclusions in `SURFACES`; these apply to every
metric and are reported in scan JSON. GTM excludes `src/lib/.server/sandbox/creative/*`:
its raw assets are injected into customer ad HTML by the sandbox renderer and never style
the application UI. App routes, components and styles remain scanned. This boundary does
not change any baseline or allow a consumer to supply its own exclusions.
Each baseline row also records file counts, shared-package versions and the number of files importing each shared package; those are informational and never gated.

## Consumer gate

With `@tangle-network/brand` as a dependency, add this to the local gate:

```bash
pnpm exec tangle-drift check --surface gtm --repo-dir .
```

It reads the checkout's `HEAD` by default; `--rev <tree-ish>` reads another commit and `--worktree` includes uncommitted and untracked files.
A surface whose repository does not depend on brand runs it with `pnpm dlx --package @tangle-network/brand tangle-drift check …`.
It exits 1 when any gated count is above the baseline, naming the metric, the files whose count rose above their own baseline count, and the matching lines.
It exits 0 when every count is equal or lower; when one is lower it prints the command that lowers the baseline.
A metric the baseline row has not recorded yet (one added after that row was written, or missing from a consumer's own `--baseline` file) is printed as not yet gated and does not fail; it gates from the first baseline that records it.

## Lowering and refreshing the baseline

The baseline records each surface's default branch, so lower it after the reduction lands there:

```bash
node packages/brand/bin/tangle-drift.mjs check --surface gtm --remote --update-baseline
node packages/brand/bin/tangle-drift.mjs check --all --remote --update-baseline
```

`--remote` shallow-fetches each repository's default branch (resolved from the remote) into `~/.cache/tangle-drift` as a partial clone that leaves blobs over 256 KiB on the server.
The first run of all fifteen surfaces (now sixteen, with insurance) took about seven minutes; a warm run takes under a minute.
`--update-baseline` writes the shipped baseline only with `--remote` (a local checkout may be a feature branch, and writing into an installed package would relax that consumer's gate); `--baseline <file>` writes another file.
`--update-baseline` refuses any row with a rise and exits 1, but still records any metric that row had not recorded; `--allow-rise` accepts the rise, and belongs only in a reviewed brand change that explains it.
Lowering takes effect for a consumer when it installs the brand release carrying the new baseline.

## Relation to the agent-app theme check

agent-app ships `agent-app-theme-check` (`src/theme-contract/`), which fails when a component references a theme token that the app's CSS never defines.
Drift stays a separate tool rather than an extension of that check.
The theme check enforces an absolute correctness invariant (an undefined token paints a transparent surface) against agent-app's own token file and needs zero violations; drift is a ratchet on counts measured against a per-surface baseline that only falls.
Drift also covers surfaces that do not depend on agent-app at all (the website and the Red Team audits site) and measures palette and primitive use that brand owns, so its baseline belongs in the brand release.
Folding the ratchet into agent-app would tie brand's drift baseline to agent-app's release cadence and give one CLI two unrelated failure meanings.
A consumer runs both.

## Known limits

The website surface reads `src` only. Its other scanned files were `.evolve/multi-pursue/variants/*.astro` and the archived rejected prototypes under `docs/delivery/`, which no route ships; `drift.py` counted them (560 of the 1110 hex literals in the first baseline).
The hex pattern counts `#rgb` and `#rrggbb` only, as `drift.py` did; `#rgba` and `#rrggbbaa` literals are not counted.

## What a pass proves

A pass bounds aggregate source counts for recorded metrics. Removals can offset additions; unrecorded metrics do not fail. Record installed Brand revision, registered surface, scanned commit, baseline revision, roots, exclusions and changed-file findings in consumer evidence. Missing coverage stays UNCHECKED. Router registration and baseline belong to its adoption change, alongside runtime proof.
