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
| `settings_layout` | A settings page file that imports nothing from `@tangle-network/agent-app/settings-react` and sits under no settings layout that does | `.tsx .jsx .astro` |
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
`settings_layout` counts files, not matches, and stops new local settings pages: a product composes its settings page from agent-app's `settings-react` (section nav, frame, rows and save behaviour; [owners](brand-guidelines.md#package-boundary)).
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

## Disco surface and composition baseline, 2026-11-08

Discovery (`disco`, tangle-network/disco-app `web`) joined as a surface, read at main `845397ddd`, the same counts as `4ac7e5ac9`.
Its three new-metric hits: `primitive_control_composition` 1 (`chat/SeatPicker.tsx`, the Model, Harness, Budget and Templates chips on `DropdownMenu` and `Popover`), `local_mark_composition` 6 (`SeatPicker.tsx` 4, `profiles/ProfilePage.tsx`, `run/TemplateCard.tsx`), `nav_row_hand_painted` 2 (`App.tsx` "New session" as `activeId` `new`, `profiles/profiles.css` `[data-state='selected']`).
Platform's `font_size_literal` (32 to 33), intelligence's `font_size_literal` (14 to 18) and blueprint's `native_control` (393 to 394) rose, so those rows kept their earlier counts and head and only recorded the new metrics, read at the head the table names. Router still has no row.

| Surface | Head | Primitive control composition | Local mark composition | Nav row hand painted |
| --- | --- | ---: | ---: | ---: |
| website | `0bddb92cf` | 0 | 0 | 3 |
| sandbox | `cff0e333f` | 13 | 0 | 0 |
| platform | `cff0e333f` | 3 | 1 | 1 |
| intelligence | `cff0e333f` | 7 | 0 | 0 |
| gtm | `3b8c0f3fa` | 1 | 0 | 0 |
| tax | `98dc77419` | 1 | 0 | 0 |
| legal | `e36435e47` | 0 | 0 | 0 |
| insurance | `5ce0764e4` | 0 | 0 | 0 |
| creative | `fc5fa1340` | 1 | 0 | 0 |
| physim | `bcea358a3` | 0 | 0 | 1 |
| hospitality | `e0eb9aef9` | 2 | 0 | 1 |
| audits | `dc46bd0a9` | 0 | 0 | 0 |
| browser | `cc9280f16` | 13 | 0 | 1 |
| builder | `62880b666` | 2 | 0 | 1 |
| blueprint | `96d17baa6` | 44 | 0 | 1 |
| super | `8f30c56cf` | 0 | 0 | 0 |
| disco | `845397ddd` | 1 | 6 | 2 |

## Settings layout ratchet, 2026-10-17

After the apps composed their settings pages from agent-app `settings-react`, `check --remote --update-baseline` lowered these rows from each default branch.
The same rows lowered hospitality `font_size_literal` 65 to 64, browser `size_literal` 3 to 2 and blueprint `native_control` 401 to 393. No gated count rose.

| Surface | Adoption | Head | Before | After | Still counted |
| --- | --- | --- | ---: | ---: | --- |
| gtm | gtm-agent #1720 | `41bfb7395` | 1 | 0 | |
| tax | tax-agent #607 | `b173739f0` | 1 | 0 | |
| legal | legal-agent #466 | `e69e39fa4` | 1 | 0 | |
| creative | creative-agent #612 | `05bc326b9` | 1 | 0 | |
| hospitality | hospitality-agent #518 | `b094a583e` | 5 | 3 | `web/GuestGuidebookSettings.tsx`, `PhoneLineSettings.tsx`, `SummarySettings.tsx` |
| browser | bad-app #144 | `ca95d9366` | 1 | 0 | |
| builder | agent-builder #704 | `8a10f63e0` | 1 | 0 | |
| blueprint | blueprint-agent #2825 | `6cea23be8` | 4 | 3 | `routes/settings.partner.$partnerId.tsx`, `routes/settings.partner._index.tsx`, `components/@settings/tabs/partner-dashboard/PartnerSettingsTab.tsx` |

