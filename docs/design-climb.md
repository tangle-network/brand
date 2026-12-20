# Run a design climb

A climb is a sequence of decisions. Build competing ways to do the same job, try each one, keep the strongest parts and rerun the job. The output is a working direction, a record of what changed the decision and one reusable lesson. For a local repair, reproduce the fault and run the affected part of the [review walk](#review-walk).

## Write the brief

Start with the latest owner corrections, earlier positive examples, the [visual grammar](design-bible.md#visual-grammar), the relevant [component anatomy](component-anatomy.md) and the actual consumer. Separate a direct instruction, a reaction to one treatment and an idea worth testing. A newer explicit correction takes priority over an earlier guess. Verify product facts at their source.

Copy this into the working review. Give every direction the same first block.

```text
Person and return visit —
Job in their words —
First useful result and the next decision —
Real fixture, data owner, units, missing values, allowed effects —
Baseline route, revision, installed packages and starting selection —
Journey from entry through action, correction, failure and return —
Required content, language, navigation, irreversible choices —
Owner words to keep / objections to answer / open tradeoff —
Devices, inputs, themes, motion, widths, time and spending authority —
Success observation, disqualifying fault and evidence to retain —

Direction name and assigned review slot —
One structural bet and what it removes —
First object, reading order and primary action —
What moves, what stays anchored and where the art stops —
What observation would cause us to drop this direction —
```

**Example.** A developer comparing one job in different sandboxes wants to see the task, choose a worker and open its patch. Start each candidate on the same recorded task. Switch to the slow worker, select another before the first resolves, open the actual changed lines, then return. Reject any stale output, missing prompt or displaced target. Compare a central ticket with a selectable wall, an editor with a worker rail and a result-first diff with a compact task above it. A new background alone does not make a fourth direction.

## Choose the field

- **New identity or whole site.** Keep the current product as a baseline and try ten distinct compositions if the budget permits. For the site exercise the starting objects were a continuous wire, an assembly line, a control room, a painting, a scoreboard, a workbench, a receipt, a spring-loaded machine, a blueprint and a film. Change the opening, sequence, dominant object and way to explore. Each direction must carry the job to completion, including shared navigation and the next page.
- **One product journey.** Start with three structural alternatives against the same baseline. Keep the task, data, copy constraints, interruption and return fixed. Cut breadth before cutting the working interaction. Record any reduction in scope.
- **One defect.** One before and one after suffice when the cause and intended behaviour are known. Reuse valid evidence for unchanged parts.

Give each candidate a branch, a fresh review slot and one source of truth for its data. Keep alternatives independent through the first review. Preserve the original for side-by-side comparison. Never count a polished mock with an inert control as a completed journey.

## Build and switch

Run the consumer's build in its own sandbox from a **pushed full commit**. Record the served revision, installed Brand version, fixture, starting state, browser and viewport. Capture the full page, then the actual section at reading size and a continuous clip from first input through the return. Check first paint before scripts settle, the first click, and the warm path.

### Website example

The website team supplies `box-preview.sh` and `publish.py` separately. Run this example in the website checkout after pushing the candidate branch. Use the directory of those two helpers as `PREVIEW_TOOLS`. Set `OUT` to a fresh round directory, `SLOT` to an assigned nonzero site slot, and `NAME` and `BET` to the title and one sentence. The publisher **replaces that slot and consumes the archive**. Only use it for your assigned preview. Keep a receipt and the shots before replacing a prior round. Coordinate writes to the shared index.

```bash
set -eu
: "${PREVIEW_TOOLS:?}" "${OUT:?}" "${SLOT:?}" "${NAME:?}" "${BET:?}"
case "$SLOT" in [1-9]|10) ;; *) exit 2 ;; esac
branch=$(git branch --show-current)
case "$branch" in ""|master|main) exit 2 ;; esac
sha=$(git rev-parse HEAD)
test "$(git ls-remote origin "refs/heads/$branch" | cut -f1)" = "$sha"
test ! -e "$OUT"
MERGE= "$PREVIEW_TOOLS/box-preview.sh" "$SLOT" "$sha" "$OUT" "/,/pricing/,/blog/"
test -s "$OUT/dist.tar.gz"
for route in home pricing blog
do
  for width in 1440 390
  do
    test -s "$OUT/shots/$route-$width.png"
  done
done
python3 "$PREVIEW_TOOLS/publish.py" "$SLOT" "$OUT/dist.tar.gz" \
  --name "$NAME" --line "$BET" --shot "$OUT/shots/home-1440.png"
base="http://localhost:$((4400 + SLOT))"
curl -fsS "$base/version.json" | python3 -c \
  'import json,sys
if json.load(sys.stdin)["revision"] != sys.argv[1]:
    raise SystemExit("wrong served revision")' "$sha"
```

Open each image and check the routes and HTTP statuses in `shots/manifest.json`. A completed build can return zero screenshots. If the browser lookup fails, check the image's installed browser path and rerun the screenshot step **in the same sandbox** against its running preview. The consumer's `scripts/preview-shots.mjs` also accepts `PREVIEW_WIDTHS=1440,1024,390`, `PREVIEW_SECTIONS` and `PREVIEW_VIDEO`. A temporary merge in the box can change both source and lockfile. Verify the actual pushed combination with the normal frozen install before handing it off.

Open `http://localhost:4400/`. Baseline slot 0 uses port 4321. Slots 1 through 10 use 4401 through 4410. Use `[` and `]` outside an editor to move between sites, `h` or × to hide the bar. Check the same path and fragment. The switcher drops the query and each port has separate storage. Reapply the agent, language, task, theme, scroll anchor and pricing inputs. Hide the bar before capturing. Use a direct URL for keyboard and text-entry checks.

For an app, use that repository's sandbox preview and a list of exact deep links. Switch between tabs on the same fixture. Keep the private build adapter, device instructions and access details with the product. Never inject the review bar into a shipped build.

## Critique the running work

In the ten-site exercise the first preview was due within 35 minutes. Each direction got at least two further passes. A pass means inspecting both widths, acting on an observation and checking the result. A prompt rewrite or a new screenshot of unchanged work is insufficient.

Write five specific objections from the running version. Borrow the owner's vocabulary, mark predictions as hypotheses and quote only words actually said. Pair every reaction with something the next reviewer can repeat.

| Owner's words | Inspect | Change and try again |
| --- | --- | --- |
| “I wanted to see what the task was.” | Switch to a different worker halfway down the page. | Keep the exact assignment beside its output. Ask what changed. |
| “it's just white on white.” | Follow the pulse across the brightest part of the route. | Separate core and casing, then repeat on paper and in a still. |
| “Columns shouldn't move” | Hold the pointer over a preset while changing disk size. | Reserve the widest value and the background bounds. Try the next click. |
| “The button controls every single pane” | Change Python in the middle and check the first pane. | Put language and Reset inside each editor. Copy both files. |
| “You're just showing me that it ran.” | Open the result from the agent card. | Show the actual patch or graded output, then verify the link and return. |

Record `route · state · width · observed fault · proposed cause · edit · repeated action · result · evidence`. Use the [lexicon](design-lexicon.md) to name the cause. Keep a defect separate from a preference. An author's enthusiasm or a model score cannot count as an owner pick.

## Borrow in round two

Choose three promising directions for a broad redesign. Keep the first versions intact. Write down what each does better than the rest **for this job** and what to leave behind. Borrow one identifiable idea at a time, predict the benefit, then compare against the original under the same inputs.

| Keep | Borrow | Leave behind | Disprove it by |
| --- | --- | --- | --- |
| The receipt's editable total | The control room's worker selection and the painting's quiet workbench | An agent count as the billing unit | Changing machine and disk on the phone and comparing every provider |
| The painting's connected rooms | A crisp central ticket and the short route to a live example | A busy wall behind logos | Reading the actual prompt and tracing every endpoint at the narrow crop |
| The control room's selectable workers | The task-specific miniature and the receipt's consequence | The whole diagram as the opening | Switching twice before the terminal settles, then opening the file |

Rebuild, record and compare again. If new benchmark data arrives, keep the layout fixed while checking the claim, then change the layout only as the new evidence requires. Retain losses and ties. Stop when the job works, the important objections have a verified answer and the remaining difference is a taste decision, or record the outstanding failure at the time limit.

## Review walk

Use the [evidence contract](design-evidence-contract.md) for methods and thresholds. For each line record **PASS**, **FAIL**, **UNCHECKED** or **NOT APPLICABLE** with scope, reason and a link or timestamp. Mark the unperformed part separately. A screenshot cannot establish runtime behaviour.

- [ ] **Match.** Verify the served SHA and fixture. Open the same route and state at 1440, 1024 and 390. Include the widths just before and after a layout change.
- [ ] **Orient.** Cover the headline, then the art. Find the task, one primary action, a useful result and who can act on it. Cut repeated labels, captions about the process and words that narrate the picture.
- [ ] **Inspect.** View at reading size in both modes. Trace text edges, baseline, control heights, tonal steps and focus. Check mark accuracy, silhouettes, limbs, crop, quiet space, wire endpoints and pulse visibility. Switch jobs and check that exactly one matching sprite replaces the previous one. Hide decorative layers.
- [ ] **Operate.** Start cold. Use the first control immediately. Repeat quickly during loading. Catch stale work, a dead click, movement of the next target or a late response. Use the [latency protocol](design-evidence-contract.md#latency-protocol) for speed claims.
- [ ] **Verify.** Pick one number or claim. Follow it to the data and reproduce it. Try a different disk, a missing grade or an unfavourable comparison. Copy and run the actual example. Open the changed artifact.
- [ ] **Recover.** Check empty, long, unavailable, slow, failed, interrupted and completed cases. Move away during output. Stop, reopen and find the same item, draft, focus and reading position. Verify external effects exactly once.
- [ ] **Include.** Use keyboard alone, touch, a real screen reader, browser zoom and narrow reflow. Enable reduced motion before load and during motion. Follow the [accessibility coverage](design-evidence-contract.md#accessibility-and-content-coverage).
- [ ] **Compare.** Keep matched stills, the uninterrupted flow, failed cases, the fixes and a repeat on the actual consumer. Check routes beyond the hero. After an authorised release, verify the served revision and repeat the changed journey.

## Teach the next designer

Turn one failure into an example that travels. Keep the task, the smallest counterexample, the underlying cause, the component that owns the fix and a check that would catch a recurrence. A note such as “make it feel stable” leaves the cause open. “The next card moved on the second click because the reserve string generated no line boxes” points to [a specific repair](component-anatomy.md#a-prompt-that-holds-its-place).

Try the lesson on a small assignment. Before looking, define the checks and what counts as a miss. Give the identical brief and fixture to fresh sessions of the same model, one with the relevant guide and one without. Keep the first valid answers. Render both, use the same actions and save every miss. If a second pass is allowed, give each designer its own captures and measurements and score that pass separately. A successful reproduction shows the lesson can be followed on that task. Check a different task before claiming transfer. For a question of taste, hide the labels and ask the owner.

## Hand the owner a decision

Show the strongest two working alternatives in a neutral order on the same task. State which you recommend, the observed reason, the cost of the tradeoff and what evidence would change your mind. Ask which opening, emphasis or level of illustration should carry forward, what to retain from the other, and where that decision applies. A useful answer can be “keep the workbench in the app and the painted room on the site.”

Fix a broken route, inaccurate comparison, clipped control or inaccessible state directly. Keep approval for positioning, consequential actions and the final creative direction with the owner. Record the actual choice, rejected alternative, date, scope and example. Promote the reusable rule to its [owner](brand-guidelines.md#which-document-owns-a-rule), link a counterexample, and try it on a different task before treating it as a general preference.
