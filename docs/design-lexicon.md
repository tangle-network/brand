# Design lexicon

Use a term to locate a change. “Flat” could mean adjacent planes have the same tone, a selected row looks like hover, or the heading has the weight of a label. Name the pair, the property and the state. For example, “In the open model menu the highlighted row hides the check on the chosen value. Keep the check while I arrow down.”

The last column is the first thing to inspect. Resolve [tokens](../packages/brand/src/styles/tokens.css) inside the actual theme. `--hsl-*` names contain colour channels for `hsl(var(…))`. A role such as `--surface-overlay` is already a colour. [Foundation](../packages/brand/src/styles/foundation.css) is optional. Follow the [package map](brand-guidelines.md#package-boundary) and [component anatomy](component-anatomy.md) for implementation.

[Attention](#attention-and-structure) · [Layout](#layout-and-space) · [Type](#type-and-reading) · [Depth](#colour-and-depth) · [Input](#input-and-state) · [Motion](#time-and-motion) · [Art](#art-and-connection) · [Evidence](#work-and-evidence)

## Attention and structure

| Term | Meaning | Inspect |
| --- | --- | --- |
| Visual hierarchy | Relative size, contrast, position and space tell the reader what to notice first and next. | `PageHeader`, `Button` |
| Focal point | The strongest visual object carries the decision a person came to make. | Task ticket or receipt total |
| Salience | A difference against the local background pulls the eye even when it has little meaning. | `Wire` pulse beside code |
| Information scent | A visible name, mark or preview lets someone predict what they will find before opening it. | `WorkHandoff`, `RailButton` |
| Affordance | An object's behaviour makes an action possible, such as dragging a slider thumb to change storage. | `Slider` |
| Signifier | A visible cue tells people which action is available. | `SelectTrigger` chevron |
| Progressive disclosure | Keep the decision and its consequences visible while revealing secondary detail on demand. | `WorkReader`, `Popover` |
| Recognition over recall | A visible task or current choice frees the reader from remembering an earlier screen. | `ComposerControls`, chart task |
| Choice complexity | The time to decide depends on how many plausible alternatives compete and how easily their names distinguish them. | `ModelPicker` groups and current value |
| Gestalt grouping | People perceive related parts as a unit through proximity, similarity, continuity or a shared region. | `RunFanout` with `AgentRunCard` |
| Proximity | Elements read as a group when the space between them is smaller than the space around them. | `Field` and `HelpText` |
| Similarity | Repeated shapes and typography make objects look as if they behave alike. | `AgentRunCard`, `Button` variants |
| Common region | A shared boundary groups related elements even when they are far apart. | `Toolbar`, `Card` |
| Good continuation | The eye follows a smooth path through a bend or crossing to its apparent destination. | `Wire` casing and socket |
| Figure and ground | The object a person reads must separate perceptually from the scene behind it. | `PaintingStage` and receipt |
| Cognitive load | The number of details a person must hold in mind rises when evidence and controls move apart. | `CodeRunPanel` and local tabs |
| Object constancy | A familiar object stays recognisable across changes of scale, state or location. | `WorkHandoff` → `WorkReader` title |
| Spatial memory | Repeated use teaches people where to find a control even before they read its label. | Receipt presets and amount columns |

## Layout and space

| Term | Meaning | Inspect |
| --- | --- | --- |
| Grid | Shared rows and columns give unrelated content comparable positions. | Receipt amount column, `DataTable` |
| Gutter | A clear channel separates adjacent columns or a pane from its neighbour. | `--shell-inset-gutter` |
| Inset | The distance from a container's edge to its content keeps related text on one guide. | Foundation `--inset-row`, `--inset-card` |
| Rhythm | Repeated intervals create a predictable pace between lines, rows and sections. | `--hero-action-gap`, `--hero-content-gap` |
| Negative space | An unoccupied area around an object gives its shape and importance room to register. | `--hero-padding-bottom`, `PaintingStage` |
| Density | The useful information that fits at a readable size depends on grouping, alignment and control spacing. | `--control-height`, `SettingsRow` |
| Intrinsic size | Content and its wrapping rules determine how much space an element needs before extra space is distributed. | Task ticket prompt track |
| Alignment guide | A common coordinate makes drift between neighbouring labels or controls measurable. | `ChatSidebarSection` and `ChatSidebarRow` title starts |
| Line box | The height consumed by each laid-out line contributes to the final height of a wrapped block. | Task ticket `[data-reserve]::after` |
| Device pixel ratio | The ratio of physical pixels to CSS pixels determines how to interpret a screenshot at the captured scale. | `ChatSidebarRow` computed bounds beside the actual capture |
| Optical alignment | Align the visible edges or centres of marks and letters even when transparent icon bounds differ. | `HarnessLogo` beside `RailButton` text |
| Concentric corners | An inset rounded shape follows the outer curve when its radius is reduced by the intervening distance. | `--radius-composer` and Send |
| Breakpoint | The width where the current arrangement no longer fits triggers a different composition. | `RunFanout` row |
| Container query | A component responds to the space its parent gives it, even inside a wide window. | `ProgramEditor` line gutter |
| Reflow | Content rearranges to keep the task usable under narrow width, larger type or zoom. | `SettingsRow`, `Sheet` |
| Overflow | Content exceeds an allocated box and needs wrapping, expansion or a deliberate local scroller. | `TerminalStage`, `WorkReader` |
| Layout shift | Content changing size or position unexpectedly moves something the reader was using. | `RunFanout` ticket and next card bounds |
| Scroll anchor | The same identified line or item stays near the same viewport position as content changes around it. | `AgentTimeline` event ID |

## Type and reading

| Term | Meaning | Inspect |
| --- | --- | --- |
| Typeface | A family of letterforms gives work, editorial prose or code its reading character. | `--font-sans`, `--font-reading`, `--font-mono` |
| Type scale | A sequence of sizes assigns distinct roles to supporting text, body copy, headings and display. | `--font-size-sm`, `--font-size-base`, `--font-size-lg` |
| Measure | The width of a line of text determines how far the eye travels before finding the next line. | `--reading-max-width`, `--display-max-width` |
| Leading | The distance between successive baselines sets the vertical pace of a paragraph. | `--transcript-line-height`, `--code-line-height` |
| Baseline | The line on which letters sit provides a shared reference for adjacent labels and values. | `Field` value and label |
| Weight | Stroke thickness distinguishes the principal text from supporting detail at the same size. | `Label`, `AgentRunCard` name |
| Optical weight | Apparent heaviness depends on the area of ink and surrounding space as well as nominal weight. | `ProviderMark` and adjacent name |
| Tracking | Additional space between letters changes the texture and width of a word. | `PageHeader` and menu group labels |
| Monospace | Equal character advances preserve code indentation and identifier alignment. | `--font-mono`, `ProgramEditor` |
| Tabular figures | Equal digit widths keep a column from wobbling as the value changes. | `PriceDay`, `font-variant-numeric: tabular-nums` |
| Hanging indent | A wrapped continuation starts inside the line so the reader can distinguish it from the next numbered line. | `ProgramEditor` source |
| Truncation | A shortened label saves space only when its distinguishing text and full accessible name survive. | `RailButton`, `WorkHandoff` |
| Syntax highlighting | Colour and weight separate tokens in the active programming language without changing the source. | `--code-token-keyword`, `--code-token-string` |

## Colour and depth

| Term | Meaning | Inspect |
| --- | --- | --- |
| Design token | A named design value gives multiple components one place to inherit a change. | `--radius-card` |
| Semantic role | A token describes what a value does so the active theme can choose how it looks. | `--surface-content` |
| Theme boundary | A subtree resolves its own colour and type variables, including controls opened through a portal. | `DropdownMenuContent`, `data-theme` |
| Surface ladder | Ordered background, content, raised and floating planes establish depth across the product. | `--hsl-background`, `--hsl-card`, `--hsl-raised`, `--hsl-popover` |
| Tonal step | The perceived lightness difference between adjacent painted planes makes their boundary visible. | `--hsl-card` against `--hsl-background`, [targets](surfaces-and-states.md#values) |
| OKLCH | A colour described by perceptual lightness, chroma and hue lets a designer adjust depth independently of hue. | `--hsl-card` and `--hsl-raised` after conversion |
| Chroma | Distance from a neutral at a given lightness controls how colourful a surface feels. | `--text-primary` against `--accent-text` |
| Contrast ratio | Relative luminance of the foreground and its composited background determines their light-to-dark ratio. | `--text-muted` on `--surface-overlay` |
| Chrome | Persistent framing and navigation surround the working surface. | `--surface-chrome`, `--sidebar-background`, `--chat-rail` |
| Well | A bounded area for input or code steps away from the surrounding surface and can become lighter in dark mode. | `--well`, `--surface-sunken` |
| Elevation | A shadow, highlight or edge explains which surface covers another. | `--shadow-overlay`, `--edge-highlight` |
| Hairline | A fine rule marks a boundary between related rows or surfaces. | `--hsl-border` |
| Scrim | A translucent layer quiets the background behind a foreground decision. | `--scrim`, `Dialog` |
| Ink | The role of a text colour distinguishes essential content from secondary labels and metadata. | `--text-primary`, `--text-secondary`, `--text-muted` |
| Accent | The theme's identity colour directs attention to an action or a chosen value. | `--brand-primary`, `--accent-text` |
| Status colour | A semantic tone reports an observed condition and needs an accompanying word or symbol. | `StatusPill` |
| Category colour | A stable hue and label distinguish kinds of things that can each succeed or fail. | Charts series, `data-tone` |

## Input and state

| Term | Meaning | Inspect |
| --- | --- | --- |
| Hit target | The complete area that accepts pointer or touch input includes the space around a visible icon. | `Button` icon sizes, `--control-height-lg` |
| Fitts's law | Smaller or more distant targets take longer to acquire, especially for repeated actions. | `Wire` hit path and full `AgentRunCard` |
| State layer | A translucent wash over the existing plane expresses a temporary interaction or current selection. | `--state-hover`, `--state-pressed`, `--state-selected` |
| Hover | Pointer presence previews a possible interaction before activation. | `ixControlSoft`, `ixFillLayer` |
| Press | A held pointer or key gives immediate feedback while the action is being activated. | `--state-pressed` |
| Current location | The destination already open stays marked while focus moves elsewhere. | `aria-current="page"`, `ixSelected` or `ChatSidebarRow` with `--chat-row-selected` |
| Chosen value | The committed option keeps its check or pressed state while focus moves elsewhere. | `aria-checked`, `menuIndicator`, `--ix-sel-bg` |
| Focus ring | A visible outline identifies the target of the next keyboard interaction. | `focusRing`, `--focus-border`, `--focus-halo` |
| Focus within | An enclosing field can show that a descendant owns keyboard focus. | `focusFieldWithin` |
| Focus return | Closing a transient surface restores the trigger or the nearest surviving logical control. | `Dialog`, `DropdownMenu` |
| Accessible name | A programmatic label identifies the object or action to someone using assistive technology. | `Label`, Copy `Button` |
| Live region | A dedicated changing text node announces a result without taking focus. | Task ticket Copy feedback |
| Disclosure | A trigger controls whether related content is visible and exposes its expanded state. | `ChatSidebarSection`, `RailExpandable`, `aria-expanded` |
| Portal | A floating element rendered outside its trigger's DOM subtree still needs the correct theme and focus order. | `Popover`, `DropdownMenuContent` |
| Collision handling | An overlay flips, shifts or scrolls to stay reachable near a viewport boundary. | `DropdownMenuSubContent`, `subMenuPosition` |
| Skeleton | A placeholder reserves the shape of a specific pending read until the data settles. | `WorkReader` |
| Empty state | A successful read with no items explains what the person can do next. | `DataTable`, history list |
| Invalid state | The entered value breaks a constraint and remains editable beside its correction. | `Field` and `HelpText` |
| Optimistic update | A reversible change appears before acknowledgment and retains enough identity to roll back. | `SettingsRow` and `Switch` |
| Reconciliation | After an ambiguous response the client checks the persisted operation before retrying. | Composer Send and Stop |

## Time and motion

| Term | Meaning | Inspect |
| --- | --- | --- |
| Duration | Elapsed time from the start to the end of one transition sets its pace. | `--duration-fast`, `--duration-base` |
| Motion curve | The easing function maps elapsed time to progress and determines acceleration and settling. | `--ease-standard`, `--ease-entrance` |
| Motion role | A paired duration and curve gives related transitions consistent timing. | `--motion-control`, `--motion-surface`, `--motion-dismiss` |
| Motion origin | A panel begins at its trigger or preview so the person can trace the change. | `Popover`, `WorkReader` |
| Retargeting | Reversing an interaction continues from the current position and velocity. | `Sheet` dismissal |
| Reduced motion | A motion preference removes spatial travel and loops while keeping state changes clear. | `Wire still`, `useRunClock` |
| Feedback latency | Time from the input event to the first visible response measures how promptly the control answers. | `--interaction-feedback-budget` |
| Pending state | An accepted action remains unresolved until the system acknowledges success or failure. | `--interaction-pending-delay`, Send |
| Stale response | A result for an earlier selection arrives after the person has moved to a different object. | `RunFanout` selection and `TerminalStage` output |
| Streaming | Incremental output appends without disturbing the reader's place or moving focus. | `AgentTimeline`, `--motion-stream` |
| Hydration | Client code takes over a server-rendered control and must preserve its geometry and first intent. | `PickerTrigger`, `RunFanout` |

## Art and connection

| Term | Meaning | Inspect |
| --- | --- | --- |
| Focal crop | The part of an image that must survive resizing sets the anchor for cover and zoom. | `PaintingStage` focus and zoom |
| Value grouping | Grouping light and dark masses preserves the main silhouette when colour and fine detail disappear. | `PaintingStage` in greyscale behind a receipt |
| Contact shadow | A short dark edge where two surfaces meet makes a prop appear to rest on the surface. | Task ticket miniature on `--sr-paper` |
| Foreshortening | A form extending into the scene appears shorter along the receding dimension. | `PaintingStage` console, keyboard and operator's hands |
| Tangency | Two contours that barely touch can make unrelated objects appear attached. | `Wire` bends beside card corners |
| Bleed | An image extends to the edge of its stage or the page. | `PaintingStage` bleed |
| Texture | Fine variation such as paper tooth or a blueprint grid gives a background material character. | `PaintingStage` artwork |
| Sprite sheet | A regularly spaced grid of small illustrations allows one crop to follow the active job. | Task ticket stamp |
| Silhouette | The outer contour should distinguish an object before the viewer can resolve its interior detail. | Task ticket sprite, `HarnessLogo` |
| Socket | The measured contact point where a line enters a visible object gives a route its endpoint. | `RunFanout` slot |
| Casing | A wider stroke behind a cable separates its core from the background. | `Wire`, `--wire-case-width` |
| Pitch | The distance from one repeating pulse to the next sets the travel needed for a seamless cycle. | `--wire-pitch`, `--wire-duration` |
| Fan-out | Several paths from one assignment show which workers received it. | `RunFanout` |
| Fan-in | Paths from multiple workers converge on a shared output or cost. | `Wire` into a receipt |

## Work and evidence

| Term | Meaning | Inspect |
| --- | --- | --- |
| Artifact | A saved result someone can inspect or use demonstrates what changed. | `WorkHandoff`, `WorkFigure` |
| Determinate progress | A measured numerator and known total describe progress toward a specific limit. | `AgentRunCard` progress |
| Indeterminate progress | An activity signal shows work continues while its remaining fraction is unknown. | `WorkActivity` |
| Unit of account | The thing billed determines the quantity and time base of each amount. | Receipt sandbox-hours and GB-months |
| Small multiples | Repeated plots with shared scales let a reader compare tasks or entrants without relearning axes. | Charts panel grid |
| Histogram | Adjacent bins show how many observations fall in each numerical interval. | Chart of per-run costs |
| Common scale | Keeping the same domain and units lets equal distances represent equal changes across views. | Chart axes across task filters |
| Visual encoding | A mark's position, length, colour or shape represents a specified data field. | Chart bar length for cost and marker shape for agent |
| Independent repeat | A fresh execution of the same task under the same conditions contributes one independent observation. | Chart run record |
| Confidence interval | A range from a stated sampling procedure conveys uncertainty in an estimate across repeated samples. | Chart whiskers or bands |
| Paired change | The difference between two observations on the same unit preserves their connection. | Chart first and final grade |
| Hill climb | An evaluated change informs the next candidate against a fixed task and baseline. | Chart round history, [design climb](design-climb.md) |
| Matched comparison | Holding the task, data, starting state and device fixed makes differences between directions interpretable. | Same `RunFanout` selection in the [review walk](design-climb.md#review-walk) |
