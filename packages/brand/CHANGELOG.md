# Changelog

## 1.31.47

### Patch Changes

- 0900656: Name `@types/react`, and for UI also `@types/react-dom`, as optional peers. With an installer that links only what a package names, such as pnpm with its global virtual store, props keep their types and event handlers are no longer an implicit `any`.

## 1.31.46

### Patch Changes

- 6121bb2: The chat composer paints its fill over the panel it sits on. An app that loads `@tangle-network/brand/styles/foundation.css` gets a dark composer that stands out from the chat panel and keeps its ring; before, the two were almost the same colour. Foundation no longer styles `[data-testid="composer-card"]`. An app that added its own fill for this can remove it. A composer that sits on something other than the chat panel should set `--chat-panel` to that colour.
- e170dde: A reasoning row in a transcript now has the same fill as the tool rows around it, so in dark mode it no longer looks sunk in a side panel or a dialog. It shows a light bulb; the picture icon stands for image files only. An app with its own `[data-work-sprite]` rules must add one for `bulb`, or remove its copy and use the one in Brand; without it, the row shows a blank page icon. `--transcript-thinking-surface` still sets another colour.

## 1.31.45

### Patch Changes

- a7d850f: `ChatSidebar` takes `framed`: Disco's sidebar, with the page as one rounded sheet on its plane. It has one text size, one column for icons and faces, no edge line and no scrollbar, and a list that goes on under the edge fades into it. Folding it moves only its edge, and `mark` stands on the button that opens it again. An app that leaves `framed` out looks as before. New `SettingsPage`, `SettingsPanel` and `SettingsLink` draw an app's settings as one column of soft panels, with a page for each subject.

## 1.31.44

### Patch Changes

- 44376b8: Waiting runs are grey in a run bar, as the word "Waiting" and its hourglass are, instead of amber. `--run-mix-waiting` keeps its lightness, so it stays apart from the darker `--run-mix-cancelled` and from every other part, also for people who see colours differently.

## 1.31.43

### Patch Changes

- 299c74a: The corner scale is set once, on `:root`, so one line on `:root` after `tokens.css` keeps a site's old corners. In 1.31.42 that line also had to name the theme: `:root, [data-theme="website"], .dark { --radius-control: 10px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 10px; --radius-cover: 20px; }`. A drawing that must stay exactly as it was also keeps its `--transcript-font-size`. No corner changes.

## 1.31.42

### Patch Changes

- c692fdd: One corner scale: tag 4px, control 8px, card 12px, dialog 16px and pill, in px so a corner is the same in every app. Buttons and fields without a corner of their own go from 10 to 8 pixels; they read `--radius-control`. `rounded-lg` goes from 10 to 12, `rounded-sm` from 6 to 4, and `--radius-cover` (20) and `--radius-sheet` (24) become 16. A site that must stay as it was sets the old numbers on `:root` after `tokens.css`: `--radius-control: 10px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 10px; --radius-cover: 20px`.
  
  `rounded-sm` is a tag, `rounded-md` a control, `rounded-lg` and `rounded-xl` a card and `rounded-2xl` a dialog. Alert dialogs are dialogs, and so are the message box's panels on a phone (28 before). `foundation.css` no longer sets its own corners.

## 1.31.41

### Patch Changes

- ede2179: A panel that slides in from an edge has round inner corners and a soft edge, with no line down its side. It stays square where it meets the screen, and on a phone when it covers the whole width.
  
  Native radios, checkboxes and sliders are violet instead of the browser's blue.

## 1.31.40

### Patch Changes

- debd6d0: No more strips down one side of a thing. A quotation is indented and quieter, a file ticket is plain paper, and the running line and printed output in a code example stand on a fill. An app can refuse new strips in its own build with `sideStrips` from `@tangle-network/brand/side-strips`.

## 1.31.39

### Patch Changes

- c1b878a: A chat reads at 16px instead of 18. Only an app that wants to keep 18px needs a line in its styles: `body { --transcript-font-size: var(--font-size-lg); }`.

## 1.31.38

### Patch Changes

- 1b95f34: Links and running work on light pages use the same violet as the buttons, a little deeper so they read on every tinted row. Code samples keep their colours.
- 806e2da: Every site and app that takes this version shows its 12 and 14px text at 15px. This covers `text-xs`, `text-sm`, labels, help text, and small and medium controls, in Tailwind and in the shared tokens. Look at crowded tables and narrow cards after you update.
  
  A size a page writes itself stays as it is, and so do the initials in an avatar. Inline code stops at 15px.

## 1.31.37

### Patch Changes

- 07fd309: `@tangle-network/brand/css-validation` exports `assertScopedHasSelectors`, which finds a `:has()` on the page or on a bare element. The package's own build runs it on every stylesheet Brand and UI ship.
- 24e9ca1: Dark cards, menus and tooltips have no bright line along their top edge.
- ee1d952: Work under way is violet everywhere: the dot and count in a chat list, the line above the message box, the file an agent has open, and the light on a wire. It was amber in those places and violet in others. A design sheet's `working` colour still changes all of them.

## 1.31.36

### Patch Changes

- e962784: Files and work are marked by plain line icons in the file tree's colours, not painted objects. `Sprite` and `spriteFor` keep their names; a task has one icon, a terminal has its own, and `idle` no longer draws anything. `FileTabs` and `FileTree` use the file browser's icons.

## 1.31.35

### Patch Changes

- a39f345: `Logo` sets a product's name as tall as the drawn "Tangle" beside it. "Sandbox" was 12 px beside letters the height of 15 px type at the small size, and the gap grew with each size.

## 1.31.34

### Patch Changes

- d7fc408: `tangle-drift` also counts a name typed beside `<Logo variant="icon" />`, and no longer counts a sentence that follows a decorative knot.

## 1.31.33

### Patch Changes

- 5203a92: `Logo` draws the official logo. Its name was "Tangle" typed in the page's font; it is now the drawn name, in the text colour around it. Sizes, `suffix` and `className` keep working and it takes the same room. `wordmarkSvg` from `@tangle-network/brand/knot` gives the same logo without React. `tangle-drift` counts a name typed beside the knot as `typed_logo`.

## 1.31.32

### Patch Changes

- c933801: One header and footer for every Tangle site. `@tangle-network/ui/site-frame` holds `SiteNav`, `SiteFooter`, the company's own destinations (`tangleSite`) and `bindSiteNav` for pages that ship the markup without React; its styles are `@tangle-network/ui/styles/site-frame.css`, which `marketing.css` includes. They follow the tangle.tools design, on light and dark pages; `data-ground="light"` or `"dark"` beside `data-theme="website"` gives a page the same white or near-black ground. The nav takes `menus`, `tools` and `account`. Existing props keep working. Brand adds `TangleWordmark`, the official logo as one drawing.

## 1.31.31

### Patch Changes

- 3f9a095: Selected and folded sidebar rows are flat fills, without the raised edge and shadow. A composer in a column wider than 760px sits in the middle of it. The boxes of a code field use the same fill as every other field, so they stay lighter than a dark card.

## 1.31.30

### Patch Changes

- 7650898: A design sheet can set the working light for light and dark mode. Small control text and field heights grow with the body size.

## 1.31.29

### Patch Changes

- 134605b: A design sheet's base type size now reaches labels, rows and captions. A wider scale ratio no longer shrinks small text.

## 1.31.28

### Patch Changes

- 6153794: Change a look with one design sheet and try it live on the workspace, feed, settings and spending screens. Compare the same work across looks in dark and light, with a warning when a surface blends into its neighbour.

## 1.31.27

### Patch Changes

- cbff7fc: Agents without artwork get a pixel creature in one of eight paint colours that follows them from the picker to their replies. Messages sent via a known agent show its real logo, and people keep their photos or initials.
- 083e337: The file tree separates the open file from the one being worked on, and file comparisons highlight changed words. A run can follow the agent from a file to its command output, with controls to pause and resume.
- c7e6530: Follow a purple cable from an assignment to its worker and watch a light travel while the run is active. Finished runs put the result and its evidence first, with larger text on phones and desktops.
- 0ca5ba5: Files open with their name, path and controls in one row, leaving more room to read. Work cards have a picture, a clear open button and a paper ticket for downloads.
- ae5b972: Files, saved work and empty states now show painted tools beside their names. The same work keeps its picture when you open it, and its optional light stays still with reduced motion.
- 0ca5ba5: Generated views can show a temperature chart with its source readings and return answers from labelled fields. The Spring, Ink, Desk and Lamp surfaces keep fields and readings clear as new data arrives.
- a83ffae: Workspaces now use Spring’s purple, near-black and cool grey colours from the sidebar through to open files. The account menu can remember Spring, Ink, Desk or Lamp and follow your choice of system, light or dark mode.
- 0ca5ba5: Open a tool or thought to read its output at message size, with file names and copy controls tucked into the code. Each thought and its text now appear as they arrive, and inline code has warm red ink in chat and the editor.

