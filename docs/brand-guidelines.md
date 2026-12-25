# Brand guidelines

Read the [Tangle design bible](design-bible.md) first for shared principles, visual direction, copy, graphics, motion, interaction and acceptance. This page retains implementation contracts.

## Package boundary

This is the one table of which package owns which piece. Other documents link here instead of restating it. A piece has one owner; a copy elsewhere is deleted, not kept in sync.

| Piece | Owner | Notes |
| --- | --- | --- |
| Colours, planes, ink, state layers, field wells, status and category tones | `@tangle-network/brand` tokens (`scripts/palette.mjs` → `src/styles/tokens.css`) | Values and their rules: [surfaces and states](surfaces-and-states.md) |
| Code surfaces, syntax colours and the terminal palette | Brand tokens: `--code-*`, `--syntax-*`, `--terminal-*` | Canvas renderers read the resolved values: `palettes` and `terminalPalette` from `@tangle-network/brand` |
| Type, control sizes, radius, shadow and motion | Brand tokens and its typography entry | Sizes: [control scale](control-scale.md). Motion: `--motion-*` |
| Logo, knot, brand assets (atmospheres, the SOC 2 badge) and named themes | Brand (`named-themes.css`, `src/assets`) | A customer preset is a named theme, never a consumer stylesheet |
| Primitives: Button, Input, Select, Checkbox, RadioGroup, Switch, DatePicker, Field, Dialog, AlertDialog, Sheet, Popover, DropdownMenu, Command, Table, DataTable, Pagination, StatusPill, Chip, Avatar, Progress, CopyButton, ItemActions, EmptyState, PageHeader, Heading | `@tangle-network/ui/primitives` | One primary fill: `buttonVariants` `default` |
| Class helpers for pages rendered on the server (Hono) | `@tangle-network/ui/presentation` and `/code-presentation` | [Shared React and Hono presentation](framework-neutral-presentation.md) |
| Code block, command row, terminal frame and the xterm theme (`terminalTheme`) | `@tangle-network/ui` | The live terminal socket stays in Sandbox UI `TerminalView` |
| Chat shell rows, sections, account menu, composer and controls, the thinking control (`ThinkingPicker`), chat transcript and run rendering, files, editor, auth, markdown and tool previews | `@tangle-network/ui` (`/chat`, `/run`, `/files`, `/editor`, `/auth`, `/markdown`, `/tool-previews`) | |
| A computer on screen: `ComputerFrame`, `ControlTab`, `ComputerChip`, `AgentPointer`, `PaneSwitcher` | `@tangle-network/ui/computer` | It knows nothing about a sandbox: the app passes the screen, the words and the pictures |
| Marketing shell, 404 page and story components | `@tangle-network/ui` (`/marketing`, `/story`) | |
| Picker catalogs, harness capabilities, composer commands and chat shell integration | `@tangle-network/agent-app` (`web-react`) | [Picker canon](https://github.com/tangle-network/agent-app/blob/main/docs/ui-picker-canon.md). |
| Settings sections: members, invites, workspace switcher, typed confirmation | `@tangle-network/agent-app` (`settings-react`, `web-react`) | [Product surfaces](https://github.com/tangle-network/agent-app/blob/main/docs/product-surfaces.md) |
| Provider, model, harness and integration logos | `ProductMark` and `IntegrationMark` from `@tangle-network/ui/primitives` | `ProductMark` takes a product name or catalog ID. `IntegrationMark` takes a connector's provider id and also finds logos that are not bundled, from the one list in `product-marks/integrations.ts`. A logo or address is added there, never in a product |
| Sandbox dashboard pieces (resource snapshot, activity feed, sandbox status), the live terminal, the workspace layout and the run viewers (`LiveRun`, `TraceWorkspace`, `AgentRecord`) | `@tangle-network/sandbox-ui` | [Sandbox UI direction](https://github.com/tangle-network/sandbox-ui/blob/main/UI-DIRECTION.md) |
| Composition, page copy, navigation, positioning, screenshots and demos with real data | Each product | Positioning lives in the [gtm product hubs](https://github.com/tangle-network/gtm/tree/master/products) |

A piece missing from its owner is added there, with a story and a consumer, before a product draws it locally.

### Which document owns a rule

| Rule | Owner |
| --- | --- |
| Token values, planes, ink, state layers, field wells | [Surfaces and states](surfaces-and-states.md) |
| Control sizes, type sizes, page title, shell header | [Control scale](control-scale.md) |
| Which package owns which piece | This section |
| Visual identity, art direction, action priority, logos and motion | [Design bible](design-bible.md#visual-grammar) |
| Design terms and the token or component to inspect | [Design lexicon](design-lexicon.md) |
| Parts, measurements and behaviour of recurring compositions | [Component anatomy](component-anatomy.md) |
| Briefs, competing directions, revisions and the review walk | [Design climb](design-climb.md) |
| Words: voice, headlines, product UI words, vocabulary, rejected lines, rivals | [Copy bible](copy-bible.md) |
| Posts | [Post bible](post-bible.md) |
| Evidence a UI change needs | [Design evidence contract](design-evidence-contract.md) |
| Product hierarchy and positioning | [gtm product hubs](https://github.com/tangle-network/gtm/tree/master/products) |

## Theme contract and authoring

Author shared decisions in Brand's `tokens.css`; named product overrides live in `named-themes.css`. `theme.css` registers that contract for Tailwind, including inline variable-dependent utilities and checked font/radius defaults. HSL channel aliases and full-color aliases are distinct public APIs; do not change their value formats or copy their palettes into app globals.

Brand stays dark-default. Explicit `.light` / `.dark` or `data-theme="light"` / `"dark"` boundaries must work on the document and in nested opposite-mode islands. Spring is the default workspace look. Ink, Desk and Lamp use their own shell colours. The former Arena and Super names select Desk and Lamp. Product identities retain their mode names. Intelligence remains dark-only under `.dark[data-theme="intelligence"]`; switching to light keeps its identity and falls back to canonical light. Hospitality is a two-mode product theme on the document root: `[data-theme="hospitality"]` is its light ladder and `.dark[data-theme="hospitality"]` its dark one, so the shared mode control switches it without a second attribute. Existing legacy `vault` / `dawn` light markers remain supported, with an explicit `.dark` on the same element taking precedence. Do not author contradictory mode markers on one boundary.

The one light-default compatibility projection exists for Agent App's established default contract. Brand owns its generator, export and freshness check. Its values derive from canonical CSS, not from a maintained compatibility palette. It leaves the host's `--radius` alone. Importing it is an explicit consumer migration, not permission to layer it over another global theme system; component-specific consumer CSS still needs reconciliation. See [the package contract](../packages/brand/README.md#existing-light-default-consumers).

UI's root theme control must tolerate SSR and unavailable storage, update its resolved system preference, and preserve named product identities. Components consume semantic variables in their own scope; syntax highlighting must not sample document-root colors. A mode preference is not a product identity, and a nested explicit mode is not a request to change the whole document.

The optional `ladders.css` / `system.css` remain opt-in. This contract does not introduce a theme provider, a token DSL, or an automatic rollout of those styles. Shared motion variables do not apply animations by themselves and must respect reduced motion when consumed.

## Color roles

Product UI uses color for three separate jobs. A component picks one role and never borrows another role's color.

| Role | Job | Source | Rule |
| --- | --- | --- | --- |
| Brand | Identity and the primary action | The accent (`--brand-primary`) | See [action priority](design-bible.md#theory). |
| Category | Tell kinds of things apart: file types, entities, capabilities, chart series | Categorical tone families | Always paired with a label or icon. A category color never means success, failure, or progress. |
| Status | Report a state the product observed | Success, warning, danger, info, and neutral tones | Unknown or unrecorded states stay neutral. |

`packages/brand/scripts/gen-ladders.mjs` generates every tone family with matching background, border, text, and icon values in both themes; edit its map, not `system.css`.
The categorical set is violet, orange, teal, blue, pink, brown, cyan, and lime.
To paint an element with whichever category its data names, set `data-tone="<category>"` on it and read `--tone-bg`, `--tone-bg-hover`, `--tone-bg-selected`, `--tone-border`, `--tone-border-selected`, `--tone-text`, and `--tone-icon`.
Badge's `running`, `creating`, `stopped`, `warm`, `cold`, and `deleted` variants are sandbox lifecycle states; slice 1 moves them to `sandbox-ui` adapters over status tones.

Dim the page behind a modal or sheet, or a photo under its caption, with `--scrim` (or `--scrim-strong` for a caption gradient), and set text on a photo or scrim in `--on-media`. Both stay the same in every theme; products do not write `black` or `white` for them.

Products do not paint states or categories with Tailwind palette utilities such as `bg-amber-500` or with hex literals. The consumer drift check counts both, and a consumer's count may only fall.

A customer or co-brand preset is a named theme in `named-themes.css`. It may change the logo, display name, and accent. It may not change what a status or category color means, and it is never a consumer-side stylesheet override.

## Policy index

### Visual direction

See the [design bible](design-bible.md#visual-grammar).

### Theme roles

See the [design bible](design-bible.md#theme-roles).

### Product hierarchy

See the [gtm product hubs](https://github.com/tangle-network/gtm/tree/master/products).

<a name="copy-standard"></a>

### Product language

See the [copy bible](copy-bible.md#product-ui-words).

### Graphic standard

See the [design bible](design-bible.md#graphic-standard).

### Component standard

See the [design bible](design-bible.md#component-standard).

### Review checklist

See the [design bible](design-bible.md#shared-review-requirements).
