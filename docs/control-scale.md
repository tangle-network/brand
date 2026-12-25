# Control and type scale

These are the sizes the code has today. The [design bible](design-bible.md#size-and-space) sets a 15 px floor, which the 12 and 14 px steps below do not meet; `@tangle-network/brand/styles/foundation.css` raises them.

One scale sizes every control and form text in Tangle products.
Owners are in the [package boundary](brand-guidelines.md#package-boundary).
A product picks a size name, never a pixel value.

## Sizes

Use the same `size` for `Button`, `Input`, `SelectTrigger`, horizontal `Slider` and `SegmentedControl` in a row. The slider height includes the space you can press around the track. Marks sit below it.

| Size | Height | Text | Corner | Token |
| --- | ---: | ---: | --- | --- |
| `sm` | 32px | 12px | `rounded-md` | `--control-height-sm`, `--control-text-sm` |
| `md` (default) | 36px | 14px | `rounded-lg` | `--control-height`, `--control-text-md` |
| `lg` | 44px | 16px | `rounded-lg` | `--control-height-lg`, `--control-text-lg` |

- Every control defaults to `md`. Before this scale, a default `Input` was 44px beside a 36px default `Button` and `SelectTrigger`.
- On a coarse primary pointer, these controls have a 44px minimum in both dimensions at every scale size, including `compact`. Density tokens can increase this height but cannot shrink the touch floor. Fine-primary-pointer devices, including hybrids with a secondary touch input, retain the table above, matching the existing SegmentedControl policy.
- Icon-only buttons use `icon-sm`, `icon` and `icon-lg`: squares on the same three heights, with a 44px minimum in both dimensions on coarse pointers.
- `md` reads `--control-height`, the density knob; set it on a subtree to make that region denser or roomier.
- Fields, their labels and their value readouts use 16px on a coarse pointer to prevent zoom on focus in iOS Safari.
- `compact` and `touch` remain for existing callers: `compact` is `md` with tighter padding; `touch` is at least 44px with 16px text.
- A display call to action sits outside the scale. In a product view it is `Button size="display"` (`--display-control-height`, 46px), as [pages rendered on the server](../packages/ui/README.md#pages-rendered-on-the-server) do too. On a marketing page styled by `@tangle-network/ui/styles/marketing.css` it is `.mk-btn`, 48px, the same height as the `.mk-install` command box beside it. `Button` keeps `xl` (52px) for existing callers; new code does not use it. These are three heights today: a row never mixes them, and making them one is a token change.
- A `Textarea` keeps its 120px minimum height; its size sets text, padding and corner.

## Shell header

Every header row in the app shell is `--shell-header-height` (56px) tall: the sidebar rail's top row, the main pane's header, side panels, drawers and the assistant panel. Their bottom dividers therefore share one y, so the main header's underline continues the sidebar's.

- Sandbox UI's `ShellHeader` is the row; products put content in it and never set its height. Tailwind code that is not the primitive uses `h-shell-header`.
- An inset pane (Agent App's conversation companion) sits one `--shell-inset-gutter` plus its 1px border below the shell top, so `ShellHeader inset` is shorter by exactly that amount and its divider still lands on the shared y.
- `tangle-drift` counts a header row given its own height (`header_height_literal`); each surface ratchets to 0.

## Transcript text

The person's and the agent's messages share one family, size and leading. `tangle-transcript-text` uses `--transcript-font-size` (`--font-size-lg`, 1.125rem or 18px at a 16px root) and `--transcript-line-height` (`--line-height-base`, 1.6) from the [tokens](../packages/brand/src/styles/tokens.css). They differ only by alignment and surface. UI's `AgentTimeline`, `UserMessage` and `ChatMessage` apply it through the exported `TRANSCRIPT_TEXT`. A product that wants a roomier transcript sets the two tokens on a subtree, never a rule on `.tangle-prose` (`transcript_type_override`).

## Dates, times and pressables

- `DatePicker` replaces `<input type="date">`: a trigger on the scale that opens `Calendar` (a keyboard-navigable month grid) and reports `YYYY-MM-DD`; it shows the date in the viewer's locale, never a `mm/dd/yyyy` mask. `Calendar` stands alone for inline pickers.
- `TimeSelect` replaces `<input type="time">`: a Select of `step`-minute slots (default 15) that reports `HH:MM`.
- `Checkbox` and `RadioGroup` replace native checkbox and radio inputs.
- `SegmentedControl` fits its choices. Use `fill` for equal columns across the available width. Tabs keep their scrolling layout.
- `Slider` takes `scale="log"` for a range that spans orders of magnitude, so $1 to $10 gets the same travel as $10 to $100, and `marks` for labelled, clickable ticks under the track. In a log slider `step` rounds the value, a drag within 2% of a mark settles on it, and the arrow keys move from mark to mark; `formatValue` labels the marks and gives the thumb its spoken value.
- `Button variant="bare"` is for rows, tiles and pills that draw their own layout: it keeps the shared focus ring and disabled behavior and adds no surface or size. Anything that reads as a button uses a styled variant.

## Field surfaces

Fields layer `--field-fill` and `--field-edge` over their panel. See [surfaces and interaction states](surfaces-and-states.md) for the surface ladder and theme overrides. `Toolbar` sets `--field-surface` to the card surface, so every field inside it (Input, SelectTrigger, DatePicker, TimeSelect) reads as a raised control with its border and focus ring. Filter rows belong in `Toolbar` with `FilterField` labels.

## Form text

| Role | Primitive | Size | Token | Utility |
| --- | --- | ---: | --- | --- |
| Standalone label | `Label` | 14px, medium | `--font-size-label` | `text-label` |
| Label and value | `Field` | Control size | `--control-text-*` | `text-control-*` |
| Hint, error or slider mark | `HelpText` (`tone="hint" \| "error"`) | 14px | `--font-size-help` | `text-help` |

`Input` and `Textarea` render their `hint` and `error` props with `HelpText` and point `aria-describedby` at them.
Wrap a single control in `Field`. Give it a `label` and `htmlFor`. The input, textarea, select trigger, slider or segmented control inherits the id, size, invalid state and description. An explicit id on a different control keeps it independent. Pass the formatted slider reading to `Field` as `value`. A custom control must reference `fieldMessageId(htmlFor)` itself when a message is present.

## Settings pages

Settings compose four primitives from `@tangle-network/ui/primitives`, all at the 14px floor (section titles 16px) with controls at `md`:

- `SettingsSection` is one card per group (at most four per page section), with an anchor `id`, an optional one-line description, top-right actions, a `danger` tone and a footer. A danger section's action at rest is `Button variant="destructive-outline"`; the confirmation it opens uses `destructive`.
- `SettingsRow` is one setting: label left, control right (`inline`), on the label's line (`compact`, for switches and single buttons) or under it (`stacked`). Its status sits after the label; an `error` or `disabledReason` replaces the description and is wired to the control through `fieldMessageId(htmlFor)`.
- `SettingsList` and `SettingsListItem` are comparable rows with aligned state and action columns. The item draws its one at-rest `action` as an outline button, so it never reads as the state; a `disabledReason` locks it and shows the reason under the meta. Destructive actions live only in the item's ⋯ menu.
- `Field` is a labelled field for forms that are not rows, with the same message wiring.

`SettingsRow value={...}` displays read-only data in a foreground 14px span; `mono` applies only to that span. A supplied `value`, including `0`, `""`, `false`, `null` or `undefined`, keeps the value span. Mixed React content stays intact, and `children` still renders after the value for an action or control. Values align right in wide cards, including `stacked` rows; compact value rows use the existing bounded inline columns. Below 34rem values stack below the label, aligned left, even in `compact`; rows without `value` keep their existing layout and control/message wiring. Product formatters, loading states and fallback values stay with the caller.

Rows and lists respond to their card's width, not the viewport's.

An app's own settings use `SettingsPage`: one 45rem column on the page's plane, with a title and one soft panel for each subject.
The first page holds what people change most, and a `SettingsLink` in a `SettingsPanel` opens each of the others. A page under it takes `back`, the link to the first page.
Inside it a `SettingsSection` is a panel too: no border, rows flush to the panel's inset, and each control or value under its label.
`PageShell measure="settings"` is the other frame, for settings that sit beside something else, such as a project's: a 13rem section column beside a 48rem article from 60rem of frame width, and a 56px tab strip below that.

## Utilities

Brand's Tailwind theme registers the scale for product code that is not a primitive:

- Heights: `h-control-sm`, `h-control-md`, `h-control-lg` (also `size-*`, `min-h-*`).
- Text: `text-control-sm`, `text-control-md`, `text-control-lg`, `text-label`, `text-help`.
- Titles keep Brand's existing roles: `text-page`, `text-section`, `text-eyebrow`, `text-hero`, `text-display`.
- A page title is `PageHeader` from `@tangle-network/ui/primitives` (30px, `text-page`), with its description, actions and meta slots; `level={2}` gives a nested section header. Products do not write their own `<h1>`.

Body and supporting text use Tailwind's steps: `text-xs` 12px, `text-sm` 14px, `text-base` 16px and up.
Each `--font-size-<step>` token is the same size as `text-<step>`, so `sm` is 14px in CSS and in a class.
12px is the smallest step without `foundation.css`, and 15px with it.

## Enforcement

`tangle-drift` ([drift ratchet](drift-ratchet.md)) counts, per product surface, the source that bypasses this scale:

| Metric | Counts |
| --- | --- |
| `font_size_literal` | `text-[13px]`, inline `fontSize: 13`, CSS `font-size: 13px` |
| `size_literal` | `h-[34px]`, `min-h-[2.5rem]`, `size-[30px]` |
| `native_control` | `<button>`, `<input>` (not `type="hidden"`), `<select>`, `<textarea>` in product code |
| `control_override` | `<Button className="h-8 px-3 text-xs">` and the same on `Input`, `Textarea`, `SelectTrigger` |
| `page_heading` | a hand-written `<h1>` instead of `PageHeader` |
| `header_height_literal` | a header row with its own `height`/`min-height` (`.x-header { min-height: 66px }`, `<header className="h-16">`) instead of `ShellHeader` |
| `transcript_type_override` | product CSS setting font size, leading or family on `.tangle-prose` or a timeline step |

Each count may only fall. Token references such as `h-[var(--control-height-sm)]` and `text-[length:var(--control-text-md)]` are not counted.

## Migrating a product

1. Replace a local button class, CSS `.btn` rule or one-off `<button className="h-8 …">` with `Button` at a size.
2. Drop `className` height, padding, text-size and corner overrides on shared controls; pick the size that matches the row.
3. Put a row's controls on one size: an `sm` button beside a default field is a 4px mismatch.
4. Replace literal font sizes with a scale step or role utility, and literal heights with `h-control-*`.
5. Replace a hand-written page `<h1>` with `PageHeader`, moving the page's primary actions into its `actions` slot.
6. Lower the surface's drift baseline after the change reaches the default branch.