## 1.31.26

### Patch Changes

- aa46836: Choose from 21 coding agents, including Goose, and see each agent’s logo and terminal command.
  Daily prices and spending caps now open on a plain card, with a softly tinted painting available as an option.

## 1.31.25

### Patch Changes

- afa9b57: Chat titles line up with section labels, and the current chat has a raised, rounded highlight with activity on the right. The account menu shows your balance, theme choices, and the actions your app offers.
- 2510116: Choose the agent, model, harness and thinking level beside Send, and get your preferred level back when you return to a model that supports it.
  The composer glows when focused, and a moving light shows where to stop a reply.

## 1.31.24

### Patch Changes

- 26a3283: Add the dark and light chat surface tokens, flat sidebar rows with trailing status, and collapsible sections with aligned labels.

## 1.31.23

### Patch Changes

- 7c7feea: Match field labels, values and control heights across forms. Fields take their fill from the panel underneath. Segmented choices fit their labels or share the row equally. Comparison tables keep plan names in view on phones and desktops.

## 1.31.22

### Patch Changes

- 500f7a0: One primary button and one terminal palette.
  
  - `buttonVariants({ variant: "sandbox" })` now renders the same classes as `default`, so every primary button on sandbox.tangle.tools matches the rest of the family. The `sandbox` name stays as an alias and goes at the next major.
  - Brand adds the terminal's roles beside the code surfaces: `--terminal-background`, `--terminal-foreground`, `--terminal-cursor`, `--terminal-cursor-accent`, `--terminal-selection` and the 16 ANSI colours (`--terminal-red`, `--terminal-bright-red` and so on), with the values the run stage already drew, so nothing changes on screen. `terminalPalette` (from `@tangle-network/brand`) carries them resolved for canvas renderers.
  - ui exports `terminalTheme`, the one xterm theme, from `primitives`, `marketing` and `story`. TerminalStage and RunTimeline pass it to TerminalReplay; `INK_THEME` is now an alias of it and goes at the next major. TerminalReplay always draws on its box's ground.

## 1.31.21

### Patch Changes

- 0515920: `styles/foundation.css`: the checked segment of a segmented control is a 9% ink wash over its track (was 12%), so the accent text on it keeps 4.5:1 when the control sits in a dark sheet (4.59:1, from 4.24:1). It still steps +4.4 L above the track and keeps its border.

## 1.31.20

### Patch Changes

- 047d69f: Chart tokens that carry one meaning each: `--chart-focus` and `--chart-focus-tint` (the subject of a figure), `--chart-pass` (verified), `--chart-caution` (not first, not shown, prior art) and `--chart-fail` (refused, bounced). Each is a `light-dark()` pair validated with the dataviz validator against its card (dark `#191826`, light `#ffffff`): lightness band, chroma floor, colour-blind separation (worst 9.7 dark, 9.8 light) and normal-vision floor (17.2, 17.4) all pass. The resolved hex values are in `palettes.*` as `chartFocus`, `chartFocusTint`, `chartPass`, `chartCaution` and `chartFail`, so figure renderers that cannot read CSS (the Disco present-media kit) read them from Brand instead of keeping a second palette.
- 2fcc54e: Add `styles/foundation.css`, an opt-in surface ladder for apps on dark: every well, field, segmented track, outline button and `bg-accent`/`bg-muted` hover is a 7% wash of the text colour over its parent, so it sits lighter than whatever holds it on dark and darker on light (6%); a card inside a dialog rises above the dialog. It also maps brand's font-size steps onto one ramp of roles with a 15px floor (`--type-*`), and adds a spacing and inset scale, icon sizes tied to the control scale, and context gradients with a glow (`--context-*`, `.tangle-context-ring`). Disco is the first consumer.

## 1.31.19

### Patch Changes

- 4de73b7: One neutral family: ink takes the theme's hue, dark fields sit lighter than what holds them, and the long-form paper is for reading only.
  
  - Brand: every ink tier (primary, secondary, muted, dim, and the light inverse surface) takes the theme's own hue at OKLCH chroma 0.01 instead of a hue-0 grey, so text, planes and lines read as one family. Canonical light primary `#232323` becomes `#212227`, muted `#5d5d5d` becomes `#5c5d64`; canonical dark primary `#e6e6e6` becomes `#e7e6ee`, muted `#ababab` becomes `#aaaab1`. Every contrast floor the solver holds is unchanged.
  - Brand: in dark a field sits one plane above what holds it, so the page is darkest, a card lighter, a field lighter again and a popover lightest. `--well-page` was the page mixed 30% toward black (`#040307` under a `#0b0a13` page); it is now the card plane, `--well-card` the raised plane and `--well-raised` the popover plane. On the top plane (`--well-raised-2`, and the new `--well-overlay` that a `role="dialog"` or `"alertdialog"` sets as `--well`) a field takes one plane down. Named dark themes follow the same order; Hospitality keeps its tuned ladder. Light fields are unchanged. Intelligence now reads `--text-muted` and `--text-dim` from its own planes (the canonical dim fell to 4.2:1 on its lighter popover).
  - Brand README: the long-form paper (`--longform-paper`) is for long-form reading only, never an app's conversation surface.
  - UI: the `SegmentedControl` row thumb takes the popover plane so it still steps off its well. `marketing.css` keeps recorded windows and command boxes recessed through its own `--mk-well`.
  - UI: a "Foundations/Surface ladder" story shows a conversation with its composer, a card of fields under an open menu, a dialog of fields and reading text.

## 1.31.18

### Patch Changes

- 18fa3f6: Code surfaces share one palette. Brand adds `--code-*` colour roles (surface, edge, text, output, dim, prompt, done, selection, syntax tokens, Copy and inline code), each one light and one dark value written as `light-dark()`, so a surface follows its section's `color-scheme`. `[data-code-scheme="dark"]` and `[data-code-scheme="light"]` pin the same pairs on a subtree, because builds that polyfill `light-dark()` (Tailwind's Lightning CSS pass in Storybook) resolve it where the role is declared, not where it is painted. Existing `--syntax-*` and `--code-keyword`-style names keep their served colours.
  
  UI adds `CommandRow` (always ink, a lilac `$` that cannot be selected or copied, wraps under its own first letter, 80px Copy chip) and `CopyChip` to primitives; `InstallRow` now renders `CommandRow`. `bindCopyButton` and `CopyButton` set `data-copy-state` (`idle`, `done`, `failed`), and `styles/presentation.css` (also `styles/code-surfaces.css`) draws "Copied" and the tick from it without a width change. `bindCommandRow` wires a server-rendered row. The package has one clipboard writer: `copyText` now uses `writeClipboard`, so a refused clipboard permission reports failure instead of retrying through `execCommand`.

## 1.31.17

### Patch Changes

- 9ec89e0: State layers, surface roles and a deeper ink, so hover, selection and overlays read on every plane.
  
  - Brand adds `--state-hover`, `--state-selected` and `--state-pressed`: the ink at 7%, 10% and 12% in light and 6%, 8% and 10% in dark, registered as `bg-state-*`. A hover now steps 1.11 to 1.18:1 off any plane; the old light hover was the page colour (1.009:1). `--color-accent` and `--color-muted` (Tailwind and the runtime bridge) and `--ix-hover-bg` now resolve to `--state-hover`, so existing `hover:bg-accent`, `hover:bg-muted` and `--ix-hover-bg` call sites become visible without edits. The `--accent` and `--muted` channel triples are unchanged.
  - Brand adds the surface roles `--surface-chrome`, `--surface-content`, `--surface-sunken` and `--surface-overlay` (`bg-surface-*`) on the existing planes.
  - Brand retunes the primary ink to the strongest neutral under the 15.9:1 reading ceiling: light `#3f3f3f` to `#232323` (13.6:1 on the page, 15.7:1 on a card), canonical dark `#d7d7d7` to `#e6e6e6`. Primary against muted moves from 1.60:1 to 2.39:1 in light and 1.84:1 in dark. Secondary ink sits halfway. Field and strong borders are rebased so they keep their values.
  - Brand removes `--ix-hover`, `--ix-press` and `--ix-after`: a hover no longer glows and a mouse click leaves no ring. `--ix-hover-border` is a darker neutral edge instead of the ring hue.
  - UI: `ixControl`, `ixField`, `ixControlSoft` and `ixRow` use the state layers; `ixControlAfter` is an empty recipe. `ixSelected` keeps the accent for a chosen value and paints the current page and an active tab with the neutral selected layer. Outline buttons and interactive cards lay the state over their fill (`ixFillLayer`); secondary buttons are a tonal fill.
  - UI: underline tabs (`TabsTrigger`, `SegmentedControl` tabs) drop the tinted box: one weight, primary ink when selected, a 3px accent bar the width of the label. `TabsList variant="underline" fill` spans the container in equal cells.
  - UI: `Popover`, `ContextMenu`, menus, `Dialog` and `Sheet` paint the overlay plane with `--shadow-overlay`. Settings navigation and data-table rows select with the neutral layer, without an accent ring or bar.
  - UI: `Slider` takes `scale="log"`, `marks` and `formatValue`.

