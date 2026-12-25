# Component anatomy

Choose a piece by what someone needs to do. The short quotations are from the product owner's December 2026 reviews. Each is followed by a construction rule, a failure to avoid and an action that can disprove the design.

| Job | Read in this order |
| --- | --- |
| Follow an assignment into a sandbox | [Task ticket](#task-ticket) → [wire](#wire) → [agent card](#agent-card) → [code pane](#code-pane) |
| Decide what to run and pay | [Chart](#chart) → [receipt](#receipt) |
| Start work and come back | [Sidebar row](#sidebar-row) → [composer](#composer) → [menu](#menu) |

## How to use the measurements

**Reference** describes an existing implementation. **Build** describes the intended result, including changes a consumer may still need. Use the [package boundary](brand-guidelines.md#package-boundary) before adding a prop or a local rule. Names in backticks refer to source or DOM parts. A private part of a composition is available through its parent. The [story exports](../packages/ui/src/story/index.ts) list the public API.

Measurements are CSS pixels at a 16px root unless specified. Use the [control scale](control-scale.md) for new controls. A row defaults to `md`, 36px with 14px type. On a coarse primary pointer make each target at least 44 × 44 and field text 16px. Give every action a name, visible keyboard focus, distinct hover and press, a reason when unavailable and a way back on failure. Check both [surface modes](surfaces-and-states.md) and reduced motion. [Tokens](../packages/brand/src/styles/tokens.css) own values. [Foundation](../packages/brand/src/styles/foundation.css) measurements apply where that optional sheet is loaded.

## Task ticket

> “I wanted to see what the task was.” “I like the task in the center.”

**Reference.** [`RunFanout`](../packages/ui/src/story/run/run-fanout.tsx) owns its ticket. The [run styles](../packages/ui/src/story/run/run.css) cap the standalone paper at 720px, with a 1px `--sr-paper-edge`, 14px corners and 14px 18px 16px padding. Its header says Task and names the repository; it carries no artwork. The ticket is the visual origin of the fan. Centre it over the sockets when it stands alone. In a split opening it can share a row with the heading.

**Build.** Preserve this reading order.

1. Paper face (`--sr-paper`) and dark ink (`--sr-paper-text`) in either surrounding theme. Use the real agent mark and mixed-case “Task for …” at the start, a quiet Copy at the end. Let the name wrap. Keep a 12px gap where space allows and a dashed paper-edge rule under the header. Use the strong ink for necessary text. The soft paper colour is too faint for a label.
2. Print the complete prompt as selectable, wrapping text in `--sr-mono`, 500 weight, 15px type on 24px lines, 12px below the rule. At a fan width below 640px use at least 13.5px on 21px lines with 14px 16px padding. Put the actual constraint and desired outcome here. A title, elapsed time or test count cannot stand in for them.
3. Fit the [task sprite](design-bible.md#give-the-work-a-mark) alongside the work. When the caller supplies the image and position, leave all `background-*` properties on the stamp alone. Size and place the box only. The split example uses a square clamped from 70px to 100px at 7vw. At 490px and below, move a 52px stamp clear of the text and button, or give it a separate track. Below 370px drop the stamp first. Keep wires behind the paper.
4. Stabilise the paper **before** selecting another agent. Size one grid track to the deepest wrapped prompt at this width and font. Stack the visible text and an inert, hidden measuring copy in the same cell. An empty `[data-reserve]` with the string in its attribute needs `content: attr(data-reserve)` on its pseudo-element, `visibility: hidden` and the same line metrics. Keep it out of copying and the accessibility tree. The longest string can wrap into fewer lines, so check every actual prompt. Reserve header space for the longest name and feedback too. Avoid a fixed height that clips at zoom.

### A prompt that holds its place

For an existing prompt with a paragraph and an empty `aria-hidden="true"` sibling carrying the reserve string, the following is the sizing part alone. Set the type and line height on their common parent. Scope the selectors to the component.

```css
.prompt {
  display: grid;
  min-inline-size: 0;
}
.prompt > p,
.prompt > [data-reserve] {
  grid-area: 1 / 1;
  margin: 0;
  font: inherit;
  overflow-wrap: anywhere;
}
.prompt > [data-reserve] {
  visibility: hidden;
  user-select: none;
  pointer-events: none;
}
.prompt > [data-reserve]::after {
  content: attr(data-reserve);
}
```

An attribute alone contributes no line boxes. `display: none` removes them too. Inspect `::after` in the browser. If content is bounded, several hidden alternatives can share that grid cell. For unbounded content let the paper grow and preserve the reading anchor. Reserve only real space needed at this width.

**Exercise.** Switch from the shortest assignment to the longest and back. Agent name, sprite, prompt, highlighted cable, output and copied bytes must refer to the same selection. Copy announces success locally after the write. On refusal select only the visible prompt and offer manual copy. Clear old feedback on switch. A missing prompt gets a truthful unavailable state and no active Copy.

**Check the rendered ticket once more.** Find the mark and name above the dashed rule, the complete mono prompt below it and one matching miniature where space permits. Measure the Copy button itself, including a minimum 44px width and height on coarse input. Check for a later small-button style that overrides the height. Tab to it and try both feedback labels. Compare the position of the next card across every choice and Copy state. The same point should still activate that card.

## Agent card

> “I really like these little cards with the green progress or whatnot.” “You're just showing me that it ran.”

**Reference.** [`AgentRunCard`](../packages/ui/src/story/run/agent-run-card.tsx) has a mark, name, result or clock, lamp, track, sandbox identity and optional last line. [Run styles](../packages/ui/src/story/run/run.css) use 12px corners, 11px 12px 10px padding, a 9px row gap, 32px logo tile and 15px semibold name. The lamp sits at the end of the name row, the cable above it takes the same colour, and the state is in the card's accessible label. Measured checks use 7px cells. The shared fan starts with 216px minimum columns and 12px gaps. Under 640px of **container** width it becomes a single list beside the wires.

**Build.** Put the actual job or changed file on the last line. Give the whole button `onSelect`. `selected` identifies the visible run and `pinned` sets `aria-pressed` for a deliberate pin. When the user chooses, keep both on that run until they choose again. An `href` navigates instead. Keep any separate action outside the button. Show an actual result on completion. `clock={false}` removes the printed clock, while the current accessible label still includes time. Inspect the spoken name as the clock advances.

| Observed state | Show | Avoid |
| --- | --- | --- |
| Starting, working | Name and phase immediately. Give `progress` real done and total values only for measured checks. Otherwise show activity. | A timer that fills a success bar or an invented percentage. |
| Recorded, paused or stopped | Identify playback in the surrounding control. A playback track measures position in the recording. Keep an informative still. | Reporting a finished clip as a passed task or calling a recording live. |
| Passed | A short `result` and access to the changed file, diff or grade. | A green lamp as the only evidence. |
| Stalled, failed or missing | Last confirmed output, precise error or missing item and a supported recovery. | A retry that could duplicate work or a made-up zero. |

**Exercise.** Select the slow worker and immediately select another. Highlight the second at once, retain its task during loading and discard any late first response. Open its real result. Return to the same worker and line. Reject a wall of interchangeable terminal thumbnails.

## Wire

> “I really like that these wires are changing from purple to gold to show the selected one.” “I like how the wires are clickable” “they sometimes just connect into dead space”

![Selected route with three sockets and a dimensioned key to the casing, core, moving light and hit stroke.](design-examples/wire-detail.svg)

**Reference.** [`Wire`](../packages/ui/src/story/run/wire.tsx) draws an SVG group. Its parent supplies `d`. The [shared wire style](../packages/ui/src/styles/wire.css) draws a 7-unit casing, 3.5-unit core, rounded joins and a 14px pulse every 60px. One pitch travels in 1.8s at constant speed. A selected casing widens to 9 units. The bundle and orbit variants have their own scale. Keep geometry and dash offsets in the same coordinate system.

**Build the route.**

1. Name the two objects and the relationship, for example assignment → worker or worker → terminal. Reserve a gutter between them. Read both socket rectangles relative to the same board, convert through the SVG transform when scaled, and let each end disappear just under a socket. Bend in the gutter. Separate parallel lanes and leave type and controls clear.
2. Observe the board, ticket and slots with `ResizeObserver`. Redraw on font settlement, inner scroll and layout change. Fold wide lanes into a shared vertical run with short branches beside phone rows. Omit a connection if a real endpoint disappears. Keep the overlay transparent to input outside the stroke.
3. Start with `--run-cable` purple. The Control room example uses a scoped `--amber-10` core and `--iris-5` casing on `[data-on]`. That gold treatment belongs to the demonstration. On the shared board the core tells the state: faint before the start, violet with moving light dashes during work, then green or red. Selection changes the casing and the card. Where status owns the core, preserve it and distinguish selection on the casing and card. Never repurpose a warning token as a general selection colour. On paper darken the casing or light until the pulse is visible through its full journey.
4. Set `flow` to `forward` for a request, `reverse` for the return, `both` for an exchange or `off` when idle. Animate dash offset, leaving the path anchored. Pause offscreen. Pass `still` for a frozen frame and reduced motion, and turn off every independent animation clock. Selection and direction must remain readable through the named endpoints and order.

Pass `color`, `glow` and `speed` to a wire, or set `--wire-core`, `--wire-glow` and `--wire-duration` on its SVG group. On a board, `run.wire` sets one connection and `wireFor(run, state)` can change it when a new state arrives.

| Look | When to use it |
| --- | --- |
| Spring | The default board: square-cornered cables, violet while a worker runs and green or red once it ends. |
| Ink | Use a finer, slower cable and an orbit at the active worker. |
| Desk | Make a connection easier to trace with a thicker cable and a raised worker card. |
| Lamp | Show the active worker with a small pool of working light and a short pulse. |

**Exercise.** Follow each path with a finger from start to finish on light and dark. Click the transparent 16-unit `onClick` stroke and select the same run from the keyboard. The full card supplies the touch and keyboard equivalent. A thin path alone is an inadequate target. Resize mid-selection and inspect both ends, including the last row.

## Code pane

> “The code examples are a bit small” “I want it to just be able to be swapped on each one” “I want to be able to reset each one”

**Reference.** [`ProgramEditor` and `CodeRunPanel`](../packages/ui/src/story/code/code-run-panel.tsx) keep language choice inside each editor. The [story styles](../packages/ui/src/story/code/styles.ts) use a 48px minimum bar, 14px tabs with a 2px selected rule, 44px line gutter and a 24rem standalone body. At a 560px editor the gutter drops to 36px and continuations hang by 2ch. The current 12.5px story code and 30px Copy control need a legibility and touch pass.

**Build.** Name the step, show the current coding agent with its logo, put recognisable TypeScript and Python marks with their names on each pane, then local Reset and Copy. Start at the shared `--code-font-size` (13px) and `--code-line-height` (1.5) for compact code. Use the 14px scale step for the focal example. Spend width on the line that matters. Use `--code-token-*` for both grammars and a restrained purple line highlight. Inspect imports, comments, numbers and strings in each language.

| Action | Changes | Stays put |
| --- | --- | --- |
| Choose an agent | Its prompt, launch target, example source, output and relevant highlighted lines together. | Card positions, pane order and supported per-pane language choices. |
| Arrow between languages, Home or End | This tab's selected state, panel, install line and copy source. | Every other pane's language, place and focus history. |
| Expand or reset | Open the full file at the relevant line. Reset this pane to its initial view and highlighted line. | Page anchor and sibling editors. Preserve unsaved edits. |
| Copy or run | Copy the full runnable file in the active language, without line numbers. Show failure and a manual fallback. Run only through the real action. | The displayed source matches the copied file. A partial snippet has a distinct label. |

**Exercise.** Start with profile → sandbox → prompt → watch. Show the actual command or SDK call and the link it returns to the authorised viewer. A jump up the page cannot serve as a share link. [`TerminalStage`](../packages/ui/src/story/run/terminal-stage.tsx) can present a cast. Use the live terminal integration when the visitor can type. Alternate code with a legible terminal, the resulting app or a diff with changed lines. Try Python in the middle, scroll the file, reset it, then copy the untouched TypeScript neighbour and run it in the example's sandbox. Verify a denied watch link and an unavailable language.

## Receipt

> “I love the receipt.” “I also want to be able to change the size of the disc and the size of the machine.” “Columns shouldn't move”

**Reference.** [`PriceDay`](../packages/ui/src/story/money/price-day.tsx) takes a prepared hourly price per machine. [`CapBill`](../packages/ui/src/story/money/cap-bill.tsx) explains a cap. Neither calculates a buyer's complete multi-provider estimate. The [money styles](../packages/ui/src/story/money/money.css) use a 1px edge, 20px radius, 32px logo tiles and tabular figures. Keep the typewriter, perforation or meter outside the numeric columns. Set light paper over the darker part of the painting.

**Build.** Lead the pricing page with subscriptions and inclusions. Use the same estimator and input model on the homepage. Put the consequential choices on the face of the receipt.

- Label the count **Sandboxes**. Several agents can share one. Pair a named shape with editable vCPU, CPU class, memory and sandbox disk. Show shared and dedicated rates together. Explain what capacity is shared or reserved using the provider's actual terms. Set hours per day and the period explicitly.
- Initialise from a realistic [shape and current rates](https://sandbox.tangle.tools/v1/pricing/sandboxes). Exercise 50 GB and 100 GB of sandbox disk as separate configurations. Keep durable volume capacity and its retention period separate. A no-flags API default is a poor estimate of a working disk.
- Use labelled controls with keyboard entry as well as presets. Give each line a quantity, unit price and right-aligned dollar amount. Reserve numeric columns for the widest formatted value, including discounts. Stack labels above amounts on narrow screens. Keep the total, button and background anchored as digits change.
- Recompute every row from the same inputs in one update. Include each provider's logo, the same class of machine, storage and time. If an equivalent cannot be priced, identify the missing match. Never extrapolate an unavailable shape, omit a cheaper result or reuse a small-disk comparison. Keep source URLs, units, retrieval dates and rounding tests with the data.

**Reconcile one edit.** For a uniform fleet, multiply sandbox count by hours per day and days. Multiply those sandbox-hours by the greater of the hourly minimum and the sum of each resource quantity times its hourly rate (CPU, memory and attached sandbox disk). Show any minimum adjustment. Add durable GB-months at the storage rate, counting a shared volume once. Apply [plan](https://id.tangle.tools/v1/plans) fees and eligible credits once for their billing period. Keep model spend separate and unpriced when unknown. Round for display after summing. A cap is a spending control. Show where the estimate reaches it without silently lowering the estimate.

**Exercise.** Change only disk, then CPU class, then volume retention. Compare the hourly, daily and period amounts against the rate file and the same inputs on both pages. Include a configuration where the ordering reverses if the data permits. Try empty, zero, out of range and unavailable rates. Preserve edits, mark stale totals, explain the correction beside the field and never show a failed lookup as free. Check the printable result.

## Chart

> “Scores by round: I don't know if I follow this.” “A benchmark would really be at least 3 runs per task across every single agent”

**Reference.** Use [Charts](https://github.com/tangle-network/charts) in panel presentation and the [chart copy rules](copy-bible.md#charts-and-benchmark-pages). Put the task and criterion within the same view as the result. A useful starting layout is 16px title, 14px controls and row labels, the 12px type floor for ticks and tabular end values. Use the [type scale](control-scale.md). Reserve the widest label and interval before drawing the plot. Collapse the side-by-side brief and plot into one column before labels collide.

**Build the comparison before the chart.**

1. Freeze the task, grading rule, direction, budget, machine, model and allowed tools. If comparing combinations, identify both model and coding agent. Hold the same conditions across entrants. Give each agent at least three independent runs on **each** task before calling this comparison a benchmark. A minimum repeat count alone cannot establish a winner.
2. Retain the run ID, round, submission, grade, failure reason and measured cost. Count independent runs, never turns or correlated rounds, as `n`. Decide what to estimate and how to calculate the interval before looking. For a pass rate use a binomial interval appropriate to the study. For paired changes preserve each run's pair when estimating uncertainty. Carry the method and actual denominators in the study record. Never manufacture whiskers from a single trace.
3. Draw a distribution of costs with common bin edges and units or a dot and interval for a comparison. Give bars a common zero. Use a line for the same run over ordered rounds. Distinguish first, best and final scores. Split the line at a missing grade. A tie, a regression, no submission and no valid grade are four different outcomes. Keep incomplete cells out of headline rankings. Expose gaps in the inspectable run record.
4. Keep axes, units, scale and columns stable between choices. Name the task and measure directly. Pair each series with a name or shape as well as colour. Include sample size and confidence intervals where making a comparison. Offer keyboard, pointer and touch access to the same value, run and artifact. Reflow the tooltip inside the viewport.

**Exercise.** From a mark open the submission, diff, verdict, cost and runnable script. Show how the script launches independent sandboxes, grades results, chooses a change and repeats. A collection of parallel drafts establishes breadth. Only a new measured iteration establishes a climb. Remove the best intermediate round and check whether the claimed final improvement still follows. An incomplete study can teach a workflow without a leaderboard.

## Composer

> “I'm finding our system to be pretty weak, including maybe even our composer.” “it's a little colorful which might benefit from some consistency or toning down but i like it”

**Reference.** Use [`ChatComposer`, `ComposerAttachMenu` and `ComposerControls`](../packages/ui/src/chat/composer.tsx) from `@tangle-network/ui/chat`. The application supplies the draft, supported choices and commands. Keep the application's rich editor, paste behaviour and mentions in `editor`. Use `actions` when the product also supports dictation or queueing. Check the [shared example](../packages/ui/src/chat/composer.example.tsx) against what the installed consumer actually renders.

**Build.** Align the card to the transcript. The [composer styles](../packages/ui/src/styles/composer.css) cap the card at 760px. Start with one Add to chat, a labelled draft, one settings summary and Send. The empty grid has fixed ends, a shrinking centre, 6px column gaps, 4px row gaps and 10px padding. The 26px outer curve (`--radius-composer`) follows the 16px control curves with that inset. Controls are at least 44px wide and 44px high. The central textarea starts at 20px type on 28px lines and grows to 30dvh. Keep its caret above the software keyboard.

| State | What changes | What to preserve |
| --- | --- | --- |
| Empty or focused | Put `--chat-field` over `--chat-panel`. Keep the 1.5px violet rim on this one object. Focusing the field brightens the rim and adds a soft outer glow. Keyboard focus on a button adds a 2px outline. | One entry for files and tools. A second paperclip means the wrapper and the shared composer both handle attachment. |
| Draft or file present | `data-expanded` moves the editor above the controls. Put removable items in `attachments`. Default Send needs trimmed text. Enable `canSend` for a supported attachment-only message. | Use the original draft and selection through menus. Enter confirms an active input method first. Shift+Enter adds a line. |
| Narrow pane | At **540px of composer content width or less**, move the field above the controls even when empty, use 18px type and keep the summary within the available width. | The accessible trigger still identifies the choices. Verify the actual model inside settings. A custom summary needs its own accessible content. |
| Narrow window | At **560px of viewport width or less**, `ComposerControls` opens a bottom sheet instead of its end-aligned 368px popover. | Test both transitions separately. Open a file beside a desktop chat, then narrow the whole window. Check focus and attachment removal by touch. |
| Working or stopping | `running` adds a status, strengthens the rim and puts Stop in the Send slot. Keep the draft editable during output. | Show stopping until confirmed. Retain the next message on stop or failure. Reconcile the existing request before retrying. |

Turn on `twoRows` for a composer that is the page's main control. The words then use the whole width, the controls under them are 48px, and the button for who answers joins three logos: the agent, the model's maker and the coding agent. It says the agent's name; the exact model is in its tooltip and accessible name. The logos overlap more, and then the name goes, as the box narrows.

Use `ComposerAgentTiles` with `onNew` for agent creation. A model and a coding agent are chosen from one list, [`ChoiceList`](../packages/ui/src/chat/choice-list.tsx): `ComposerModelPicker` and `ComposerChoicePicker` open it from a settings row, a form field (`appearance="field"`) or the product's own button (`trigger`). A row is a 40px logo, the name over one line that says whether it can be used, and the price. What can be used comes first in its group, and a group with nothing to use goes last. Pass `groups` for headings, and `loading`, `error`, `noMatches` and `footer` for its other states. Say why a choice is unavailable in a few words, once. Do not build another list of models. Pass the available harnesses in `harness`: the agent has the same row and logo size as the model. A way of working that one agent has beside its thinking levels, such as Codex’s Persistent, goes in `modes`; name its `agent` when another agent is running, and choosing it goes there. When a choice does more than change the setting, such as starting a new chat, say so in the list’s `note`. The app names the coding agent and model in `thinking.harness` and `thinking.model` and passes the levels that pair takes as `thinking.stops`: `thinkingStops({ harness, model })`, which reads `reasoningEffortsFor` in `@tangle-network/agent-interface`. The control shows the agent’s own names: Max on Claude Code, Ultra on Codex, On and Off for a plain switch. Pass the catalog’s accepted effort values in `model.efforts`, the levels a server admits as the second argument of `thinkingStops`, and put `auto` first when the host can send no level. The control remembers the last deliberate choice, says which level runs when the pair does not take it, and reports that level through `thinking.onChange`. To persist the preference, save `thinking.onWishChange` and pass it back as `thinking.wish`. `ThinkingPicker` is the same control for a settings form and works the levels out itself. Do not draw another thinking picker or keep a list of level names. The existing editor and picker slots remain available. Include an estimate only from current data.

Use the default Spring light for chat. Choose `motion="orbit"` for Ink’s moving arc, `"desk"` for a 2.4-second lap on the smaller console curve, or `"lamp"` for warm light above the focused draft. Use `"still"` to hold the working light in place. The system’s reduced-motion preference also holds the light in place.

**Exercise.** Type, attach, change model, cancel a second choice, send, scroll up during output, stop and reopen. Check reply identity, draft, focus and reading position. Follow the [composer check](../tests/visual/chat-composer.spec.mjs) through an older model and the [workspace check](../tests/visual/chat-workspace.spec.mjs) through the phone rail. Repeat with the actual product commands.

## Sidebar row

> “The indentation needs to go.”

![Section, chat and child titles share the same left edge.](design-examples/row-edges.svg)

**Reference.** The [shared sidebar](../packages/ui/src/chat/chat-sidebar.tsx) has 8px outer padding. The first navigation icon, section title and chat title start 15px inside the row, 23px from the rail edge. Keep 12px at the trailing edge. The [browser checks](../tests/visual/chat-sidebar.spec.mjs) measure these positions in both themes and on the phone.

**Build.** Use 40px rows on desktop and 44px rows in the drawer, with 10px corners and 15px type on 20px lines. Group related chats by heading and space. Give product destinations their shared marks. Check the compact flyout separately.

- Wrap the complete chat title at spaces by default. A short date shares the state or preview line when present. Otherwise it follows the last word of the title. Set `singleLine` on a chat row to truncate the title with an ellipsis and leave room for the full date. Running work has a light and an optional elapsed time. Use a ring-check for completion, “Needs you” for an answer the person owes, a clock for scheduled work and a short progress bar with its measured percentage beside it. Give a separate action its own accessible name.
- Use `link` for a destination and the default button for an in-place action. The current row uses `aria-current="page"`, a raised `--chat-row-selected` fill, and `--chat-ink` at weight 600. Keyboard focus adds an inset ring. Keep unread independent. Outside chat use the [general list states](surfaces-and-states.md#state-layers).
- Give the section a plain 14px semibold heading on the chat text edge. When disclosure is enabled, the whole heading acts as the button. A closed section shows how many chats need a reply and how many are running, or “Show” when both counts are zero. Keep full history in the independent `action` so it remains reachable.
- Preserve the active row, expansion, draft and scroll on collapse and return. While loading reserve the same slots. Show a genuine empty list, a failed read with retry and a no-match search with Clear as separate states.

**Options.** Spring is the default. Choose Ink for a quiet rail with an orbit around running work, Desk for a three-bar activity meter, or Lamp for a soft light around activity and the account balance. Set `look` on `ChatSidebar`. Its account menu and flyouts inherit it.

**Exercise.** Mark an item unread, open its play, rename a neighbour and collapse the rail. Compare text starts before and after every change. Restore the rail on a phone, dismiss it, then return by keyboard. Selecting overflow must never open the chat underneath.

## Menu

> “the dropdown for the products is kind of weak.”

**Reference.** Use [`DropdownMenu`](../packages/ui/src/primitives/dropdown-menu.tsx) for commands, a select or radio group for a single value, and a labelled search with listbox for filtering. Ordinary site links belong in a navigation disclosure. Dropdown and context menus share [`menuSurface` and `menuRow`](../packages/ui/src/lib/interaction.ts). A dropdown starts 4px from the trigger with a 16px outer radius, 6px padding, 8rem minimum width and a viewport allowance of 1rem. Rows start at 40px with 15px type, 12px horizontal padding and gaps, 6px vertical padding and 10px corners. Verify the 44px coarse target separately. Select still uses `choiceSurface` and `ixRow`.

**Build.** Give the trigger a plain label or the selected value, the actual mark and an expanded state. Align the leading edge of the open surface with its trigger where space permits. Use the overlay well for search. Align option names, one differentiating fact and a trailing check or submenu arrow. For products, use real product marks and direct destinations in the order the product owner approved. Avoid a taxonomy of chips or a second header inside the menu.

- Keep highlighted, checked, focused and disabled distinct. Arrowing over another option leaves the chosen value marked. Commit on selection. Explain unavailable options once. A failed load keeps the current choice and offers recovery.
- Check `--chat-popover` and `--chat-shadow` against the field. Hover, highlight and an open parent use `--chat-menu-hover`. Checked items take semibold accent text and a trailing 16px indicator by default. Keep the label edge fixed. Keyboard focus draws a 2px outline inset by 2px. Check the child boundary against `--chat-menu-nested` and verify the colour scheme across the portal.
- Open with Enter or Space, use arrows and typeahead for a menu, and preserve native link and Tab behaviour for navigation. Open and close submenus with directional keys. Escape unwinds one level and returns focus. Keep pointer travel to a child open across the gap. Flip near an edge and scroll the list within the available height.
- Reuse the shell for attach, account, agent, model and effort choices. Show the current effort in words alongside a meter. For an ordered adjustment use the shared `Slider` with named stops and a spoken value. Keep destructive commands separate and require confirmation for consequential changes.

**Two real menus.** The attach menu is 420px wide subject to viewport constraints. Recent files use paper items at least 56px high with a 13px mono name. Connect the displayed shortcut and menu item to the same application command. [`ChatAccountMenu`](../packages/ui/src/chat/chat-account-menu.tsx) uses a 56px row or a compact 40px trigger, a 28px avatar and a 300px menu opening above with 8px clearance. Show a balance only from the account. Keep theme choices checked and the menu open on change. Check [return to the account](../tests/visual/chat-account-menu.spec.mjs) and [pointer versus keyboard focus](../tests/visual/menu-pointer-focus.spec.mjs).

**Exercise.** Open at the bottom corner before and after hydration. Filter to no results, clear, choose by keyboard, reopen, traverse a submenu and back out. Repeat with a long translated label, touch and a nested opposite theme. Verify the actual destination, chosen model or attachment, then confirm the draft and trigger survived.
