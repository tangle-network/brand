# What to check before a changed screen ships

For anyone who changed something a person sees or presses. Check what your change touched. The [design bible](design-bible.md) says what good looks like; this page says how to know you have it.

Use invented accounts and data. Put the pictures and recordings in the pull request, with the version you looked at. Say plainly what you did not check.

## Look at it

- On a wide screen and at 390 px, in light and dark, with the longest real title, with one item, with very many and with none.
- At 200% and 400% zoom, and at 320 px wide. The page never scrolls sideways. Code, tables and maps may scroll inside their own box, which the keyboard can reach.
- Rest, pointer over, pressed, keyboard focus, chosen, waiting, done, failed and switched off, for each control you changed.

A picture is enough for a change that does not move. Record anything that moves or answers a press.

## Speed

The limits are the `--interaction-*` values in [tokens.css](../packages/brand/src/styles/tokens.css).

- A press shows a change on the thing pressed within `--interaction-feedback-budget`, before any answer from the server. Measure from the input event to the first frame that shows it.
- Work that takes longer says it is under way, then how long it has taken. Never guess the time left.
- Measure on a named machine and browser, cold and warm apart. Give the middle value, the slow end (p95) and every dropped press. A slow request is a result, not a bad sample.

## Reading and recovery

- A draft, the scroll position and the selected item survive a refresh, going back, losing the connection and a failed action. The draft matches exactly.
- New output never moves someone who has scrolled up. Offer a way to the latest instead.
- The next thing to press stays where it was while the last one finishes. Clicking the same spot twice must not hit something else.
- Two files with the same name open as two different files, from the place that mentioned each.
- A failure can be read without opening anything, says what still holds, and offers another try only when that cannot do the work twice.

## Actions outside the app

Sending, paying, publishing and deleting are done when the other side confirms them, not when the button was pressed. Try pressing twice, cancelling late, and losing the connection just after accepting. Count what happened on the other side: a recording of the screen cannot show it.

## Everyone can use it

- Do the whole task with the keyboard alone, then by touch, then with a screen reader. Emulated touch is not touch.
- Focus goes into a dialog, stays there, and returns to what opened it. Escape closes it.
- Body text has 4.5:1 contrast and marks have 3:1, in both modes.
- With less motion asked for, before loading and while running, nothing slides, blurs or loops, and nothing is lost.

A program finds some of these faults. A person finds the rest.

## Say it works

"It works in production" needs a recording of the live product, without cuts, and the version it served. For anything sent or charged, it also needs the record from the other side.
