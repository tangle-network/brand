# Tangle design

For anyone who designs or builds something with Tangle's name on it: a page, an app, a chart, a post.
It says how to decide. Exact values live in the [token files](#where-values-and-parts-live).

## What a page is for

People hand work to agents and come back to it. The home of an app where they do that answers three questions, in this order:

1. **What do I need to settle?** Only what is stuck without them. An unfinished draft is not.
2. **What is being made?**
3. **Who has it now?**

A page on the site says what the product does, then shows it being used. A feed opens on what other people made.

Test any page twice. Cover the words: can you still tell what is being made? Then read only the words: do you know what to do next? If either fails, change the page before you polish it.

## What makes it ours

### The work is the picture

Show the release form, the letter, the table with the changed column, the engine cut open. An icon on a card says a thing exists. The thing itself says how it is going.

![Six running jobs, each shown by its own live screen](design-bible/work-is-the-picture.webp)

A running computer with no screen can show a live reading from the machine itself, such as its processor. If there is nothing at all to show, make it a row with a name and a sentence. A wall of blank cards looks as if nothing is happening.

### One frame, with a tab

Work sits in a thick rounded frame. A tab hangs from its lower edge and holds who has it, what is going on, and the button for what comes next. One shape does this on the site and in every app, so a person learns it once.

![A renamed column waiting for an answer, in its app's green, and a desktop a person is driving, in Tangle's violet](design-bible/frame.webp)

The words, the logo and the button carry the meaning. Colour only helps: the quiet frames look almost the same.

### An app lends its own colour

Slack work is Slack purple, WhatsApp is green, a GitHub problem is dark like GitHub. People already know those colours, so they find their item before they read. Tangle's own colours stay for what is Tangle's.

### What needs a person comes first, and is settled there

| Wrong | Right |
|---|---|
| ![Amber around the group, the steps and the bars](design-bible/needs-you-wrong.webp) | ![One strong frame on the most urgent item, a small hand on the others](design-bible/needs-you-right.webp) |
| Amber on the group, the steps and the bars. Everything shouts, so nothing is urgent. | One strong frame, on the most urgent item, which stands first. The rest are pale, with a small hand, a sentence and a button. |

### The map is the workflow

A workflow opens on its map. So does a run, in the same place, so setting up and watching are one picture. Press a step to see what it made and what it was told, and to change it. Press the plus on a line to add something there.

![A map with a way back, two conditions and each step's own result](design-bible/map.webp)

It is a real graph, with steps side by side, joins, conditions, a way out when something fails, and loops with a limit. Draw nothing the engine cannot run. A large map scrolls or folds; it never shrinks its words to fit. A line touches both things it joins, and turns violet once work has gone along it.

### The page around the work is quiet

White or near-black, one wash of violet-grey, hairlines, dark ink, and one violet for every button, switch and link. No gradients, glow, texture, painted scenery or decorative cards. Colour cannot do its jobs on a page that is already colourful. Art is welcome where it is the subject: a poster, a launch, a post.

## Decisions you will make

### What comes first

In an app: what needs you, then what is working, then what finished, then what is off. Inside one piece of work: the picture or map, then its parts, then the history.

The page's own action, such as New, is violet and sits at the top right. A question may have one violet answer of its own. Never put two violet buttons in one row.

Ask how it looks with three hundred agents. Put the urgent few on top, group the rest, and give people a way to find one.

Say nothing about what is normal or switched off. A sandbox with no desktop has no desktop pane, no greyed tab and no note.

### Size and space

Four sizes cover nearly every app screen: 16 px for reading, 15 for the second line and for controls, 18 for a small heading, 22 for a section or the page. A single number may be larger when it is the reason the page exists, like a balance.

Nothing is smaller than 15 px, in a map and a chart too. Only a screen shown small, as a picture, may hold smaller text. If people ask for bigger or smaller text, change the shared size, never one page.

Use space to group: little inside a group, a lot between groups. A list is rows with hairlines, straight on the page. Never put a card inside a card.

A chat uses the full height of the window. Its name lies on the conversation, in one line. Sidebar rows are at most two lines, one strong and one quiet; the full title appears when you point at it.

Controls in one row share one height, and logos and words in a picker are as large as those around it. Search is a filled field with no border; a field in a form has one.

### Colour

| Colour | It says | Where |
|---|---|---|
| Violet `--btn-primary-bg`, words `--accent-text` | Tangle's own: something to press, what is chosen, work under way, or that you are driving | Buttons, links, a chosen option, the ring on a step at work, the frame while you have control |
| Lavender `--pc-agent`, grey `--pc-idle` | An agent has it; nobody has it | Quiet frames |
| An app's own, from `appColor("slack")` | This is about that app | Its step, its item, the frame when that item is the urgent one |
| Ink `--hsl-foreground` | A person | The hand, the bar of a run that waits for someone, the ring on a chosen picture |
| Pale yellow `#ffedb8`, dark `#5a4510` | Look exactly here | The cell or the line, inside the work, like a highlighter |
| Red `--surface-danger-text` | Refused or failed | The words and lines of the failure itself |
| Green `--surface-success-text` | Added or passed | Ticks and added lines. Finished work is not painted green |

At most one strong frame on a screen, because only one thing is most urgent. A frame in an app's colour has that app's logo on it or beside it, and a violet one says on its tab that you have control. Red and green as a state are never a frame.

An app's colour comes from the shared list of apps: the one official colour people know it by, the same in light and dark. Never mix your own. When the app has no colour, or its colour is red, or no app is involved, the frame stays quiet. A red frame around a question looks like a failure. The logo or a plain icon, the hand and its place at the top do the work.

Beside every colour stands a word, a logo or a shape that says the same. A coloured ring replaces the edge of the thing it marks, with no strip between them.

### Showing what is chosen

A choice must be plain at arm's length:

![A dark ring on a picture, a violet outline on an option, a grey fill on a row, a dark line under a tab](design-bible/chosen-right.webp)

A dark ring for a picture, a step or a bar. A violet outline with a pale fill for an option. A pale fill and heavier text for a row. A dark line and heavier text for a tab. Coloured text alone is not enough:

![Small is chosen, shown only by purple text](design-bible/chosen-wrong.webp)

A violet ring that moves means an agent is working. A word or a small spinner says so too.

If choices change something, show it change. Options beside a code example rewrite the code. A drawing with options starts with a few of them on. A choice only one agent supports switches to that agent instead of refusing.

### While work runs

Show the real screen when there is one: the terminal, the browser, the page being written.

When there is none, you may stage it: a drawing that gains a part for each part built, rooms that agents walk between.

<img src="design-bible/staged.webp" width="460" alt="A scheduling library drawn as a dial while it is written: each ring is a part, each green block a passing test">

Every name, number and file in a scene comes from the run, and someone other than its author checks that each sentence is true. It is plainly a drawing, never a copy of a screenshot. Pressing anything opens the real step. It stands still while the agent does.

An example may be made up when nobody could take it for Tangle's own speed, price, benchmark or customer. Those are always real, also when the real one is less impressive.

### When a person is needed

Show the thing itself, large, with the evidence. Put the question on the tab, and the answers beside it as buttons, so nobody has to open another page to decide.

The same small hand, in ink, marks what waits for a person, and the words beside it say what is wanted. In a list, each waiting row has the hand and its button. Where the chosen item opens beside the list, the heading has the hand and the frame has the answers.

Say what each answer does and what happens with none: "Nothing is sent without your answer."

Never cut off the question. This one hides what the person is agreeing to:

![A question cut off before its end](design-bible/question-cut.webp)

Let it run to a second or third line, and move the button below it.

Once answered, the item leaves the list and the work goes on in the same place.

### Charts

Draw a chart where it changes what someone does. A strip of past runs in a row shows the day a job got slow. A big number in a box does not.

Ordinary bars are pale. Strong colour marks the odd one: violet for the run in progress, ink for one still waiting on you, an empty outline for one that stopped. Never paint every past failure amber or red. A strip should be calm on an ordinary day.

One question to a chart, the unit on the axis, the name beside the colour. When runs vary, show the spread. Leave a gap where there is no data.

### Motion

Motion says that something is happening, and where. Text appears as it is written. A message leaves one agent, travels, and lands on another. Give things a little weight, and let them settle.

If nothing happened, nothing moves. Demonstrations start when they come into view and repeat without a play button. A recording someone wants to study gets a single control for going back and forth.

Everything answers a press at once, even when the result takes a while. For people who ask for less motion it all holds still, and the page still makes sense.

### Words

Every word earns its place. If the picture says it, delete it. Say what happened or what to do, in the words you would use to a colleague.

| Instead of | Write |
|---|---|
| Integration error. Action required. | GitHub won't let Tangle write |
| Confirm | Use it and email 11 councils |
| Something went wrong | The host didn't answer, so the old rules are still in force. |
| Illustration, Sample data, Status: OK | Nothing |

No small label above a heading, no pill around a state, no codes a person has to learn. A group's heading may carry its count, as in "Working 4". Anywhere else a count belongs only where the number is the news. Code and keys are in the code typeface; nothing else is.

The [copy bible](copy-bible.md) has the voice and the product words. The [post bible](post-bible.md) covers posts.

### Phone

<img src="design-bible/phone.webp" width="620" alt="One question at phone width, on Home and in its workflow">

A phone gets the same order and the same work, not less of it. The frame fills the width and its tab becomes a bar along the bottom. A map runs down the page. Tables keep the columns that matter and drop the rest. Everything you can press is at least 44 px tall. The page never scrolls sideways; a wide thing inside it may.

### Dark

![Home in dark](design-bible/dark.webp)

Dark is a design of its own, and both must be good. The page is the darkest thing. Each layer on it is lighter, and a field is lighter than what holds it. If two layers look alike, move them apart instead of outlining them. The site is light, and apps follow the person's setting.

Turn quiet frames down to a deep shade, so the work inside stays the brightest thing. The one strong frame keeps its colour. Check logos last: black marks vanish.

## Making it one product

**Use the part that exists.** If it does not fit, change it where it lives, for everyone. If you make a better one, delete the old one in the same change.

**A new page goes inside the app that is there.** It keeps the sidebar, the header and the account menu as they are.

**The site shows the product.** Pages use the product's own message box, map, frame and logos. When a drawing on the site is better than the product, the product is what needs changing.

**The message box says who and where.** It names the agent or place you are talking to, with the path written in it.

**The official logo file.** Never type "Tangle" beside the knot, and never redraw another company's mark. A step or a tab run by Claude or Codex shows that logo. An agent your team made and named has a generated face, `Identicon`. People have their photo.

**Keep what people were doing.** Drafts, scroll and the selected step survive a refresh, a return and a failure. When someone comes back, the page says what finished, what stopped and what needs them since they left.

**Everyone can use it.** Text and marks can be read against what is behind them, the keyboard reaches everything, and its focus ring always shows.

**A small request gets a small change.** Try rival designs for a new page. For a fix, change what was asked and look at it on a phone, in dark, with the longest real title and with nothing in it.

## Where values and parts live

| You need | Look in |
|---|---|
| Colours, light and dark | [tokens.css](../packages/brand/src/styles/tokens.css), generated from the [palette](../packages/brand/scripts/palette-template.css); import `@tangle-network/brand/styles` |
| Text sizes, space, corners, control heights | [foundation.css](../packages/brand/src/styles/foundation.css); import `@tangle-network/brand/styles/foundation.css` after the colours |
| Layers, hover, focus | [Surfaces and states](surfaces-and-states.md) |
| The app around a page | `SidebarLayout` from `@tangle-network/sandbox-ui/dashboard`. For a chat app, `AgentWorkspaceLayout` from `@tangle-network/agent-app/workspace-react` with `ChatSidebar` from `@tangle-network/ui/chat` |
| The frame and its tab | `ComputerFrame` and `ControlTab` from `@tangle-network/ui/computer`. Do not restyle the tab |
| An app's logo and colour | `IntegrationMark` and `appColor` from `@tangle-network/ui/primitives`, with the [list of colours and their sources](../packages/ui/src/product-marks/SOURCES.md#app-colours) |
| The hand that marks what waits for a person | `NeedsYou` from `@tangle-network/ui/primitives`, beside the heading and on each waiting row |
| A workflow drawn as a graph | `WorkflowGraphLazy` from `@tangle-network/sandbox-ui/workflows` |
| Which package owns any other part | [The ownership table](brand-guidelines.md#package-boundary) |

### Where the shared parts are behind

They do not follow these rules yet. Fix the part, then delete its row.

| Rule | Today | Until then |
|---|---|---|
| 15 px floor | Without `foundation.css`, controls have 12 and 14 px text and a chat has 18 | Load `foundation.css` |
| An app's colour, or a quiet frame | `ComputerFrame` takes no app, and is amber for anything that waits | Colour the item's row and logo with `appColor`; keep the frame quiet |
| The question is never cut off | The tab holds three lines | Put a longer question inside the frame |
| A violet outline on an option, a dark line under a tab | `SegmentedControl` colours the word; the shared tab's line is violet | Change the shared part first |
| The staged scene, a map with results and a plus on each line | Prototypes only | The real screen; `WorkflowGraphLazy` |
