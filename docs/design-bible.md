# Tangle design bible

## Vision

Tangle makes delegated work visible, usable and controllable. In the paintings, bundles of purple cable carry light into rooms where work happens. In the product, choose a worker and follow one assignment to the file it changed and the sandbox it ran on. The same idea gives a launch page its character and a workspace its structure. In approval, foreground the consequence. On completion, foreground the artifact. Editorial pages use paper, ink and sustained reading.

Open **Corpus verification, August 5** in the public record viewer. Choose a verifier, open a tool call, and read what came back. Six sessions share one investigation. Its capture preserves 400 calls and 399 results. That missing result matters as much as a success when someone returns to decide which evidence they can trust. [Explore the recorded investigation](https://drewstone.github.io/agent-record/) · [Capture and source hashes](https://github.com/drewstone/agent-record/blob/main/docs/evidence/README.md)

## From intent to a working product

Start with the [brief and comparison procedure](design-climb.md#write-the-brief). Read the [visual grammar](#visual-grammar) and the [anatomy of the piece you are changing](component-anatomy.md). Use the [design lexicon](design-lexicon.md) to turn a reaction into an edit. Finish with the [review walk](design-climb.md#review-walk).

Before composing screens, name the user's job, the first useful artifact and what makes completion trustworthy. Choose a strong default path for that task; reveal advanced choices when they become useful. Ask only for information or decisions the product cannot safely infer. Explain consequential defaults and keep them reversible where possible. Defaults never replace required consent for spending, publishing, permissions or other consequential actions.

Encode this judgment in existing templates, starters and shared compositions with runnable examples. Skills link to this policy and teach its application. Verify that an instantiated template or generated app inherits the intended experience; updated instructions alone do not establish adoption. Label sample data and simulated outcomes.

Detailed measurement remains in the [evidence contract](design-evidence-contract.md).

For agent apps, [start from the object someone will return to](#give-an-agent-app-a-recognizable-place-to-work). Take one cue from that object for orientation, then give its evidence and next decision the space. Test the same correction across competing layouts and a second visit. Keep the behavior reusable and the illustration local.

### Give an agent app a recognizable place to work

Start with a familiar object from the user's day. Ask a practitioner to show the last one they corrected. Recreate that decision with fictional data. A drawing, a weekly log and a shift sheet carry different information. Each suggests what to align, what belongs together and which exception needs attention.

**Write the return trip first.** Complete these sentences in the existing journey brief. “I am ___, returning to ___ on my phone. Since yesterday ___ changed. I need to check ___ against ___. The agent can prepare ___. Only ___ can release it. If I close the app now, reopening ___ should show ___.” Give the object a stable identity and include a late correction, a missing value and a second case with a similar name.

**Compare work before styling it.** Give each candidate the same records, screen size, person and interruption. Try an agenda ordered by consequence, an inbox with the selected item beside its evidence, and an object index with history underneath. Ask the reader to find the urgent exception, verify the original, correct one thing and resume tomorrow. Record where they guessed, scrolled past the action, picked the wrong object or lost their place. Keep the chosen order and one concrete reason to reject each alternative. A design review is a hypothesis until someone performs the task.

**Give the visual idea a stopping point.** Use a detail of the work object at arrival or at a meaningful change of state. Carry its alignment and terminology into the work. Let the motif disappear when the person starts reading, typing or comparing evidence. Cover the logo and check that the next decision still identifies the profession. Then cover the motif and check that every necessary fact and control remains.

| Fictional rehearsal | At arrival | During the decision | After reopening |
|---|---|---|---|
| Contractor comparing a revised quote | A roof section on a small drawing grid frames the job address. | Align the two prices, revision and exclusions. Open the exact bid from the discrepancy. | Same job and quote version. The request for clarification is still a draft. |
| Person correcting a weekly log | A week strip marks which days have entries. An empty day stays empty. | Place the entered time, source time and unit beside the correction. Show the original. | The revision survives. Check who can read it. A gap still means no entry. |
| Shift lead handing off a late arrival | A shift sheet separates work due now from the next shift. | Keep local time, room, responsible person and last confirmed reply on one reading line. | The next authorized lead sees who accepted the handoff. An unsent note remains unsent. |

**Run the awkward version.** Start with no records, a genuinely quiet day, then a crowded day. Hold the first read, interrupt the first script and resume a long conversation from history on a second device. Check that a slow read never announces failure, an interrupted start has an exit, new output follows only a reader at the end, and opening evidence preserves the unfinished reply. Inspect the recording with the keyboard up. Repeat with long labels and narrow space. Follow the [evidence contract](design-evidence-contract.md) for measurements. Less scrolling alone cannot establish faster completion.

Share the recovery behavior, focus, scroll handling and saved-result links through the existing app owners. Keep drawings, terminology, decision rules and real records in the product. Before calling a starter improved, generate a fresh app and perform its first correction and return.

## Visual grammar

“I like this as a brand identity. I like the gold and purple.” — Product review, 20 December 2026

Keep the canonical knot intact. Crop or scale the supplied asset. Use purple for connected paths and gold for the working light. A reader should be able to point to where the work starts, who has it and what came back. Pick the device that makes that relationship easier to see.

| Place | Lead with | Stop at |
| --- | --- | --- |
| Arrival | One clear promise, a useful action and a view into the data centre. | The control room diagram belongs where a visitor can operate it. Keep the opening free of a dashboard's controls. |
| Demonstration | A paper task, selectable workers, light moving down a cable, readable output. | Once a worker is chosen, give the terminal, changed file or result the space. |
| Decision | A receipt someone can reprice or a chart tied to the actual task. | Stop the illustration at the edge of the reading surface. Keep every amount and mark on clean ground. |
| Daily work | The conversation, file or log, with a quiet rail and a clear next action. | Let the illustration recede entirely. Keep the alignment, depth, selection and continuity. |

### Paint a place

<img src="../packages/ui/fixtures/story/money/paintings/company-switchyard.webp" width="56%" alt="A violet cable bundle runs from the foreground into a lit switchyard. Dark sky leaves room at the left."> <img src="../packages/ui/fixtures/story/money/paintings/router-workshop.webp" width="40%" alt="A cutaway workshop with a brass lamp and a patch panel on the right.">

**Brief the scene at two scales.** From outside, an industrial hall, terraced rooms and a sweeping cable give parallel work a physical scale. Inside, cut away an enamel case to reveal a desk, a person at a console and the socket where the cable lands. A meter can feed paper into a real [receipt](component-anatomy.md#receipt). Give each scene a foreground, a working middle distance and a quiet field for type. Keep one perspective, one light source per pool and plausible connections between rooms. Reject a computer nested inside another computer, malformed hands, extra limbs, invented labels and cords cut off above their destination.

**Specify the material.** Aim for a printed science atlas. Use opaque gouache shapes, dry pigment at the edges, fine pen hatching, blue enamel and deep indigo shadow. Concentrate warm brass and lamp gold where someone is working. Carry a little paper tooth, blueprint grid or grain to a margin. Hide it under code, amounts and plot marks. A busy integration grid gets a calm field. Compare the page with texture disabled. If a letter or grid line becomes easier to read, move the texture.

**Compose the crop with the content.** Keep the bright machinery opposite the headline. Put type and controls in the DOM. On a phone move the focal point or supply a separate crop before reducing type. With art hidden, the task and action must still be clear. For a component over art use [`PaintingStage`](../packages/ui/src/story/money/painting-stage.tsx), `night` behind light paper or `day` behind a dark panel. Its [stage styles](../packages/ui/src/story/money/money.css) blur the art alone by 2.5px. By default the art turns grey under a brand tint, so a price reads on a quiet ground. Pass `color` to keep its own colors, saturated by 1.15; the inset radius is then 28px, and 22px below 720px. The switchyard preset focuses at 4% across, 92% down with 1.5× zoom. Check the socket and the brightest patch at both crops. A full hero needs its own crop and loading strategy.

### Give the work a mark

“I like these little icons, these little sprites” — Product review

A sprite depicts the job. Use a dial for time travel, a toaster for a toast experiment, an adding machine for a calculation. Repeat the same three-quarter view, blue shell, paper face, gold light and contact shadow. Test the silhouette at the smallest placement on paper and on ink. A sprite is expendable. The agent's real logo and the task text stay.

For six objects use a transparent sheet of three columns and two rows of equal squares. Keep clear space inside every cell. Set a square crop, `background-size: 300% 200%`, horizontal positions 0%, 50%, 100% and vertical positions 0%, 100%. Change cell with the task ID. Inspect the edge of each crop at device scale. Mark redundant art decorative. Never bake words, provider marks or prices into the sheet.

**Preserve the crop when restyling.** The asset owner sets the background image, sheet scale and cell position. The component sizes and places the square. A `background` shorthand resets the crop. `contain` shows the entire sheet as a cluster of tiny machines. Switch jobs and verify a single different object appears each time.

### Give light a job

Purple carries the available route. Gold follows the chosen connection. The moving light shows direction. Trace it between two actual sockets at rest, while scrolling and after resize. On light paper a white pulse disappears. Give it a contrasting core and casing. Keep the selected card outlined and named when colour or motion goes away. Use the [wire construction and state rules](component-anatomy.md#wire).

In product UI use the active theme's accent (`--brand-primary`, `--hsl-primary` for fills, `--accent-text` for text). Gold in the art or a selected demonstration cable has no billing, warning or success meaning. Use the [status and category roles](brand-guidelines.md#color-roles) for observations. A measured green track belongs to progress. Preserve the theme through charts, menus and pending states.

### Let people read

Display type carries short claims. Sans carries work, mono carries code and aligned identifiers, and the reading face supports long editorial text. Start with `--display-max-width` for the opening and `--reading-max-width` for sustained reading. Keep the visible left edges of related labels together. Give actions `--hero-action-gap` and the next idea `--hero-content-gap`. Remove repeated words and empty wrappers before shrinking type. Replace a paragraph describing a picture with the actual action, changed line or amount.

Borders explain grouping and elevation explains overlap. Follow the [control](control-scale.md) and [surface](surfaces-and-states.md) contracts. Check every foreground against its final painted background in both modes. For exact values read the [tokens](../packages/brand/src/styles/tokens.css).

## Visual restrictions

Avoid green identity, default pure-black canvases, tiny heading eyebrows, taxonomy chips, traffic-light rows, fake status boards, generic agent-step cards and pages made entirely of text/chips/cards. Keep theme experiments in scratch files.

## Rules from the December 20 review

Each rule below comes from the owner's review of ten site directions and five shell designs. The quote is the reason.

1. **Type must earn trust.** Headings and body use the standard sans; code uses the mono. No rounded or whimsical display face anywhere: site, apps, motion, stills. “Not trustworthy for AI infra.” Playfulness lives in the art, the wires and the motion, never in the letterforms.
2. **The original painting is the standard.** New art is kept only when a careful viewer could not tell it from the original's family: same palette, line, light, detail and way of drawing people. Otherwise use a crop or extension of the original. “These almost look slightly different and worse than the original.” Inspect every generated image at full size; a wrong number of limbs or fingers is a reject.
3. **The painted world is the foundation; toy objects are accents.** The factory and data-centre world with people working beside the wires is what only Tangle has. Sprites and toy objects sit inside it. They never replace it.
4. **The site speaks the product's language.** The chat shell's surface ladder, gold selection, focus ring, spacing and components are the visual system for marketing pages too. Show real product on screen. The painting appears with intent, never as wallpaper behind everything.
5. **A wire states a real connection.** Two sandboxes that run the same prompt are not connected to each other: the wire runs from the prompt to each. A painted cable hands over to a drawn wire with no visible seam. Wires stay visible on light backgrounds.
6. **Give each idea room.** One idea on screen at a time, a real transition between sections, generous and even vertical rhythm. Cut a section before cramming one in. “It feels like instant to jump to the next idea.”
7. **Count sandboxes, not agents.** One sandbox runs several agents. Prices are in dollars, with a realistic disk size, and the reader sets machine, disk and volume sizes. Never publish a comparison that only holds at the smallest configuration.
8. **Nothing invented.** A design shows only what the product does, or marks a proposal as one. No counting for its own sake, no provenance labels, no sentence that restates a picture.
9. **Replace, do not add.** A visual primitive lives in one place: this library. A change that adds a primitive names what it replaces and removes it. The distinctive ideas of competing designs become named options of the one component, each with a story and a line on when to choose it. The component count does not grow without a named removal.
10. **Real marks.** Wherever a real product is named (a coding agent, a model maker, a connected app), show its mark from the shared logo set, with a seeded pixel creature when artwork is missing. People keep their photo or initials.
11. **Art is found by a climb, not a remix.** Diverge across unrelated territories with references from outside tech, kill most concepts before making an image, improve survivors by pairwise comparison over rounds, and let the owner's picks decide. Never hand an artist a list of ingredients to combine.
12. **Run the climb on sandboxes.** Each competing attempt is an agent in its own Tangle sandbox that returns a patch and rendered proof; the laptop only sequences and applies. See [the design climb](design-climb.md).

## Theme roles

Working views inherit the active product theme through the conversation, graph, chart, inspector and pending states. A chart shares its surrounding surface and text roles. Light paper supports sustained reading. Use named themes for immersive launches and editorial pages.

## Product hierarchy

Which product leads, and how each is positioned, lives in the [gtm product hubs](https://github.com/tangle-network/gtm/tree/master/products). Each section makes one decision easier.

## Copy standard

See the [copy bible](copy-bible.md).

## Graphic standard

Every major brand page needs a visual idea: a deliberate brand atmosphere, real product composition, routing/trace diagram or research figure. Label concepts. Reject uncontrolled gradients, icon rows and decorative copy cards.

Charts come from [`@tangle-network/charts`](https://github.com/tangle-network/charts); the [copy bible](copy-bible.md#charts-and-benchmark-pages) owns what a chart may print. A row, tab, tile or option that names an agent, a model maker or an app carries its logo; a name alone reads as a placeholder.

## Component standard

Show components that real products consume, in real states. Keep one canonical run/tool row. Retain adapters only for active migration. Use [component anatomy](component-anatomy.md) to build the example from the task through the return trip.

## Shared review requirements

Tokens need a cross-app reason; reusable components need a consumer or migration target. Regenerate compatibility styles after token changes. Exercise nested and named modes. Fix shared causes in their owner.

### Research workspaces

Start the review with the decision the evidence allows. A lead reading a completed run should be able to say what changed, who observed it, what still needs checking, and which source would change their mind. A reader watching a live run should be able to open the agent doing the work and return to the same moment on the team timeline.

| Review dimension | What to exercise on a real run |
| --- | --- |
| Research value and credibility | Read the authored result and identify the workload, units, comparator, repeats and limitation. Identify the independent check separately. |
| Hierarchy and composition | Find the conclusion, its evidence and the next decision at reading size on desktop and phone. Read the actual file or transcript at a comfortable line length. |
| Color, shape and depth | Track one agent through the graph, timeline and conversation. Verify identity, selection and failure each have a distinct visual cue and a readable name. Check both themes. |
| Density and provenance | Find one meaningful change in a long history. Follow its parent and inspect its source. A version title, date, author or file change must explain why to open it. Reserve full digests for provenance. |
| Interaction and continuity | Use pointer and keyboard to select a lane, open a tool, inspect its output and return to the same selection. Inspect focus, hover, pressed state, scrolling, the back button and reduced motion. |
| Missing evidence and temporary states | Watch the page load. Inspect a missing tool result, a participant that never started, an unavailable checker and a run without a declared handoff. Give each a truthful state and a route to available evidence. |

Record an observed pass, a specific failure or an untested case for each dimension. A usable file browser can earn a strong component assessment while the run still fails its research review. Reserve claims about comprehension and aesthetic preference for sessions with intended readers. [Design evidence contract](design-evidence-contract.md)

## Theory

1. Hierarchy follows the task. Keep one primary action per view or header, with at most one outline action beside it at the same size; a modal temporarily owns priority. Any other route is a card or row the reader opens as a whole, never an underlined link beneath the actions. Show a fact inside the thing it proves: a time on its clock, a certification as its badge, a price on its bar. A link is not proof.
2. Artifacts carry value. Show useful partial results and controls during execution, exact consequences during approval, and artifact use after completion.
3. Trust requires provenance. Distinguish proposals, attempts, observations and verified results; reasoning summaries cannot establish correctness.
4. Delegation preserves control. Design the complete journey from intent and first useful result through correction, completion and return. Interruption, approval, failure and reconciliation belong in that journey. Preserve work.
5. Density serves comparison. Align comparable rows, expose necessary fields together and give documents a reading measure. Containers and smaller type do not establish density.
6. Motion gives objects coherent behavior. Response, tactility, continuity and recognition justify it; frequency and attention determine its amount.
7. Shared behavior builds recognition. Preserve action names, semantics, keyboard behavior and consequences across products.

## Examples

### Open the work from a conversation

A worker and a document each need a recognizable place to open. Give the worker its recorded role and assignment. Give the artifact its actual title and a preview of its contents. Place the handoff beside the message that introduced it. Use the same name in the open reader. Let ordinary prose occupy the reading column, keep tool input and output in their expandable rows, and give long files room to read. A team graph earns space when the reader can use it to choose between workers.

![Disco replays the director’s checksum correction beside its saved result. The expanded shell return reports 397 passed and zero failed.](design-examples/checksum-desktop.png)

Two files seemed to fail. A recorded command had matched the word “failed” in a filename. In this Disco replay, the director’s correction sits above the actual return. The evidence pane gives the precise count, while the recorded run state says the larger investigation was aborted. On the phone the transcript takes the full width and the evidence follows it. [Phone capture](design-examples/checksum-phone.png) · [Original publication](https://github.com/drewstone/drewstone.github.io/blob/95e0aaf65b6c36fc51717869d92637fd4f5c4b88/public/research/records/ftqc-zips-2026-08-05-r1.json)

Codex keeps review inside the task’s thread. Claude gives a substantial artifact a reading surface beside the conversation. Conductor’s project sidebar keeps its workspaces identifiable as the active task changes. In Disco those choices put the producing agent, its words and its evidence within one decision. [OpenAI’s Codex walkthrough](https://openai.com/index/introducing-the-codex-app/) · [Claude’s artifact guide](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them) · [Conductor’s workspace walkthrough](https://www.conductor.build/docs/first-workspace)

Use the same run, worker and event IDs across surfaces. A person following a message into a worker can then inspect the exact tool call that produced a finding and return to the same place. These are the public component owners.

| What the reader is doing | Composition |
| --- | --- |
| Following a live factory run | Use `LiveRun` from `@tangle-network/sandbox-ui/run/live` with the Runtime viewer API. A product with its own run adapter feeds its recorded spans, relationships and agent stream into `TraceWorkspace` from `@tangle-network/sandbox-ui/run`. [Run integration](https://github.com/tangle-network/sandbox-ui/blob/main/docs/integration.md#live-run-viewer) |
| Reading one worker | Use the trace inspector when entering from the graph. For an in-chat handoff use `WorkHandoff` and `WorkReader` from `@tangle-network/ui/chat`. Project the producer's public messages, tool calls and results with `timelineItems` from `@tangle-network/sandbox-ui/run/record` into `AgentTimeline`. [Transcript integration](https://github.com/tangle-network/sandbox-ui/blob/main/docs/integration.md#retained-conversations) |
| Keeping tools beside an agent’s conversation | Open `WorkReader` with `layout="workspace"` and the shared reader stylesheet. Put the agent switcher in `navigation`, short status in `meta` and responsive tabs in `actions`. Keep one header as agents change. The body owns spacing and reading width. A standalone document uses the default reading layout. |
| Reopening an investigation | Render the validated saved record with `AgentRecord` from `@tangle-network/sandbox-ui/record`. Use `ResearchReport` at the same entry when a claim cites an event or source document. Link to the recorded ID or the cited document and line. [Record integration](https://github.com/tangle-network/sandbox-ui/blob/main/docs/integration.md#retained-records-and-reports) |
| Following work in progress | Place related `WorkActivity` rows inside `WorkActivityList` from `@tangle-network/ui/chat`. Name the measured quantity and its limit. Elapsed time says how long a job has run. Only show completion when the producer measures it. Keep the title, link and actions available during refresh. |
| Inspecting a delivered artifact | Use `WorkReportSpread` when both the finding and its evidence are present. Use `WorkFigure` for the saved image, plot or document page. Keep its caption, origin and inspection action together. For a downloadable file use `WorkHandoff` with `download`, name the file in `meta` and include the action in its accessible label. The whole row downloads the file. A secondary action stays separate. [Figure story](../packages/ui/src/chat/work-figure.stories.tsx) |

### Give the work room

Keep the reading column at a comfortable measure. Let the graph or document use the rest of the available width. Open a second pane only after it has an object to show. A wide outer window can still contain a narrow workspace beside the chat rail. At that width, open the inspector as a sheet. On a phone, the selected conversation or artifact fills the reading surface. Back restores the worker, message and scroll position.

Use the product sans for working headings, conversation and controls. Reserve monospace for code, values that align and identifiers. Use the active theme's foreground for messages, worker names, selected events and tool results. Give secondary time and source labels the muted foreground. A focus ring marks the keyboard target. A selected worker also has a visible name and selection state. Check both themes with two text-heavy workers side by side and a long filename on a phone. [Surface and contrast roles](surfaces-and-states.md)

A skeleton belongs to a specific pending read. Place it where that worker or file will appear, and remove it when the request settles. An unselected inspector occupies no space. When a selected worker has no captured transcript, show its recorded assignment and say what the capture lacks. If a read fails, keep the selection and expose the error and available retry. Let the reader scroll up while new chunks arrive. [Handoff and pending-state stories](../packages/ui/src/chat/work-reader.stories.tsx)

### Read several replies in a row

An exhibit opens on Saturday. A visitor asks which entrance to use. Read both replies on a phone. If the same project name, source heading and activity label take up more space than the answers, the visitor has to read around the interface.

<img src="design-examples/reply-actions.png" alt="Two short answers. A book button sits next to Copy under each one." width="260"> <img src="design-examples/reply-source.png" alt="The book under the second answer opens the visitor guide with the entrance instructions." width="260">

Let a short answer end with the answer. Keep a failed step, the result of a write or a decision that needs attention in view. Link a claim directly to its source when the comparison depends on it. For optional evidence, put a named control beside Copy. Keep the target available on touch and keyboard focus. Give activity a home inside the reader. When it closes, restore the same reply, draft and place on the page.

In [the shared Agent App example](https://github.com/tangle-network/agent-app/blob/main/src/stories/chat/ChatMessages.stories.tsx), the schedule belongs to one reply and the visitor guide to the other. Use [`renderAssistantActions` in a quiet conversation](https://github.com/tangle-network/agent-app/blob/main/docs/product-surfaces.md#let-a-reply-end-with-the-answer) to connect each control to its own message. [Check what survives a return](design-evidence-contract.md#reading-and-recovery).

### Keep the next action in place

Follow the person through the second click. An estimator edits a quantity, saves it and moves to the next row. If a confirmation pushes the rows down, the same pointer now lands on a different item. Let the result take the place of the field's prior status. Give a correction as much room as it needs, keep the value and return focus to the field. [Measure the change](design-evidence-contract.md#reading-and-recovery).

Use a shared edge for the parts someone reads together. Line up a list header with the title of the open document. Align the values people compare down the page. In a conversation, give the transcript and composer one reading width. A title earns space when it distinguishes the current thread, person or scope. Keep history and new conversation within reach when the title goes away.

Choose a visual idea from the work itself. A drawing grid and a small elevation can identify the job on a plan review. Carry the same ink and spacing into quieter headings. Leave documents, prices and text fields clear. Reuse the relationships between surfaces across products. Each product can choose its own subject.

A narrow reader may sit beside a conversation on a large monitor. In the [delivery list](../packages/ui/src/files/file-artifact-pane.stories.tsx), compare quantities by column, then narrow the same pane. Each value keeps its field name. A zero quantity stays distinct from an empty field. [Wide reader](design-examples/file-table.png) · [Narrow reader](design-examples/file-table-narrow.png) · [Browser test](../tests/visual/file-table.spec.mjs)

A filtered view keeps the original coordinates. In the [workbook example](../packages/ui/src/files/file-artifact-pane.stories.tsx), find “latch”. Row 5 still reads as row 5. Search for a part that is absent, then switch sheets. The picker stays put, the old filter clears and a partial sheet says so. Pass the saved rows the person may read to `FileArtifactPane` or `FilePreview` through `worksheets`. The app owns access, extraction limits and the original download. Without saved values the viewer offers the original. [Filter a sheet](design-examples/worksheet-filter.png) · [Switch sheets](design-examples/worksheet-delivery.png)

### Make the consequence visible on return

When someone gives an address and creates a link, the question that survives the dialog is “Did they get an email?” Use **Create invite link** when the next step is copying. Say **No email was sent** by the result. Keep that fact with the pending invitation after the person closes the dialog. Use **Send invite** when the service actually requests delivery and show the outcome it reports. Copying, sending and joining each have their own evidence.

## Motion character

Keep the shell anchored and controls locally responsive. Panels emerge from triggers and artifacts expand from previews. Preserve content identity across containers. Settle without default bounce and keep routine work quiet.

| Intent | Role | Default timing |
| --- | --- | --- |
| Change a control's state | `--motion-control` | 150ms, `--ease-standard` |
| Open a picker or sheet | `--motion-surface` | 240ms, `--ease-entrance` |
| Dismiss it | `--motion-dismiss` | 90ms, `--ease-exit` |
| Move a streaming indicator | `--motion-stream` | 420ms, `--ease-expo` |
| Introduce an important result once | `--motion-arrive` | 600ms, `--ease-expo` |

These [durations and curves](../packages/brand/src/styles/tokens.css) describe motion after input. The control must respond before a transition finishes. Use linear travel for a light moving at steady speed along a wire.

| Sequence | Required behavior |
|---|---|
| Open artifact | Keep title/content together; expand from preview bounds after establishing destination layout. |
| Reverse halfway | Retarget current geometry and velocity; never restart or queue opposite intent. |
| Close or Back | Restore meaningful origin, focus and reading context; skip routine entrance choreography. |
| Phone navigation | Reveal anchored overlay/expansion, preserve page position and keep dismissal available. |
| Stream or complete | Render new text on arrival. Keep completed lines, keyboard focus and the reader's scroll position stable as chunks arrive. |

Consume Brand’s `--motion-control`, `--motion-surface`, `--motion-dismiss`, `--motion-stream` and `--motion-arrive` [roles](../packages/brand/src/styles/tokens.css). Prefer transform/opacity; justify layout animation with a trace. Never use `transition: all`, delay input, stagger actions or animate individual output tokens. Reduced motion removes spatial movement, blur, parallax, smooth scrolling and loops. State, focus and cancellation must work without animation-end events. Decorative loops stop during task work.

### Looping recordings

A looping recording, such as a terminal replay or a product clip, plays when it is on screen, loops, pauses when it leaves the screen, and shows its last frame under reduced motion. It has no visible play, pause or replay control. WCAG 2.2.2 asks for a pause control on movement longer than five seconds; accepting that trade on marketing pages is Drew's call.

## Interaction

Read elapsed-time thresholds from Brand’s `--interaction-*` roles; convert CSS time units explicitly. Reduced motion preserves these budgets.

| Measure | Rule |
|---|---|
| Local feedback | Aim for next frame; p95 must meet `--interaction-feedback-budget`. |
| Pending | Mark immediately; show contextual loading after `--interaction-pending-delay`, without resizing or minimum spinner duration. |
| Long work | At `--interaction-long-work-delay`, show observed phase or honest unknown and elapsed time. Offer available cancellation; otherwise explain that work cannot be cancelled and provide status/reconciliation. |
| Mutation | Target p95 committed acknowledgment within `--interaction-mutation-budget`; otherwise agree a workflow target and retain pending state. |
| Useful output | Freeze usefulness; measure request-to-useful-artifact and completion separately, including failures. |

Define applicable rest, hover, press, focus, unavailable, selected, pending, success, failure and invalid states. Keep labels visible, explain unavailable actions and preserve input on error. Dialogs own initial focus, Escape, containment and return.

Optimism requires reversibility, pending identity and rollback. Acknowledge external effects before success; reconcile ambiguous disconnects before retry. Stop responds immediately and stays pending until confirmed. Follow streams only at bottom; scrolling up suspends following and exposes new-output access. Reopening restores artifact, state, draft and reading context. Announce phases, not tokens; keep reasoning secondary.

## Principles and evidence

| Principle | Evidence |
|---|---|
| Put decisions first | One primary; returning users identify state and next action. |
| Show actual work | Claims trace to events or artifacts. |
| Preserve control | Disconnect/cancel/retry fixtures reconcile persisted state and effect counts. |
| Protect readers | Draft/run identity and reading anchors survive changes and return. |
| Share behavior | Imports, consumer stories and scoped drift findings. |
| Make hierarchy selective | Compare grouping, optical alignment, type, measure and planes with shipped references. |
| Respond to intent | Calibrated traces, consecutive samples and interruption checks. |
| Include every input | Keyboard, physical touch, screen reader, reflow, zoom and contrast checks. |
| Survive real content | Empty, long, large, slow and failed fixtures. |
| Spend motion deliberately | Purposeful continuity, immediate reversal and reduced-motion behavior. |

For major redesigns compare several materially different compositions or interaction models on the same real task, content and constraints. Change hierarchy, density or interaction emphasis, not only decoration. Critique the running product while performing the journey; use matched evidence to identify what to keep, change and verify, and repeat the affected path after revisions. Small fixes can reuse unaffected evidence without a new exploration exercise. Judge craft separately from task success, using [Apple’s fluid interfaces](https://developer.apple.com/videos/play/wwdc2018/803/) and shipped products. The product owner approves design direction. The [evidence contract](design-evidence-contract.md) owns measurement and study protocols. Which document owns which rule is in the [package boundary](brand-guidelines.md#which-document-owns-a-rule); the superseded briefs are in [history](history/).