## 1.31.16

### Patch Changes

- 7344a3b: Lower the Disco design baseline to the served app at 2ddf754a. It now has two native controls, one local page heading and two shell overrides.

## 1.31.15

### Patch Changes

- a988392: Use the shared interface typeface and reading size for message bodies, increase help text, and tint incoming participant messages by their author's identity. Keep the full text available through one keyboard-accessible disclosure.

## 1.31.14

### Patch Changes

- 79dfbb0: Check design drift in a local product against a pinned Git commit with the same UI roots and rules on both revisions.

## 1.31.13

### Patch Changes

- 2a31ab4: Add installation and first-use examples to the published package guides.

## 1.31.12

### Patch Changes

- 8a5049f: Add long-form reading tokens: `--font-reading` (Source Serif 4, with Charter- and Georgia-class fallbacks) and a warm paper/ink pair for articles, `--longform-paper` / `--longform-ink` (15.9:1), with `--longform-ink-muted` (8.4:1), `--longform-rule` and `--longform-figure`. Headings, figures and controls keep the existing faces.

## 1.31.11

### Patch Changes

- f9822bd: `tangle-drift` disco baseline lowered from disco-agent main 1ff92f4c (served): css_var_defs 4 -> 3, font_size_literal 17 -> 12.

## 1.31.10

### Patch Changes

- dfba0b0: Ship one Tangle icon set (an opaque 180x180 apple-touch-icon, SVG favicon and ICO) and the head links that name it.

## 1.31.9

### Patch Changes

- d5ff1b5: Compose route and document metadata through one shared owner, keeping canonical URLs on the product origin and rejecting partial social overrides.

## 1.31.8

### Patch Changes

- 0eb4b3f: `tangle-drift` disco baseline lowered from disco-app main 0b218855: nav_row_hand_painted 2 -> 0.

## 1.31.7

### Patch Changes

- 734f672: `tangle-drift` disco baseline lowered from disco-app main 1f892abf: local_mark_composition 4 -> 0.

## 1.31.6

### Patch Changes

- afa5a67: `tangle-drift` disco baseline lowered from disco-app main a750796c: primitive_control_composition 1 -> 0, local_mark_composition 6 -> 4, control_override 1 -> 0.

## 1.31.5

### Patch Changes

- 5cf959d: `tangle-drift` scans Discovery (`--surface disco`, tangle-network/disco-app `web`) and gates three composition metrics: `primitive_control_composition` (a `DropdownMenu`, `Popover`, `Select` or `Command` import from `@tangle-network/ui/primitives`, where sandbox-ui owns the pickers), `local_mark_composition` (a `HarnessLogo` or `ModelBrandStack` placed by hand instead of sandbox-ui `SeatMark`) and `nav_row_hand_painted` (a selected row painted without `ixRow` + `ixSelected` on `aria-current`, or an action nav item made the active location). A consumer's own baseline keeps passing until it records them.

## 1.31.4

### Patch Changes