Not lowered, read at agent-container develop `eeb1f0c3d` and router main `0334c0125`:
sandbox counts 2, equal to its row, because its adoption (agent-container #11425) has not merged; its row also has a `native_control` rise (54 to 55).
Platform counts 0, as its row already records, and its row has `arbitrary_color` (21 to 22) and `native_control` (444 to 458) rises.
Intelligence still counts 1 (`pages/Settings.tsx`), equal to its row.
Router (tangle-router #753) still counts 4: its server-rendered Hono views draw a local `SettingsLayout` and cannot import the React `settings-react`, and it has no row.
starter-foundry, ph0ny, law-lead and legal-underwriting are not drift surfaces.

## Settings layout baseline, 2026-10-17

Recorded from each default branch when `settings_layout` was added; each surface ratchets to 0 as its settings pages compose from agent-app `settings-react`.
The same refresh lowered counts that had fallen since their rows were written: gtm `css_var_defs` 58 to 56 and `page_heading` 18 to 17, insurance `hex` 148 to 137, physim `font_size_literal` 285 to 276 and `native_control` 52 to 51, builder `font_size_literal` 50 to 32.
website's `page_heading` (16 to 17), sandbox's `native_control` (54 to 55) and platform's `arbitrary_color` (21 to 22) and `native_control` (444 to 457) rose, so those rows kept their earlier counts and head and only recorded `settings_layout`, read at the head the table names.
Router is not in the shipped baseline; its registration and baseline belong to its adoption change. Its default branch (`0666df3b8`) counts 4: the left-nav `SettingsShell` views `settings-a`, `settings-b`, `settings-endpoints` and `settings-usage`.

| Surface | Head | Settings layout | Counted files |
| --- | --- | ---: | --- |
| website | `054d3250f` | 0 | |
| sandbox | `315aa3675` | 2 | `pages/dashboard/Settings.tsx`, `pages/dashboard/sandbox-session/SettingsTab.tsx` |
| platform | `315aa3675` | 0 | |
| intelligence | `315aa3675` | 1 | `pages/Settings.tsx` (the tab strip over Settings, Webhooks and Alerts) |
| gtm | `4dbeabd99` | 1 | `routes/app.workspace.settings.tsx` |
| tax | `3ede28010` | 1 | `routes/app.settings.tsx` |
| legal | `a4d952d0e` | 1 | `routes/app.workspace.settings.tsx` |
| insurance | `5ce0764e4` | 1 | `routes/app.workspace.settings.tsx` |
| creative | `45ed1c289` | 1 | `routes/app.workspace.settings.tsx` |
| physim | `4a2216442` | 0 | |
| hospitality | `9d7faf8d8` | 5 | `web/AgentProfileSettings.tsx`, `BusinessSettings.tsx`, `GuestGuidebookSettings.tsx`, `PhoneLineSettings.tsx`, `SummarySettings.tsx` (the ShellHeader segmented sections) |
| audits | `24f56e7de` | 0 | |
| browser | `3b55174f8` | 1 | `pages/settings.tsx` |
| builder | `e0c8ed540` | 1 | `routes/app.$agentId.settings.tsx` |
| blueprint | `e7367c104` | 4 | `routes/settings.partner.$partnerId.tsx`, `routes/settings.partner._index.tsx`, `components/@settings/tabs/settings/SettingsTab.tsx`, `components/@settings/tabs/partner-dashboard/PartnerSettingsTab.tsx` |
| super | `ebb6d8a1a` | 0 | |

## Shell header ratchet, 2026-10-11

After every agent app adopted sandbox-ui ShellHeader and the one transcript scale, the baseline was lowered from each default branch: header_height_literal is 0 for hospitality (was 8), gtm (4), physim (3), tax (2), creative (2) and builder (1); transcript_type_override is 0 everywhere. A product cannot add a header height or restyle transcript text again without raising a gated count. website (4), platform (2) and blueprint (1) are not agent apps and keep their counts.
transcript_type_override also matches a message role attribute (`[data-role="assistant"]`, `[data-assistant-prose]`): creative restyled agent paragraphs that way at 1.75 !important, which the class-based pattern missed. Headings, code and tables inside a message keep their own sizes and are not counted.

## Shell header and transcript baseline, 2026-10-10

Recorded from each default branch when `header_height_literal` and `transcript_type_override` were added; each surface ratchets to 0 as it adopts `ShellHeader` and the shared transcript scale.
The same refresh lowered other counts that had fallen since their rows were written; sandbox's `native_control` (54 to 57) and platform's `arbitrary_color` (21 to 22) and `native_control` (444 to 448) rose, so those rows kept their earlier counts and head and only recorded the new metrics.

| Surface | Head | Header height literal | Transcript type override |
| --- | --- | ---: | ---: |
| website | `88cf5074e` | 4 | 0 |
| sandbox | `d34b2d630` | 0 | 0 |
| platform | `014fd01e8` | 2 | 0 |
| intelligence | `abe2f910b` | 0 | 0 |
| gtm | `9c6b7a929` | 4 | 0 |
| tax | `54448faf7` | 2 | 0 |
| legal | `075784fc5` | 0 | 0 |
| insurance | `5ce0764e4` | 0 | 0 |
| creative | `f0e2134d4` | 2 | 0 |
| physim | `ee37d9941` | 3 | 1 |
| hospitality | `d9f4270af` | 8 | 1 |
| audits | `af6c5106a` | 0 | 0 |
| browser | `e2de2b85e` | 0 | 0 |
| builder | `97f77723a` | 1 | 0 |
| blueprint | `978ff883f` | 1 | 0 |
| super | `34483f7ae` | 0 | 0 |

## Shell override baseline, 2026-10-09

Recorded from each default branch when `shell_override` was added.
Platform's row kept its earlier counts and head because its `arbitrary_color` (21 to 22) and `native_control` (444 to 448) rose since that row was written; only `shell_override` was recorded for it.

| Surface | Head | Shell override |
| --- | --- | ---: |
| website | `ef34ced49` | 0 |
| sandbox | `d34b2d630` | 6 |
| platform | `014fd01e8` | 1 |
| intelligence | `d34b2d630` | 0 |
| gtm | `a5956b145` | 5 |
| tax | `53b2f8ca5` | 0 |
| legal | `5e68b59dd` | 0 |
| insurance | `08130078b` | 0 |
| creative | `8e5e3fff3` | 0 |
| physim | `2f94ff829` | 0 |
| hospitality | `4239a87dc` | 0 |
| audits | `af6c5106a` | 4 |
| browser | `e2de2b85e` | 4 |
| builder | `b9a4f52dc` | 0 |
| blueprint | `1ac4236f8` | 2 |
| super | `30e0cd527` | 0 |

GTM's 5 are the chat surface's own recessed gutter (removed with the companion's inset surface) and the Vault page's chat-rail toggles.

## Sizing and type baseline, 2026-10-08

Recorded from each default branch when the sizing metrics were added. Insurance joined as a surface in the same change.
Platform's row kept its earlier counts and head because its `arbitrary_color` rose from 21 to 22 since that row was written; its sizing counts were read at develop `b22b58f29`.

| Surface | Head | Font size literal | Size literal | Native control | Control override |
| --- | --- | ---: | ---: | ---: | ---: |
| website | `88fa36301` | 155 | 1 | 9 | 0 |
| sandbox | `b22b58f29` | 27 | 12 | 56 | 0 |
| platform | `b22b58f29` | 32 | 8 | 444 | 0 |
| intelligence | `b22b58f29` | 14 | 3 | 50 | 0 |
| gtm | `626313ec7` | 55 | 6 | 74 | 10 |
| tax | `d8cecba36` | 25 | 4 | 30 | 8 |
| legal | `3dda84fd4` | 19 | 1 | 38 | 4 |
| insurance | `8ab1851d5` | 65 | 0 | 35 | 0 |
| creative | `459b7f342` | 84 | 3 | 67 | 5 |
| physim | `d5fdb4760` | 302 | 0 | 52 | 0 |
| hospitality | `871f7e62b` | 116 | 0 | 83 | 0 |
| audits | `af6c5106a` | 103 | 8 | 16 | 12 |
| browser | `e2de2b85e` | 26 | 3 | 16 | 10 |
| builder | `031de7609` | 55 | 4 | 80 | 1 |
| blueprint | `1ac4236f8` | 50 | 28 | 404 | 18 |
| super | `30e0cd527` | 427 | 0 | 0 | 0 |

Insurance's first row also records raw palette 73, hex 162 and CSS variable definitions 183.

`page_heading` was recorded on 2026-10-08 from the same default branches:

| Surface | Head | Page heading |
| --- | --- | ---: |
| website | `88fa36301` | 16 |
| sandbox | `b5c219b1e` | 11 |
| platform | `014fd01e8` | 37 |
| intelligence | `b5c219b1e` | 7 |
| gtm | `04d7fbd6a` | 27 |
| tax | `d8cecba36` | 12 |
| legal | `3dda84fd4` | 13 |
| insurance | `8ab1851d5` | 15 |
| creative | `459b7f342` | 7 |
| physim | `d5fdb4760` | 2 |
| hospitality | `444d554b2` | 12 |
| audits | `af6c5106a` | 10 |
| browser | `e2de2b85e` | 1 |
| builder | `7b8014524` | 16 |
| blueprint | `1ac4236f8` | 30 |
| super | `30e0cd527` | 0 |

## Baseline, 2026-10-05

| Surface | Repository (branch @ head) | Palette | Hex | Arbitrary color | CSS var defs | Local primitives |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| website | tangle-website (master @ 68e009e45) | 7 | 1110 | 0 | 106 | 0 |
| sandbox | agent-dev-container products/sandbox/web (develop @ 014fd01e8) | 0 | 84 | 2 | 94 | 1 |
| platform | agent-dev-container products/platform/web (develop @ 014fd01e8) | 0 | 24 | 21 | 11 | 6 |
| intelligence | agent-dev-container products/intelligence/web (develop @ 014fd01e8) | 14 | 116 | 0 | 35 | 1 |
| gtm | gtm-agent (master @ 7a11a251e) | 67 | 99 | 0 | 177 | 0 |
| tax | tax-agent apps/web (main @ 232898919) | 133 | 8 | 7 | 8 | 0 |
| legal | legal-agent (main @ 0a0580127) | 1 | 136 | 2 | 267 | 0 |
| creative | creative-agent (master @ 511f5fd6f) | 223 | 307 | 35 | 337 | 0 |
| physim | physim apps/web (main @ d25cc6549) | 0 | 328 | 0 | 108 | 0 |
| hospitality | hospitality-agent (main @ bae7af661) | 0 | 168 | 0 | 205 | 0 |
| audits | redteam packages/website (main @ 4c65033a1) | 126 | 111 | 89 | 11 | 0 |
| browser | bad-app (main @ 2ed27c21f) | 43 | 40 | 43 | 45 | 0 |
| builder | agent-builder (main @ d9d8f3415) | 99 | 46 | 1 | 71 | 0 |
| blueprint | blueprint-agent apps/web (develop @ 85babb06b) | 2585 | 129 | 49 | 2 | 2 |
| super | super-agent public (main @ 617315b40) | 0 | 501 | 0 | 104 | 0 |

### Differences from the company baseline

Where both read the same commit, every count matches except `arbitrary_color`.
`drift.py` passed its arbitrary-color pattern `-\[(?:#|rgb|hsl|oklch)` to `git grep` as a bare argument; it begins with `-`, so `git grep` rejected it as an unknown option and the script counted 0 for every surface.
This scanner passes patterns with `-e`, which gives sandbox 2, platform 21, tax 7, legal 2, creative 35, audits 89, browser 43, builder 1 and blueprint 49.

`drift.py` read `origin/main` for agent-dev-container and blueprint-agent, whose default branch is `develop`.
The consumer gate compares a pull request branch with this baseline, so the baseline reads the default branch.
For agent-dev-container, `develop` was 927 commits ahead of `main`: platform moved from 188 to 211 source files, hex 4 to 24, CSS var definitions 5 to 11 and local primitives 4 to 6; sandbox CSS var definitions moved from 83 to 94; intelligence did not change.
For blueprint-agent, `develop` was 3 commits ahead and only `arbitrary_color` differs.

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

A pass bounds aggregate source counts for recorded metrics. Removals can offset additions; unrecorded metrics do not fail. Record installed Brand revision, registered surface, scanned commit, baseline revision, roots, exclusions and changed-file findings in consumer evidence. Missing coverage stays UNCHECKED. Router registration and baseline belong to its adoption change, alongside runtime proof. See the [design bible](design-bible.md#principles-and-evidence) and [evidence contract](design-evidence-contract.md#drift-accountability-and-release).
