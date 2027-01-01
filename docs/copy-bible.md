# Tangle copy bible

The reader is a developer who has never heard of Tangle, deciding in five seconds whether this does their job. Every heading, subline, button, meta description and example comment on tangle.tools, in the docs and in launches passes one test: **would that developer care?** If the line is about us (our process, our proof, our effort, our architecture) and not about what they get, it fails.

This guide owns every rule about words: voice, headlines, product UI words, vocabulary, rivals, chart labels and rejected lines. The [post guide](post-bible.md) covers posts. [`@tangle-network/agent-app/copy-quality`](https://github.com/tangle-network/agent-app/tree/main/src/copy-quality) is the enforced word list: it scores a draft before a person reads it.

## How the best pages in our market write

Home pages fetched 2026-11-02. Copy the shape, not the words.

| Page | Headline | Why it works |
|---|---|---|
| E2B | Every agent gets a machine | The reader's agent is the subject; the thing is concrete. |
| E2B | You ship the agent. We run the infrastructure. Our cloud or yours. | Division of labor in three short sentences. |
| Fly.io | Launch computers for agents, code sandboxes, and your next app. | Verb, then three nouns the reader owns. |
| Fly.io | Pay only for the seconds they run. | A billing fact a human checks. |
| Browserbase | Give your agents access to the whole web. | One capability, the reader's agents. |
| Cloudflare Workers | Deploy serverless functions globally in seconds | Verb, object, where, how fast. |
| Northflank | Run agents and everything they build. | Verb plus the outcome. |
| Modal | Create over a million Sandboxes in under a minute | A number, a unit, a verb. |

Shapes to never copy from the same market are in [Rejected lines](#rejected-lines).

## Headline patterns

1. **Say what it is, plainly.** "A computer for every agent." The next sentence can show what the agent does there.
2. **Verb + what you get.** "Run any coding agent. On any cloud." One command at most; two or three in a row shout at the reader.
3. **The reader's noun first.** "Every coding agent, installed." "Every agent gets a machine."
4. **A fact with a number.** "Pay only for the seconds they run." Only with today's measurement.
5. **Division of labor.** "You ship the agent. We run the machine."

A subline exists only to add a fact the headline lacks. If it restates, delete it.

## Voice

- Nouns developers already use: coding agent, sandbox, key, bill, file, command, snapshot. Not primitive, substrate, surface, tile, tooling.
- **Harness.** Marketing headlines and body copy say "coding agent". Product controls and benchmark pages may say "harness" where the reader picks or compares one, such as a harness picker or a benchmark's harness column.
- Sentence case. One claim per sentence. Verbs over adjectives. No adjective you cannot measure.
- A heading may say what Tangle does. It is never about our proof: "Ran on production", "built with", "powered by", "proof over positioning" do not appear.
- Counts are not quality. Thirty-five examples is a number in a table; the page shows the examples.
- No labels above headings. No slogan a competitor could paste onto their page.
- Meta descriptions say what the page gives in one sentence, in the reader's nouns.

## Charts and benchmark pages

Name the task where the reader compares results. Keep the prompt within reach. Lead with the finding the data supports. Group the measures someone needs to check it. The [design bible](design-bible.md#charts) says when to draw one.

- Put the unit and direction in the axis or column name, such as “Time to first reply (ms)”. Cut subtitles, method captions, run IDs, commits and “lower is better” badges.
- The title names the thing in the reader's nouns: "Lifecycle, base image", "First reply, from create".
- Draw the uncertainty on the chart. A latency row is a p50 dot, a p95 diamond and each one's 95% confidence band, with p50, p95 and n lined up at the row's end.
- Call it a benchmark only with at least three independent runs of each task for every entrant, under the same conditions. Count runs as `n`, never turns or rounds.
- Bars start at zero. No submission, no valid grade and a tie are three different results; show which.
- A score board is columns: model and harness across, score up, a confidence whisker on each.
- Hover, focus and tap reveal the same detail. Keep the value and unit together. Let a long title wrap inside the viewport.
- One row per entrant. A second run is history, not a second row.
- One chart per measure. Offer the underlying values in an accessible view without printing a second copy of the figure beside it.
- A printed rate comes from the record that states it. If a run failed a check, the row says so. Nothing partial goes up: every cell shown ran to completion with a valid grade.
- Every chart comes from [`@tangle-network/charts`](https://github.com/tangle-network/charts), rendered with `{ presentation: "panel" }` in a grid. Never hand-roll one in a page.

## Sources, dates and method

A marketing page carries no source, date, version, method or "recorded on production" caption, and a component carries no date, clock or provenance header. Every number on the page is real; its source lives in the run records, the code and the benchmark pages. The one exception is a research-result page, where the citations are the point.

## Lead with our best case

Pages, posts, letters, films and READMEs lead with what the reader gets from Tangle, and say it loudly. Every sentence gives a reason to choose us or the proof of one; leave out a line that does neither. When writing a page shows that something is missing, open a product issue the same day and fix the product. Never state a false fact or number, about us or a rival. A number belongs to its own test: never widen it, and never claim a test that was not run. What a reader needs in order not to be harmed stays. On benchmark, comparison and research pages and in posts, what a number rests on stays too: the sample, the dates, the models. A limit a customer must know before they pay or lose data stands in the docs, as a setting with its value.

## Rivals

Name each provider and show its logo. Compare the same workload, CPU class and count, memory, sandbox disk, durable storage and period. Pick the providers our buyers ask about, say how many there are, and never call the list complete or us the cheapest. A row stays whatever its price. Never recommend a rival or explain its plan in a footnote. Keep dated rate sources with the calculation. Put the choices on the face of the price, work out every row from the same inputs in one update, and keep the columns still while digits change.

Count and price **sandboxes**. Several coding agents can use one sandbox. Use dollars with a unit and enough precision to distinguish small hourly rates. Lead a pricing page with plans, what each includes and the cost of the reader's configuration. Cut countdowns of how many hours a top-up might buy. The one exception stands beside a pay button: say what the amount buys as “up to” a number of hours, and name what else comes out of it.

## Product UI words

<a name="product-language"></a>

Name the action and its object: "Create a sandbox", "Copy file", "See plans". "Save draft" and "Approve and send" describe different effects. A task is the intended work, a run is one execution, and an artifact is the output a reader can open. An approval records a decision. Show a pending state until the operation confirms its result.

| State | What to show |
| --- | --- |
| Empty | Name what is missing. Offer a first action when the reader can take it, such as "Create snapshot". |
| Loading or disabled | Say what is pending or which input is required. Keep the control's name stable. |
| Error | Name the failed action and offer a retry when it is safe. Keep a draft or uploaded file available if it can be recovered. |
| Confirmation | Say which object changes and what the confirming button does. Use the same verb as the trigger. |

Cut taglines, helper text and secondary labels; if a screen needs them to make sense, fix the layout. Control labels stay visible. Each product names its own domain objects and writes its own confirmation text; which package owns which control is in the [package boundary](brand-guidelines.md#package-boundary).

## Code comments in public examples

One line, under 90 characters, saying what the code cannot: a fact about the platform the reader would otherwise have to test. Never what something does not do; a limitation is an issue, not a comment. If the code already says it, no comment.

```diff
- // The Daytona adapter runs this command in the sandbox and nothing else: it
- // does not install claude-code, read the profile's harness or report cost. The
- // snapshot needs the claude CLI installed and logged in.
+ // Daytona runs the command; the snapshot must have claude installed and logged in.
```

## Rejected lines

The running list of rejected lines and shapes. Add a row when a line is rejected; never reuse one.

| Rejected | Write instead | Why |
|---|---|---|
| Close the laptop. It keeps working. | A computer for every agent. | A plain line saying what it is beats a poetic promise. |
| Give each agent its own machine. | A computer for every agent. | The home page keeps this headline. |
| Every example ran on production. | A computer for every agent. | The reader can picture where their code will run; our proof is not their reason. |
| Recorded on production, Dec 14 · All timings, with p95 (captions under a product picture) | No caption. | A caption about our method reads as hedging and makes a page a lab report. |
| Production test · Rate card · a date or a clock on a component | No header. | Over-labelling makes a component worse. |
| E2B hobby is 2 vCPU and 4 GB RAM. (a footnote) | Put the machine and storage controls above the amounts. | Readers can change the comparison themselves. |
| Pick E2B when you want… | Leave it out. | Our page never sends a buyer to a rival. |
| Pick a job. Copy the file. Run it. | A computer for every agent. It can edit your repo and run the tests. You get a patch to review. | The subline names the work and what the developer gets back. |
| Run any harness. On any cloud. | Run any coding agent. On any cloud. | Marketing says "coding agent"; "harness" is for product controls and benchmarks. |
| Installed in every sandbox, keys set. Click one to start it. (under "Every coding agent, installed.") | Click one to start it in a new sandbox. | The subline restated the heading. |
| One SDK. | Run any coding agent. | A slogan any SDK could use. |
| Run agents on the harnesses you already use, on any cloud: Claude Code, Codex, OpenCode and more, each in its own sandbox on Tangle. | Claude Code, Codex, OpenCode and more, each in its own sandbox, on any cloud. | Shorter, in the reader's nouns. |
| Your AI Agent Accelerator (Runloop) | A verb and the reader's noun. | Says nothing. |
| Secure and Elastic Infrastructure for Running Your AI-Generated Code (Daytona) | One fact the reader checks. | An adjective stack. |
| Start Small. Scale Fast. (Replit) | A line only Tangle could say. | Any product could say it. |
| Agentic Infrastructure (Vercel) | Say what it does. | A category label as a headline. |
| An empty question in a box or at the end of a page, such as "What would you change?" | Say what to write: "Describe the change…" | The reader should see what to write, not guess. |