- b22474e: Publish the brand source merged after 1.31.3 (#512): the Logo wordmark is semibold with the suffix in `--accent-text`, `globals.css` adds the `status-dot-creating`, `status-dot-warm`, `status-dot-cold` and `status-dot-deleted` lifecycle classes, and the shipped `tangle-drift` baseline is lowered to the current website measurement.

## 1.31.3

### Patch Changes

- 2da4253: Own the categorical chart series palette in both themes so retained records, live charts and provenance graphs share one color source.

## 1.31.2

### Patch Changes

- d8990b5: Re-export canonical server-safe speaker grouping from AgentInterface; preserve every UI chat name. Record the adopted GTM heading reduction in the owning drift baseline.

## 1.31.1

### Patch Changes

- 1986f4e: Generate canonical and named palettes, ink tiers, status colours and accent roles from shared theme inputs. Preserve public token names and mode boundaries while giving named themes their own raised planes and wells.

## 1.31.0

### Minor Changes

- 36a423d: Per-user accent scopes. `data-accent="violet" | "orange" | "teal" | "blue" | "pink" | "brown" | "cyan" | "lime"` on `<html>` or any theme boundary rebinds the four indigo roles (fill, mark, line, ink) and the ring to that category's hue, in both modes and inside every named theme; buttons, focus, selection, interaction states, wells, gradients and the chart accent follow, while planes, body ink and status stay the theme's. `gen-ladders.mjs` solves each hue's roles (`--tone-<hue>-{fill,ring,mark,line,ink}`): the fill carries white at 4.5:1, the ink clears 4.5:1 on the page, the card and every selected tint, the line and the focus border clear 3:1. No picker ships; a product sets the attribute.
  
  `tangle-drift`'s `settings_layout` counts a settings page as composed when it binds the shared frame with `bindSettingsNav` from `@tangle-network/ui/presentation`, as a server-rendered host does, as well as when it imports `@tangle-network/agent-app/settings-react`.

## 1.30.0

### Minor Changes

- 29e2a49: One loop period, one shadow colour and one radius ramp.
  
  - `--duration-ambient` (2000ms) and `--motion-ambient` (ease-in-out) are the only loop period on a page; the shared `tangle-breathe` keyframe breathes a running mark on them, opacity only. Reduced motion keeps that period, so the essential "still working" signal survives.
  - `--shadow-color` is the one shadow colour, as HSL channels: black in dark, `220 40% 8%` in light. Every spine shadow, the agents and hospitality themes and system.css draw in it; hospitality's forest-tinted shadow becomes the light shadow colour. The dark `--shadow-overlay` no longer inverts into a white halo.
  - Radius roles are one ramp: `--radius-tag` 4, `--radius-control` 8, `--radius-card` 12, `--radius-container` 16, `--radius-pill`. `--radius-chip`, `--radius-field` and `--radius-panel` keep their values as aliases of control, card and container.

## 1.29.0

### Minor Changes

- 4678ab2: The canonical spine (`:root`, `.dark`, `.light`, `data-theme` `dark`, `light`
  and `tangle-dark`) has a real surface ladder. `--hsl-raised` is now the spine's
  L3 plane and `--hsl-raised-2` its L4 plane, instead of both repeating the card,
  and every adjacent plane and well is at least 4.4 OKLCH L apart (gated in
  `surface-ladder.test.ts`):
  
  - Dark: page `#0a0a14`, card `#191826`, raised `#252237`, raised-2 and popover
    `#312e47`. A field in a raised card takes the card colour instead of the page's
    near-black well, and dark cards and menus carry the 1px top highlight
    (`--edge-highlight`).
  - Light: page `#eceef3`, card white, raised `#edeff4`, raised-2 white. A field in
    a raised card is white.
  
  `--hsl-secondary` and `--hsl-popover` moved with the ladder (dark `#221f33` to
  `#252237`, `#2c2942` to `#312e47`; light `#f2f3f8` to `#edeff4`). Named themes
  other than Hospitality keep their flat ladder.
  
  One hairline: `--border-subtle` and `--border-default` now alias `--hsl-border`
  in the spine, so every divider, card edge and table rule renders one colour. The
  dark hairline is `#37364a` (1.5:1 on the card, as documented; it measured 1.2:1).
  `--glass-border-hover` now follows `--border-hover`.
  
  The `--font-size-xs`, `-sm`, `-base` and `-lg` tokens now equal Tailwind's
  `text-xs`, `text-sm`, `text-base` and `text-lg` (12, 14, 16 and 18px; they were
  11, 12, 15 and 16px), so `sm` means 14px in CSS and in a class. `text-eyebrow`,
  the `Heading` eyebrow and subsection variants and `.tangle-api-meta` keep their
  rendered sizes on the new steps. Code that relied on the old values reads
  `--font-size-xs` for 12px captions and `--font-size-base` for 16px emphasis.

## 1.28.0

### Minor Changes

- 069f422: Each colour in the canonical spine is declared once, as a role, and every other
  name of that colour aliases it: planes derive from the `--hsl-*` channels, the
  four indigos (`--hsl-primary` fill, `--brand-primary` mark, `--brand-cool` line,
  `--accent-text` ink) carry every `brand-*`, `md3-primary*` and gradient name, and
  one ink per status hue carries its `surface-*`, `status-*`, `md3-*`, `code-*`,
  `syntax-*` and shadcn channel. Every public token name is kept.
  
  Values that moved, all toward the hand-tuned inks: dark `--status-*`,
  `--hsl-success`, `--hsl-warning`, `--hsl-info` and `--hsl-destructive` are the
  pastel `--surface-*-text` inks instead of saturated fills (a status fill now
  carries dark text, as the destructive one did); light `--hsl-warning` is the
  `--surface-warning-text` orange instead of the 1.6:1 yellow; `--brand-glow` is
  the accent ink (`#A5B4FC` dark, the bright indigo in light, so prose links read
  on paper); `--brand-vibrant` is the brand mark; syntax and `--code-*` colours are
  the status and tone inks, with keywords on the categorical violet instead of the
  accent; `--hsl-primary` and `--btn-primary-bg` agree at `#4c3fc6`; the sidebar
  hover and border are the spine's L3 plane and hairline; one-unit plane drifts
  (`#12111f`, `#f6f7fa`, `#f1f2f7`, `#c7c6d6`) collapse onto their channels.
  
  Tailwind's `bg-brand`, `text-brand-glow` and `bg-status-*` utilities now follow
  the mode and the named theme instead of one static value. `tangle-dark` declares
  nothing: `tokens.css` seeds the complete dark spine on its selector. A shared
  `scripts/css-resolve.mjs` reads aliases for the generators and the style tests,
  and `tokens.test.ts` holds a ratchet on hex literals per spine (28 dark, 25 light,
  outside the generated tones).

## 1.27.1

### Patch Changes

- e652c36: Expose social metadata declarations to TypeScript consumers using legacy Node
  module resolution. The modern package export, runtime code and styles stay the same.

## 1.27.0

### Minor Changes

- 3527225: Publish framework-neutral social metadata for server-rendered and static product pages. Keep the poster fallback, canonical URL, alt text and optional video properties together without importing React or claiming social-client playback.

## 1.26.2

### Patch Changes

- 916d254: Scope GTM design drift to application UI by excluding its customer ad-renderer assets. Add owning-surface exclusions without changing drift baselines or allowing consumer overrides.

## 1.26.1

### Patch Changes

- e14783a: The shipped drift baseline lowers `settings_layout` from each default branch after the apps adopted agent-app `settings-react`: gtm, tax, legal, creative, browser and builder record 0, hospitality 3 (was 5) and blueprint 3 (was 4).

## 1.26.0

### Minor Changes

- c7e7664: `tangle-drift` gates `settings_layout`: settings page files (route or page modules whose path names settings, or files named for their settings, such as `BusinessSettings.tsx` or `SettingsTab.tsx`) that import nothing from `@tangle-network/agent-app/settings-react` and sit under no settings layout that does. Only a layout covers its children (a Next.js `layout`, a flat route parent or a `route.tsx` folder route); a composing `page` or `index` covers only itself. Cards, sections, dialogs, hooks, menus and buttons are not pages. The shipped baseline records each surface's count from its default branch, so new local settings pages fail a consumer's gate and the count only falls as apps adopt the shared settings layout.

## 1.25.1

### Patch Changes

- 19a10d9: Extend PageShell reading slots, Heading and PageHeader opt-in presentation, and Button display size. Publish React-free primitive presentation classes and native-dialog binding for Hono without changing existing control defaults.

## 1.25.0

### Minor Changes

- 3ed6fb1: Add shared interaction timing roles beside the existing motion vocabulary. Consolidate shared design policy in the design bible; consumer adoption remains separate.
- 3d3ba7a: Publish opt-in expressive typography and shared introductory presentation. Export canonical knot data and safe static SVG without React, and reuse that geometry in the React mark.

## 1.24.2

### Patch Changes

- 628a522: Canonical dark recessed page `--md3-surface-dim` (and `--md3-surface-container-lowest`, equal by design) #060610/#050509 → #040408. The inset workspace panel (#0a0a14) now sits 4.1 L above its gutter instead of 2.2, so pages on sandbox-ui `WorkspaceSurface` pass surface-ladder in dark.

## 1.24.1

### Patch Changes

- ea4b052: Hospitality dark field border #868f87 → #939c94: it measured 2.99:1 on the raised plane (a Select in a card in a card on Connections). Now 4.6:1 on the card and 3.5:1 on raised.

## 1.24.0

### Minor Changes

- 33cfa62: Canonical surface ladder: every theme without its own ladder now derives its field wells and field border from its own page, card, hairline and ink. Dark wells recess 4.6 L under the page (they sat 3.1 above it), light wells take the opposite plane (5 L either way; the old well sat 2.6 under the white card), and the field border clears 4:1 on the card in both modes (it was the 1.5:1 hairline). Hospitality keeps its tuned ladder.

## 1.23.1

### Patch Changes

- 9e9dec0: tangle-drift no longer counts issue references in comments ("React error #310", "(#346)") as hex colours. hex reads whole files with comments blanked (/* */, //, <!-- -->), like header_height_literal and transcript_type_override. A Hospitality recovery release failed on such a comment.

## 1.23.0

### Minor Changes

- 03c7da0: Surface ladder and one interaction language.
  
  Brand: Hospitality gets a stepped ladder (light page 91.6, white cards with a two-layer shadow, raised 95.6; dark page 16.9, card 31.1, raised 37.9 with a top highlight, popover 42.0), field wells that are always the opposite step from their parent, a 3:1 `--field-border`, darker muted text, and status fills retuned for its planes (success, warning, danger, neutral). Dark accent text (#b2dbc2) and the dark destructive red (0 80% 88%) are lifted so they keep 4.5:1 on the lighter raised and popover planes. New tokens `--hsl-raised`, `--hsl-raised-2`, `--well-page`, `--well-card`, `--well-raised`, `--well-raised-2`, `--well`, `--field-border`, `--shadow-raised`, `--shadow-well` and `--edge-highlight` default to the plain spine, so other themes look as before. Shared `--ix-hover`, `--ix-hover-border`, `--ix-press`, `--ix-after`, `--ix-sel-ring`, `--ix-sel-bg` and `--ix-hover-bg` derive from `--hsl-ring`. A `[data-slot="card"]` rule re-declares `--card` and `--well` per card level.
  
  UI: new `ixControl`, `ixControlAfter`, `ixControlSoft`, `ixField`, `ixSelected`, `ixTabUnderline` and `ixRow` (exported from `@tangle-network/ui/utils`) give hover, press, after-click and selected states in the focus ring hue; the keyboard focus glow is unchanged. Button, Input, Textarea, `focusFieldWithin`, SelectTrigger/Item/Content, DropdownMenu content and items, Card, SegmentedControl and TabsTrigger apply them. Card renders `data-slot="card"` with `--edge-highlight` + `--shadow-card`, gains `interactive`, and CardDescription clamps at two lines. Select and DropdownMenu content paint the popover level. See docs/surfaces-and-states.md.

### Patch Changes

- c75b5c8: tangle-drift counts transcript text restyled through a message role attribute ([data-role="assistant"], [data-assistant-prose]), not only through classes, and skips headings, code and tables inside a message. The baseline is lowered from every default branch: header_height_literal and transcript_type_override are 0 for every agent app.

## 1.22.1

### Patch Changes

- 07e7a78: tangle-drift ignores CSS comments when counting header_height_literal and transcript_type_override, and no longer counts a step-progress bar (`.steps-bar`) as a header row. UI's RunGroup sets its Markdown with the shared TRANSCRIPT_TEXT instead of a fixed 15px / leading-7, so a run reads at the transcript scale.

## 1.22.0

### Minor Changes

- c94bde7: Fix shared defects from the Hospitality design audit.
  
  Brand: dark `--destructive` is now a light red carrying dark ink (`0 90% 77%` on `0 60% 10%`), so `text-destructive` clears AA (at least 4.5:1) on the canvas, card, popover and muted planes of every dark theme; it measured 2.5:1 on Hospitality's dark card. Destructive fills keep their foreground at 8:1. The `--font-sans` and `--font-display` stacks name `"Inter Variable"` ahead of `"Inter"`, and the README now recommends `@fontsource-variable/inter` so apps render every weight the scale uses. Brand still loads no fonts itself.
  
  UI: the `tabs` SegmentedControl scrolls the selected tab into view inside the strip (never the page) and fades the edge that has more tabs past it; tab items take a 44px hit height on coarse pointers; labels keep one weight in both variants, so changing the selection no longer shifts the row. SelectTrigger values end in an ellipsis with a gap before the chevron instead of clipping mid-glyph. Plain-text code fences (`text`, `txt`, `plain`, `plaintext`) show no language label.

## 1.21.1

### Patch Changes

- ec74a23: One transcript size across products: `--transcript-font-size` is 16px, the size Agent App's `ChatMessages` and Hospitality's transcript already used, instead of the 15px message body that UI's `AgentTimeline` used, so every agent app reads its transcript at one size. Markdown inside a `tangle-transcript-text` container inherits its size and leading rather than `.tangle-prose`'s own 1.7.

## 1.21.0

### Minor Changes

- 02b2d30: One shell header height and one transcript type scale. Brand adds `--shell-header-height` (56px, utility `h-shell-header`) and `--shell-inset-gutter` so every shell header row shares one bottom divider, and `--transcript-font-size` / `--transcript-line-height` with the `tangle-transcript-text` rule. UI's `AgentTimeline`, `UserMessage` and `ChatMessage` set the person's and the agent's message text with the same `TRANSCRIPT_TEXT` treatment (exported), so they differ only by alignment and surface; an agent message no longer renders at a different leading from the person's. `tangle-drift` gates two new metrics: `header_height_literal` (a header row given its own height) and `transcript_type_override` (product CSS restyling transcript text).

## 1.20.0

### Minor Changes

- 4a2346b: `tangle-drift` gates `shell_override`: product code re-drawing the conversation shell that `AgentWorkspaceCompanion` owns (the `md3-surface-dim` backdrop, `PanelLeft`/`PanelRight` toggle icons, the `collapsedControlsPlacement` and `centerHeaderVisibility` seams, or `surface="flat"`). The shipped baseline records it from each default branch.

## 1.19.6

### Patch Changes

- 05857b3: The `.tangle-prose` table rules (`display: block`, a sideways scroll on the table itself, and cell borders) now skip the Markdown table card, which marks its table `data-markdown-table` and scrolls inside its card. The prose link color and underline skip link chips (`data-link-chip`).

## 1.19.5

### Patch Changes

- 97d9850: Lower the drift baseline: builder 10 to 2 native controls (the visually hidden radios behind its two card pickers) and 51 to 50 font-size literals, hospitality 15 to 0 native controls, recorded from each default branch.

## 1.19.4

### Patch Changes

- 843486e: Lower the drift baseline after the native-control migrations: tax 30 to 0, legal 36 to 0, insurance 33 to 0 (with hex 162 to 148 and font-size literals 38 to 37) and creative 56 to 0 native controls, recorded from each default branch.

## 1.19.3

### Patch Changes

- cf01189: Lower the drift baseline after the native-control migrations: builder 66 to 10 native controls (agent-builder main 371e1d52) and hospitality 83 to 15 (hospitality-agent main c3cce8e5).
- c816066: Lower the gtm drift baseline to zero native controls (60 to 0) and zero size literals (1 to 0), recorded from gtm-agent master e7c15da9 after GTM moved every native control onto the shared primitives.

## 1.19.2

### Patch Changes

- 1cc87f0: `tangle-drift`'s `native_control` no longer counts `<input type="hidden">` form data, and the baseline is refreshed from each default branch.

## 1.19.1

### Patch Changes

- d0e12e8: Lower the drift baseline to the default branches after the control-scale migrations: gtm (font size literals 55 → 3, page headings 27 → 18), tax (25 → 0, 12 → 6), legal (19 → 11, 13 → 6), insurance (65 → 38, 15 → 3), creative (84 → 20, 7 → 4), hospitality (font size literals 116 → 82) and builder (55 → 51, 16 → 12), with control overrides and literal heights down across them.

## 1.19.0

### Minor Changes

- c070b32: `tangle-drift` gates `page_heading`: hand-written `<h1>` elements in product code, so page titles move to `PageHeader`. The shipped baseline records it from each default branch and lowers rows that improved since the last refresh. `docs/control-scale.md` names `PageHeader` as the page-title primitive.

## 1.18.0

### Minor Changes

- 5f50a1b: Add one control and type scale. New tokens `--control-height-sm` (32px) and `--control-height-lg` (44px) sit around `--control-height` (36px, md), with `--control-text-sm|md|lg` (12/14/16px), `--font-size-label` (14px) and `--font-size-help` (12px). The Tailwind theme registers `h-control-sm|md|lg` (spacing) and `text-control-sm|md|lg`, `text-label` and `text-help`; the named-theme bridge carries them for precompiled consumers. See docs/control-scale.md.
  
  `tangle-drift` gates four new counts per surface: `font_size_literal` (`text-[13px]`, inline `fontSize`, CSS `font-size: 13px`), `size_literal` (`h-[34px]`, `min-h-[…]`, `size-[…]`), `native_control` (`<button>`, `<input>`, `<select>`, `<textarea>`) and `control_override` (a shared control resized or retyped through `className`). The shipped baseline records them from each default branch, adds the `insurance` surface, and lowers sandbox and intelligence to their current counts. A metric missing from a baseline row is reported as not yet gated instead of failing, so a consumer's own baseline file keeps passing until it is refreshed.

## 1.17.1

### Patch Changes

- 0325448: Lower the drift baseline for converged surfaces (website, creative, blueprint, browser, intelligence, sandbox, audits, GTM, builder), and scope the website surface to `src`.

## 1.17.0

### Minor Changes

- ffd18ec: `palettes` exports Brand's resolved colors (light, dark, websiteLight, websiteDark) for renderers that cannot read CSS variables, such as PDF, canvas, WebGL, email and the theme-color meta. `scripts/gen-palette.mjs` generates them from tokens.css and named-themes.css, and the build fails when they are stale.

## 1.16.0

### Minor Changes

- e012234: The canonical surface ladder is GTM's. Dark is indigo-lifted (`#0a0a14` canvas, `#191826` card, `#221f33` nested, `#2c2942` overlay, `#2a293d` hairline); light is a cool `#eceef3` canvas with white paper, `#f1f2f7` wells and a `#c7c6d6` hairline; light syntax uses GTM's palette. Every product on the default theme now renders GTM's surfaces without restating them, and `tangle-dark` repeats the new spine. Ink stays achromatic and surfaces stay below 0.1 chroma, so the accent still signals interaction. Charts regenerates its CSS from the new tokens.

## 1.15.7

### Patch Changes

- cfc08fb: Accent text now reads at 4.5:1 on a selected item's primary tint (10–20%) over the canvas, card and muted surfaces in every theme scope. Darkened light `--accent-text`: canonical, legacy-light, agents-light and website light #5047eb → #3c32e9; aubergine-light #6d28d9 → #6423c8; arena-light #047857 → #03674b; tangle-light #4f46e5 → #453be3; system light iris-11 (#5753c6) → #4e4ac3. Lightened hospitality dark #76b791 → #99caad, with its `--md3-primary` kept equal to the accent text. A new `accent-on-tint.test.ts` asserts the pair for every scope, sharing the scope list with the Switch contrast suite through `theme-scopes.ts`. Agent App projects these values from Brand, so apps pick them up with the next Agent App release built on this version.

## 1.15.6

### Patch Changes

- fc13212: Lower the Blueprint drift baseline to its develop head 92ab705d1: raw palette 204 -> 0, hex 118 -> 0, arbitrary color 49 -> 45, local primitives 2 -> 0.

## 1.15.5

### Patch Changes

- 8c1dbf1: `.tangle-prose` lists show their markers again (Tailwind's preflight removed them), in the muted text colour, and long URLs, emails and identifiers wrap inside the column instead of running past its edge. Matches the same fix in sandbox-ui's prose rules.

## 1.15.4

### Patch Changes

- dbc7691: Lower Legal's drift baseline to legal-agent main b0a7c49: hex 1 -> 0, every count 0.

## 1.15.3

### Patch Changes

- 2dafcac: Lower Physim's drift baseline to physim main 84ad0ac: redeclared tokens 2 -> 1, every other count 0.

## 1.15.2

### Patch Changes

- d787eb7: Lower the Blueprint drift baseline to its develop head 517650bca: raw palette 2585 -> 204 and hex 129 -> 118.

## 1.15.1

### Patch Changes

- 61331a4: Lower the SUPER drift baseline to CSS variable definitions 9 (super-agent main 315daed); hex, palette, arbitrary colors and local primitives stay 0.

## 1.15.0

### Minor Changes

- bb8e620: `tokens.css` now defines the role radii (`--radius-tag`, `--radius-chip`, `--radius-field`, `--radius-panel`, `--radius-cover`, `--radius-sheet`), so apps that load tokens.css without system.css can use them instead of declaring their own. Values match system.css.

### Patch Changes

- 8feb230: Lower the Physim row in the drift baseline to physim main 663cfed: hex 328 -> 0, redeclared tokens 108 -> 2.
- 922bf6f: Lower the GTM and Creative rows in the shipped drift baseline to their default branches after design-system slice 1: GTM gtm-agent 905258f, raw palette 67 → 0; Creative creative-agent 4e1768d, raw palette 223 → 0, hex 307 → 272, arbitrary colours 35 → 0. Their local gates now fail on any new raw palette class.

## 1.14.3

### Patch Changes

- 6b96ac4: Lower the Agent Builder row in the tangle-drift baseline to agent-builder main 305f99a: raw palette 99 -> 0, hex 46 -> 2, arbitrary colors 1 -> 0, redeclared tokens 71 -> 0.
- 4e62c6b: Lower the Hospitality drift baseline to hex 0 (hospitality-agent 1626db3): the guest preview's last raw colors now read the business preset and Brand's danger token.

## 1.14.2

### Patch Changes

- 475ea41: Lower the Hospitality drift baseline to the merged migration (hospitality-agent b297d94): hex 168 to 8, css_var_defs 205 to 0.

## 1.14.1

### Patch Changes

- 6cddfa1: Lower the Legal drift baseline to legal-agent main f0b961c: raw palette 1 -> 0, hex 136 -> 1, arbitrary colors 2 -> 0, CSS variable definitions 267 -> 0.

## 1.14.0

### Minor Changes

- 085e657: Add `--scrim`, `--scrim-strong` and `--on-media` tokens, with `bg-scrim`, `bg-scrim-strong` and `text-on-media` Tailwind colors, for modal backdrops and text on photos.

## 1.13.1

### Patch Changes

- 1170561: Lower the SUPER drift baseline to super-agent main 1a055e7: hex 501 -> 0, CSS variable definitions 104 -> 14.

## 1.13.0

### Minor Changes

- f13e197: Add the Website named theme. `class="dark" data-theme="website"` gives the public site's indigo-night surface ladder; `data-theme="website"` without `.dark` is its indigo-paper light scope, usable as a nested light island. Both modes are seeded from the canonical baselines in `tokens.css` and declare the same properties. Only planes and ink change: accent, status, category and syntax tones stay canonical. The website uses it in place of its local navy and paper token copies.

### Patch Changes

- e7525d0: Lower the Tax drift baseline to its measured main (tangle-network/tax-agent ff4b703): raw palette 133 to 0, hex 8 to 0, arbitrary colors 7 to 0, redeclared tokens 8 to 0. Tax runs `tangle-drift check --surface tax` in its sign-off, so any new palette class, hex value or token copy now fails its gate.

## 1.12.0

### Minor Changes

- e05254d: Add the `agents` / `agents-light` named theme for Agent Builder: white light pages whose cards separate by shadow, and a mauve neutral ladder in both modes. `scripts/gen-ladders.mjs` generates it from the same map as `system.css`, restricted to canonical spine tokens and with literal values, so it needs no `ladders.css`. It retints surfaces, text, borders and the three shadow roles only; accent, status and category tokens stay canonical. Both names join the canonical baseline selector lists, so nested scopes re-resolve their aliases.
  
  Add `data-tone="<category>"` scopes for the eight categorical tones: an element with `data-tone="orange"` reads that family as `--tone-bg`, `--tone-bg-hover`, `--tone-bg-selected`, `--tone-border`, `--tone-border-selected`, `--tone-text` and `--tone-icon`, in both modes.
- a2e24c7: Add the Hospitality named theme: `data-theme="hospitality"` is a complete light scope, and with `.dark` on the same element it is a complete dark scope. Both are seeded from the canonical baselines in `tokens.css`, as `vault` is. It retints the surface ladder to sage, moves the accent family (primary, ring, accent text and wells, buttons, sidebar, brand accents) to forest green, and keeps every status and category tone canonical. The Hospitality app uses it in place of its local 166-property theme file.
- a53b246: Add the `super` and `super-light` named themes for SUPER: warm green-grey surfaces with a forest action colour. Button, selection and accent-surface tokens follow the forest fill. Status and category tones are inherited. `ThemeToggle` keeps the pair when it switches modes.

### Patch Changes

- 6558f63: The `aubergine`, `aubergine-light`, `arena` and `arena-light` named themes retint the base surface: `--md3-surface`, `--md3-surface-dim`, `--md3-surface-bright`, `--md3-surface-variant`, `--md3-on-surface` and `--md3-on-surface-variant` follow each theme's own ladder and text, as they do in the canonical spine. Before, a `bg-surface` element such as a mobile top bar kept the neutral grey surface on a purple or green page.
- daf8f07: The named themes' secondary text tiers clear WCAG AA on every surface they sit on. `--text-dim` in `aubergine`, `aubergine-light`, `arena`, `arena-light` and `tangle-light`, and `--text-muted` in `aubergine` and the light named themes, measured as low as 2.3:1 on their own canvas, card, panel, elevated or highest container. Each now clears 4.5:1 on all five at the same hue and saturation, with muted still stronger than dim. `tangle-dark` mirrors the canonical dark spine, already passes, and is unchanged.

## 1.11.0

### Minor Changes

- ff1cb8b: Add eight categorical tones as `--tone-{violet,orange,teal,blue,pink,brown,cyan,lime}-{bg,bg-hover,bg-selected,border,border-selected,text,icon}` in tokens.css, both themes, generated by `scripts/gen-ladders.mjs` from the Radix ramps and solved against the canonical card: text clears 4.5:1 and icon 3:1 on every fill, dark fills lift 1.3:1 off the card, and icons stay at least 5.5 apart in OKLab. Status tones are unchanged.
  
  `--surface-violet-*`, `--surface-orange-*` and `--surface-teal-*` keep their names; their fill and border are now the family's, a visible change on those chips: violet reads from the purple ramp (Radix violet is 3.1 from the iris brand accent), teal from the teal ramp, and dark fills are raised tints instead of near-black. Their `-text` stays a saturated hue (step 11, darkened only as far as 4.5:1 on the fill needs), because sandbox-ui colours glyphs with it on the card: dark orange `#fb923c` → `#ffa057`, teal `#2dd4bf` → `#0bd8b6`, violet `#c9c4ff` → `#d19dff`; light orange `#c2410c` → `#bc4904`, teal `#0f766e` → `#017d6d`, violet `#3E349E` → `#8145b5`. `system.css` no longer redefines them. `gen-ladders --check` now runs in `build` and `check:compat`.
- de70237: Add the `tangle-drift` bin: a ratchet on design-system drift (raw Tailwind palette classes, hex literals, arbitrary color values, CSS custom-property definitions, local primitive definitions) for the fifteen product surfaces. A consumer runs `tangle-drift check --surface <name> --repo-dir .` in its local gate; it exits 1 when any count rises above the baseline shipped in this package. See `docs/drift-ratchet.md`.

## 1.10.3

### Patch Changes

- 4f70eb8: The dark danger fill is a rose-red tint (`#5a3b40`, was `#533f3e`) at the warning fill's weight, with a quieter border (`#7d4d53`): the brown fill read as muddy beside the amber one. It lifts 1.34:1 off the card, and its text measures 5.53:1 on it.

## 1.10.2

### Patch Changes

- 74fbea5: The dark warning and danger fills are low-chroma raised tints (`#4b4232`, `#533f3e`, was `#6a402c` and `#733b36`) that still lift 1.3:1 off the card, so a callout no longer outweighs the content beside it. Their text measures 5.92:1 and 5.49:1 on the fill. The dark violet fill is `#403d66` with `#c9c4ff` text (6.17:1), so a "Merged" pill reads as a raised chip rather than a dark hole on the card. The teal and orange fills are unchanged.

## 1.10.1

### Patch Changes

- 0132f5c: The dark syntax theme's comment colour is `#9ea2cc` (was `#8b8fbc`). On the card surface (`#303030`) the old colour measured 4.24:1, under WCAG AA for 13px code; the new one measures 5.34:1 on the card and 4.53:1 on the highest container.

## 1.10.0

### Minor Changes

- 48b9dcf: Keep Brand dark-default while exporting a checked, generated light-default compatibility stylesheet. Re-resolve shared aliases and syntax colors at nested mode boundaries, retain named identities, and make ThemeToggle SSR-, storage- and system-change-safe. CodeBlock now uses scoped semantic CSS variables with immediate browser recoloring.

## 1.9.1

### Patch Changes

- 0687011: Make prose inline code use the consumer semantic muted surface in light and dark themes.

## 1.9.0

### Minor Changes

- 720de9a: Normalize the shared neutral palette and regenerate standalone chart tokens so charts follow the palette. Make user message cards wrap in narrow layouts.

### Patch Changes

- d163fb8: Align the named tangle-dark island with the neutral canonical dark spine while keeping Tangle accents and dark status colors intact.

## 1.8.2

### Patch Changes

- 1f0b651: Keep the native field fallback outline off borderless editors inside composite fields. The shared focusFieldWithin helper retains the rounded outer border and halo; standalone fields keep their own focus treatment.

## 1.8.1

### Patch Changes

- dc84d1c: Update every dependency to its latest release and build with tsdown on TypeScript 7.
  `@tangle-network/ui` now accepts `@nanostores/react` 2 as a peer, moves to lucide-react 1 and marked 18, and drops the unused `react-pdf` and `@radix-ui/react-toast` dependencies.
  Export paths are unchanged; internal chunk file names differ.

## 1.8.0

### Minor Changes

- bddb32c: Add `--chart-*` tokens for benchmark charts, dark and light: ink, muted ink, one accent, one muted mark, grid, table rule, row shade and an ordinal App Grade tier ramp (C, B, A, S). Aliases re-resolve on every theme scope; named light themes get the light accent and ramp.

## 1.7.0

### Minor Changes

- 1eff8ab: Add opt-in colour ladders and a semantic token layer.
  
  `@tangle-network/brand/styles/ladders.css` defines 12 ramps of 12 steps, light and dark, from Radix Colors 3.0.0, with role aliases (`--gray-*`, `--accent-*`, `--success-*`, `--warning-*`, `--danger-*`, `--info-*`) and a per-domain ramp under `[data-domain]`.
  
  `@tangle-network/brand/styles/system.css` maps every `tokens.css` family onto a ladder step and adds semantic tokens, role radii, type roles, motion and three shadow levels. Light pages become white and dark becomes a neutral mauve ladder. It is opt in: nothing changes for an app that does not import it.
  
  `scripts/gen-ladders.mjs` generates both files; `pnpm --filter @tangle-network/brand gen:ladders` rewrites them.

## 1.6.0

### Minor Changes

- 4649d22: Replace the hard 2px indigo focus ring with one soft focus treatment for every control.
  
  brand adds `--focus-border`, `--focus-halo`, `--focus-border-danger`, `--focus-halo-danger` and `--border-strong`. Each derives from the ring, danger-ink, border and foreground tokens, so every theme, named theme and light island resolves its own values. The focus border clears 3:1 against the field in every theme, which `focus.test.ts` enforces.
  
  brand's `globals.css` also gives any control that styles no focus of its own (a hand-rolled button, link, radio card or tab) the same keyboard focus line and halo in the base layer, in place of the browser's blue outline. Component utilities still override it.
  
  ui exports `focusField`, `focusFieldWithin`, `focusFieldInvalid`, `focusRing` and `focusRingInset` from `utils`, and the primitives use them:
  
  - `Input`, `Textarea`, `SelectTrigger` and `TerminalInput` rest on the neutral `border-border` hairline instead of the muted-text `border-input`, darken slightly on hover, and on focus shift the border to `--focus-border` with a 3px `--focus-halo` ring. The `default` and `sandbox` variants now render the same field.
  - `Button`, `Tabs`, `Switch`, `Badge`, `SegmentedControl`, the dialog and toast close buttons, the auth menu trigger, and the chat and file controls show a 1px focus line with the same halo on `:focus-visible` only. A mouse click no longer draws a ring.
  - Interactive `Card`, tool-preview and code-block hovers darken the border instead of tinting it indigo.
  
  A consumer that removed the old ring with `focus-visible:ring-0` on a field should pass `focus:ring-0` instead, because the field ring now keys off `:focus`.

### Patch Changes

- 2909c24: `globals.css` gives a native text field that styles no focus of its own a fallback: a 1px `--focus-border` line over its border, in place of the browser's blue outline. It covers `input` (except button-like, checkbox, radio, range, colour, file and hidden types), `select` and `textarea`, on `:focus-visible`, in the base layer. Any outline utility on the field, such as `outline-none` or ui's `focusField`, still wins. The fallback has no halo, so a field that hands its focus to a container and clears its outline shows nothing extra.

## 1.5.0

### Minor Changes

- 532a6d8: Add `--shadow-overlay`, the elevation step above `--shadow-dropdown` for a surface that covers the page rather than sitting beside it — a drawer, a modal, a floating dock.

  It is derived from `--hsl-foreground` rather than a fixed `rgba`, so it inverts with the theme: dark ink in light, a soft halo in dark. That is what makes it work on a dark canvas, where a black shadow renders as nothing. One declaration serves both themes, and the token is declared in the `@theme` block as well so Tailwind emits a `shadow-overlay` utility.

## 1.4.0

### Minor Changes

- e67a809: Raise the dark surface ladder to AA and add the page-level primitives.

  In the dark spine, `--md3-surface-container-high` and `--md3-surface-container-highest` sat close enough to the ink ramp that `--text-dim` fell under 4.5:1 on them. The ladder is re-spaced and the ink ramp moves with it, so every ink tier clears AA on all five planes.

  Dark status chips keep their hue, drop 14% chroma, and lift the fill to 1.50:1 from the card. A new `--run-mix-*` ramp carries proportional bars, spaced in relative luminance so adjacent segments clear the 3:1 floor for non-text contrast.

  One light token moves: `--surface-warning-text` goes `#b45309` to `#ab4f09`. It is a contrast fix, not a hue change. The old value measured 4.16:1 on the light page canvas, under the 4.5:1 body floor, whenever the colour was used as text away from its own pill background; the new value measures 4.51:1 there and 5.25:1 on the pill. Every other light value is unchanged.

  `@tangle-network/ui` gains four primitives: `PageHeader`, `StatusPill`, `MetricStrip`, and `Toolbar`/`FilterField`. All additive; no existing export changes.

## 1.3.0

### Minor Changes

- f3c5262: Add the missing `tangle-dark` named theme. The named set shipped `tangle-light` with no dark sibling, so `data-theme="tangle-dark"` matched no rule and silently fell through to whatever the element inherited — the light spine's values, inside a light-named wrapper. `tangle-dark` now selects the canonical dark spine by name: same indigo family as `tangle-light`, held to the dark contrast discipline, and self-sufficient inside a light-named wrapper (foregrounds and destructive included, so nothing leaks the light values).

## 1.2.0

### Minor Changes

- 2088fb9: Retune the token spine to a neutral-grey surface ladder with indigo as trim rather than as field, in both themes. Surfaces separate by their own fill so a card, a nested panel and an overlay each read as a distinct plane, and the canvas sits off pure black so long reading sessions land away from the glare end of the range.

  Faint text in `Input`, `Textarea`, `StatCard` and `TerminalLine` now takes a dedicated `--text-dim` token instead of a faded stronger one. A translucent foreground renders as its colour composited over the plane behind it, so those hints, subtitles and timestamps measured differently on a card than on the canvas and fell under the 4.5:1 floor on both.

  **Worth a look after upgrading:** in dark mode `--sidebar-background` is now one step BELOW the canvas rather than above it, so the nav reads as chrome the content sits in front of instead of as another raised card. Apps that composited their own surfaces on top of the sidebar assuming it was the lighter plane should give that area a visual pass. Light mode is unchanged — the sidebar is still paper on a grey canvas.

## 1.1.0

### Minor Changes

- 15402db: Ship the indigo surface ladder as the canonical Tangle palette.

  The `:root` spine was a flat, desaturated neutral. Every product app overrode it with its own hand-written palette, so brand's own colors were rendered almost nowhere — and the apps that did inherit them read as grey and washed out, because a flat ladder forces surface separation onto borders instead of fills.

  Both themes now ship the ladder the products actually converged on: an indigo-cast dark scale stepped in even ~4-5% lightness increments, and a light scale of white paper on a tinted canvas rather than white-on-white. Surfaces, depth scale, sidebar and `--bg-root` all move together so the ladder stays coherent.

  Visual change for every consumer. Apps that were overriding the spine should delete those overrides; apps that were inheriting it get the branded look with no code change.

  Also adds a dark-only `intelligence` named theme — a violet surface ramp — and exports the named-theme stylesheet as `./styles/named-themes.css`, so named themes can be imported at all (they shipped, but no export reached them). The name is deliberately not `themes.css`: one letter from the existing `./styles/theme.css` (the Tailwind `@theme` map) is a typo that resolves successfully to the wrong stylesheet. No published version ever exported `./styles/themes.css` — 1.0.0's export map is `./styles/{index,tokens,globals,theme}.css` — so this adds an export rather than renaming a public one, and nothing downstream can break. A named theme re-skins surfaces only; the Tangle accent stays put.

## 1.0.0

### Major Changes

- 0ef3a1a: Graduate `@tangle-network/brand` to stable 1.0.0. The design-token + prose layer is mature and consumed across every app; declaring 1.0 lets its future minors stay within `@tangle-network/ui`'s `^1.x` peer range. Combined with the new `onlyUpdatePeerDependentsWhenOutOfRange` changeset option, this ends the churn where every brand minor force-majored `ui` (5→6→7… all the way to 10). After this one-time coordinated bump, brand token/prose changes no longer re-version `ui` at all — `ui` versions only when its own component code changes.

## 0.9.0

### Minor Changes

- 68e5053: Transcript spacing, markdown styling, and the remaining WCAG AA fixes.

  - **Markdown was unstyled**: `@tailwindcss/typography` isn't loaded and `tangle-prose` was undefined, so structured markdown had no styling — table cells collided (no dividers/padding) and text ran flush into code blocks. Defined `tangle-prose` (self-contained, theme-tokened): tables get border-collapse hairline dividers + cell padding, and blocks (headings, paragraphs, lists, `pre`, code) get proper vertical rhythm. Links use `--accent-text` (readable in every theme).
  - **Timeline spacing**: user messages sat flush against the status/tool/agent row below them. They're off-spine, so they now carry their own vertical rhythm (`mt-6 mb-4`).
  - **WCAG AA (measured live across 7 themes)**: `--btn-primary-*` (dark + all named themes were 4.47/2.98 → now ≥5.9 via `#5B4ED4`/`#4F46E5`); `--hsl-destructive` button/badge (3.67 → ≥4.5); named light themes now carry light-tuned `--hsl-destructive`/`--hsl-secondary-foreground`/`--surface-neutral-text` (were inheriting dark values, secondary badge ~1.05); input borders (`--input` → `--hsl-muted-foreground`) now clear 1.4.11 3:1 as visible field boundaries.

## 0.8.3

### Patch Changes

- 9b91ac6: Fix code syntax highlighting contrast (WCAG AA). `--syntax-*` was defined only in the dark `:root`, so in all four light themes (light, aubergine-light, arena-light, tangle-light) code rendered near-white on the light `bg-card` — foreground ~1.2:1, effectively invisible. Added a light-tuned `--syntax-*` palette (dark-on-light, all ≥4.5:1 on white) for every light scope. Also bumped the dark `--syntax-comment` (`#6B7094`→`#8b8fbc`) which failed AA (~3.4:1) across the dark-family themes. All syntax colors now pass AA on their code surface in every theme.

## 0.8.2

### Patch Changes

- 26cc012: WCAG 1.4.3 AA contrast fixes across all 7 themes (measured with a cascade-resolved contrast audit).

  - **Primary buttons**: `text-primary-foreground` on `bg-primary` was below 4.5:1 in `dark` (4.41) and `arena-light` (4.20). Darkened those two primaries (dark L 67%→62%, arena-light L 30%→27%) — all 7 themes now ≥5.0:1, hue unchanged.
  - **Status colors in the named light themes**: `aubergine-light` / `arena-light` / `tangle-light` inherited the dark `:root` bright status palette (`#f87171`/`#34D399`/…), so danger/success text + glyphs dropped to ~2.5:1 on their light surfaces. Added a shared light-tuned status palette (dark-on-light text, mirroring the base light theme) — status text now passes AA and glyphs pass 1.4.11.
  - **Running tool state**: the "running" label + spinner used `text-primary`, which fell to 2.98:1 on the dark row surface. Switched to `--accent-text` (the readable accent tier) — passes in every theme.
  - **Thinking timer**: the elapsed-seconds counter used the faint `--text-dim` tier (~3:1). Moved it to `--text-muted` (passes AA everywhere).

  Text now meets AA in all 7 themes; most pairs are AAA.

## 0.8.1

### Patch Changes

- d18fce7: Fix `[data-theme]` scopes not re-skinning components, and lift the aubergine palette off near-black so it reads as purple.

  The named themes changed `--hsl-*` spine vars, but Tailwind utilities (`bg-card`, `bg-primary`, `border-border`, `bg-surface-container*`) read the `--color-*` layer, which is declared only at `:root` — so its computed neutral value was inherited by themed subtrees regardless of the spine override (a double-indirection custom-property inheritance trap). Each `[data-theme]` scope now redeclares the `--color-*` layer directly, forcing it to recompute from that element's own `--hsl-*`. Aubergine's base lightness is raised (~7%→12–20% L, higher saturation) so surfaces read aubergine-purple instead of black.

## 0.8.0

### Minor Changes

- 46592b3: Calmer chat/run design + named multi-theme system.

  - `ChatMessage`/`RunGroup`: role labels move above the bubble (plain text-xs), avatar circles removed (`avatar`/`hideAvatar` are deprecated no-ops), `InlineToolItem` rows are taller with quiet inline failed/running text instead of uppercase pills. `ToolCallStep`/`ToolCallFeed` stories leave Storybook (source adapters remain).
  - `@tangle-network/brand` adds `themes.css`: `[data-theme]` scopes (`aubergine`, `aubergine-light`, `arena`, `arena-light`, `tangle-light`) that re-skin every component through the `@theme` semantic mappings, plus a `Foundations/Theme Showcase` story.

## 0.7.0

### Minor Changes

- e199bc7: Fix the dark theme being unresponsive to token changes + harsh on dark surfaces — root cause was the `@theme` layer.

  - **Single source of truth for semantic tokens.** `theme.css` now maps every shadcn/MD3 utility token (`--color-background/card/border/muted/popover/secondary/accent/destructive/ring/input` + `--color-surface-container*`) onto the `tokens.css` spine via `var()`, instead of leaving them undefined (forcing every app to re-define them) and hardcoding a now-stale `--color-depth-*` copy. Editing the spine in `tokens.css` now actually flows through to `bg-card` / `border-border` / `bg-muted` everywhere.
  - **Comfortable dark surface ladder.** Lift the canvas off near-black (`#0b0b0d` → `#15151a`) and spread the surface/depth/MD3 ladder so panels separate by _fill_, with the border softened (`13%` → `16%` lightness) so it recedes instead of reading as a bright outline on black.

## 0.6.0

### Minor Changes

- c56ea6c: Add a standard `data-theme`/`.dark`/`.light` switch alongside the existing named themes. The dark block now also matches `[data-theme="dark"]`/`.dark` and the light block also matches `[data-theme="light"]`/`.light`, so consumers can pin or toggle a theme with a standard switch instead of an ad-hoc `data-sandbox-theme` name (an unknown name previously fell back to the dark default). The `:root` default stays dark — zero blast radius to existing consumers.

## 0.5.0

### Minor Changes

- 184c8bb: Add the canonical display type scale and semantic type-role utilities. New
  tokens: `--font-size-2xl/3xl/4xl` plus fluid `--font-size-hero`/`--font-size-display`
  (clamp), display line-heights, and tracking tokens. New `@theme` utilities
  `text-display`/`text-hero`/`text-page`/`text-section`/`text-eyebrow`, each
  carrying size + leading + tracking + weight. Quiet weights (heroes 700, titles 600) per Tangle Quiet. Additive — no existing token changed.

## 0.4.0

### Minor Changes

- 8152d92: Tangle Quiet reskin: flat neutral chrome with a single indigo accent. Reworks `theme.css` and `tokens.css` so surfaces read as quiet neutrals and color is reserved for the indigo accent only.

## 0.3.0

### Minor Changes

- 2330781: Repo converted to pnpm monorepo; package contents and exports unchanged.

## 0.2.0 — 2026-05-04

- **Breaking:** stops shipping fonts (`src/styles/fonts.css` removed, `./styles/fonts.css` export removed). Consumer apps must now load fonts themselves via `@fontsource/*` (recommended) or HTML `<link>`. Reasoning:
  - `@import url(...)` inside library CSS breaks downstream when CSS chain-imports get reordered (mirrors `tangle-network/sandbox-ui#28`).
  - Library-shipped Google Fonts requests are privacy-hostile.
  - Consumers cannot fall back when the network fails.
    See README "Fonts" section for migration.
- Selection color updated to teal `rgba(56, 178, 172, 0.22)` for cross-package consistency with sandbox-ui.
- Added GitHub Actions release workflow (`.github/workflows/release.yml`) — auto-publishes to npm and GitHub Packages on `package.json` version bump merged to `main`.

## 0.1.0 — 2026-04-24

Initial release. Extracted from `@tangle-network/sandbox-ui` as the single source of truth for Tangle brand across every app.

- Design tokens: MD3 + shadcn HSL bridge, dark (`:root`) + light (`[data-sandbox-theme="vault"]`)
- Depth stack, status colors, brand accent (indigo), code/syntax palette
- Fonts: Geist / Geist Mono / Outfit / Manrope / Inter via Google Fonts
- Tailwind v4 `@theme` preset: `bg-brand*`, `bg-depth-*`, `text-fg*`, `text-status-*`, font-family + radii
- Logo: `TangleKnot` SVG and `Logo` composed component, sizes `sm | md | lg | xl`, optional suffix
- Base styles + utilities: `.text-gradient-brand`, `.glow-brand`, `.surface-card`, `.bg-mesh`, `.noise`, `.status-dot-*`
