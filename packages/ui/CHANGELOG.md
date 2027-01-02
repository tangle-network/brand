## 12.0.77

### Patch Changes

- e27af07: The ring between the logos in `ChatComposer` takes the colour of the button while it is hovered or open. It stood out as a lighter outline before.
- fc2651b: A host's own button in the two-row `ChatComposer`, such as dictation, is as tall as the buttons beside it on a phone too. With smaller words it stayed at 48px next to 44px.
- 8831e2d: The two-row `ChatComposer` follows the size of its words. Its lines, buttons, icons, logos and spacing were fixed for 20px words, so a host with smaller `--type-composer` text got large controls around small words. They now keep the same proportions at every size. Buttons stay at least 44px for touch and on narrow screens. At 20px only the plus moves, 5px to the left, so that it stands under the first letter.
  
  A host's own `editor` in the two-row composer now has the same padding as the plain field: 10px at the sides and none above or below with 20px words. That box is 12px lower than before.
- 05b9cb2: Dialogs, sheets, popovers and tooltips move on the package's own spring, with the same formula as before, and `motion` is no longer a dependency. Where only these surfaces brought `motion` into an app's file, that file can be about 37 KB smaller after packing.

## 12.0.76

### Patch Changes

- 0900656: Name `@types/react`, and for UI also `@types/react-dom`, as optional peers. With an installer that links only what a package names, such as pnpm with its global virtual store, props keep their types and event handlers are no longer an implicit `any`.

## 12.0.75

### Patch Changes

- 6121bb2: The chat composer paints its fill over the panel it sits on. An app that loads `@tangle-network/brand/styles/foundation.css` gets a dark composer that stands out from the chat panel and keeps its ring; before, the two were almost the same colour. Foundation no longer styles `[data-testid="composer-card"]`. An app that added its own fill for this can remove it. A composer that sits on something other than the chat panel should set `--chat-panel` to that colour.
- 0caa782: A note the app writes into a chat (`TextPart.synthetic`) no longer starts with the words "Application note", on screen or in a screen reader. It is still a note with a dashed border, outside every speaker's bubble. Code that finds these notes by that name should use `role="note"` or `[data-synthetic-text]`.
- ea8b40d: The count on the button that opens the chat drawer grows with the type scale of its page (`--sheet-type`), like the rest of the sidebar. At the normal scale nothing changes.
- e170dde: A reasoning row in a transcript now has the same fill as the tool rows around it, so in dark mode it no longer looks sunk in a side panel or a dialog. It shows a light bulb; the picture icon stands for image files only. An app with its own `[data-work-sprite]` rules must add one for `bulb`, or remove its copy and use the one in Brand; without it, the row shows a blank page icon. `--transcript-thinking-surface` still sets another colour.

## 12.0.74

### Patch Changes

- 058d579: Two options for a phone, both off unless an app asks. `ChatComposer oneRowWhileEmpty` keeps a two-row composer at one row while it is empty and nobody uses it; a press on the words opens it. `ChatSidebar phoneWaiting` puts the number of things that wait on the button that opens the drawer, and says it in words to a screen reader.

## 12.0.73

### Patch Changes

- 463f4bc: A file opened from words an app found in it, with no line, opens on its page and no longer on its source.

## 12.0.72

### Patch Changes

- 33c7392: Logos that were too dark to see on a dark page show there in the text colour: Fireworks, Qwen, Cohere, DeepInfra, Datadog and Trello. On a light page they keep their own colours.
- 85cf366: In a list of models, the name of the plan that pays takes a second line before it is cut. On a phone the line under a model does too.

## 12.0.71

### Patch Changes

- f6aa0c9: An app can hand the file browser what only it can do: a choice of whose files these are (`picker`), a line under the tree (`foot`), folders read when they are opened (`notes`, `onFolder`), a reader that fetches the file itself (`alone`), a source's own search inside its files (`search`), who wrote a file, to find it by (`by`), and nothing open (`path={null}`).

## 12.0.70

### Patch Changes

- 005374a: Text and code files open again in the file browser. 12.0.69 left out an import that their Find button needs.

## 12.0.69

### Patch Changes

- 998c6b7: A file's reader is fetched together with the file, and code says "Opening" until its first line stands. On a phone a short file name is whole beside every button: finding, copying and downloading move into the menu of the views when the name needs their room.

## 12.0.68

### Patch Changes

- 7b40c7d: The file browser always takes the whole width of the place it is put in, also in a row or a grid.

## 12.0.67

### Patch Changes

- a7d850f: `ChatSidebar` takes `framed`: Disco's sidebar, with the page as one rounded sheet on its plane. It has one text size, one column for icons and faces, no edge line and no scrollbar, and a list that goes on under the edge fades into it. Folding it moves only its edge, and `mark` stands on the button that opens it again. An app that leaves `framed` out looks as before. New `SettingsPage`, `SettingsPanel` and `SettingsLink` draw an app's settings as one column of soft panels, with a page for each subject.
- 9e67df3: The file browser puts the open file's name before its buttons. Where the name would be cut, the ways to see the file fold into one menu; where there is room they stay in the bar. A reader puts its rarer buttons, such as a table of contents, in the bar with `FileAction`, and they fold with the views. The file list cuts a long name in its middle, as every other place does, and a cut name is measured again when its font arrives.

## 12.0.66

### Patch Changes

- ea7b6e1: A date, a long number or a bold heading in a table file is no longer cut while the table has room. Columns are measured with the letters the table draws, and one that would be cut gets the free width first. A table also follows when the room for it changes.

## 12.0.65

### Patch Changes

- edce4fd: Pointing at a secondary button always moves it one step from its own fill: lighter on dark, darker on light, on any surface. It no longer takes the colour of a selected row, which an app can set to a solid one.
- ac97f51: `FileName` is exported from `@tangle-network/ui/files`: a file's name in whatever room it has, in any type. It cuts whole letters, always shows dots where some are missing, keeps the end that tells two files apart, and gives up the folder first. Tabs and the file browser use it.
- 72468fb: With `listAbove`, the list keeps the switch between files and changes, and the way back to the overview.
- 47b7973: Pointing at an underline tab makes its word stronger and no longer draws a square grey block behind it, in `Tabs` and in the `tabs` style of `SegmentedControl`. A web search result colours its title in the same way, and a row of `FileTree` keeps the corners every row has. Tabs with a filled shape and the ring for the keyboard stay as they are.
- 614dbfe: Typing in a list of agents, models or programs always reaches the app through `onQuery`, so an app can look for more models on its server: in `ChoicePanel` also from the search over every list, its first letter included. An empty search says that the field was cleared, or that the list opened again. A short list with a choice that only a search shows has a search field.
- 8e040fa: A switch that is off is a filled grey track with a light knob, without a ring around it. The knob clears 3:1 against its track in every theme, and shows in forced colours.

## 12.0.64

### Patch Changes

- 9f3d0d1: A list of models keeps an app's own groups in the order the app gives them, also when none of a group's models can be used. A choice with `paidBy`, such as "Your plan", says so in the price's place and shows no price.
- 7a783c3: `ChoicePanel` chooses the agent, the model, its program and how hard it thinks in one small panel over the message box, or a sheet on a phone that stays above the keyboard. `ChoiceField` and `ThinkingLine` are the same row and the same line in a form. Every list of agents, models or programs is `ChoiceList`: a large logo, the name, one line that differs from row to row, and the price. A price can be two numbers, `{ in, out }`. The one in use leads its group, and a search puts names that start with what was typed first. `ComposerControls` and the pickers it holds stay until the apps have moved.

## 12.0.63

### Patch Changes

- bf108c3: You.com and Freepi show their own logos wherever a provider is listed.
- 913dab2: `FileBrowser` takes `listAbove`: in a narrow column the list stands above the open file, and one button folds it away. Without it a narrow browser shows one of the two at a time, as before. With no file chosen, a finished page in a folder of its own, such as `page/index.html`, opens before the README.
- 0a272ce: `ServerDataTable` takes `total={null}` while the count is still being read. The rows show at once as "1–25", Next works as long as the page is full, and "of 1,204" joins later without moving anything. A page past the end says so and leads back. On a phone every table keeps both page turns on the screen, also with ten pages or more.

## 12.0.62

### Patch Changes

- 3b53d43: A step still to come reads "Not started" with a dashed circle, and a step a run passed over reads "Skipped" with its own mark, instead of "Unknown". Neither counts as open work, and "Waiting" stays for work held up by a time or an event. A task list names a skipped task "Skipped" instead of "Cancelled".

## 12.0.61

### Patch Changes

- 8a73cb6: Every open file in the file browser can be downloaded, and one that is text can be copied whole. Both stand behind one button in the bar, and in the More menu where the bar is narrow. A `FileBrowser` whose `actions` had a download of its own no longer needs it. `FileView` has them with `take`.
  
  A short table fits a phone: its columns are as wide as what is in them. Films and sounds have an icon. The keyboard stays in the browser when its list opens or closes on a phone.
- e50a3ab: `FileBrowserTree` takes `notes`: a word or two beside a name, such as "In part" for a file or "Reading" for a folder that is read when it is opened.

## 12.0.60

### Patch Changes

- b82c441: A file name too long for the file list keeps its end: "…ders-2023-03.csv" instead of "orders-202… csv". Names that begin the same can be told apart in a narrow list.
- 1ff7287: A chat table with four columns or more stands a little closer on a phone, so four columns fit a narrow chat without scrolling.
- b7adaab: The hint in the message box shows its first letter whole. Its left edge was cut by a fraction of a pixel since 12.0.54.
- e3fb527: A file whose words are still on their way says "Opening" after a short moment instead of leaving the page empty.
- 28239e5: A step with a long file path keeps the file's name and cuts the folders before it.
- b13520e: A chat table that is only a few pixels too wide keeps its narrow columns, so it does not scroll far for a little.
- 3a1c271: A chat table that scrolls sideways keeps its text columns wide enough to read, about 20 characters, so its rows stay low on a phone. A table that fits stays as it is.

## 12.0.59

### Patch Changes

- 1ea59f2: Chat times are on the reader's own clock, to the minute, with the full date and zone on hover. `LocalTime` draws one anywhere, and `useLocalTime` gives other lists the same clock.
- c692fdd: One corner scale: tag 4px, control 8px, card 12px, dialog 16px and pill, in px so a corner is the same in every app. Buttons and fields without a corner of their own go from 10 to 8 pixels; they read `--radius-control`. `rounded-lg` goes from 10 to 12, `rounded-sm` from 6 to 4, and `--radius-cover` (20) and `--radius-sheet` (24) become 16. A site that must stay as it was sets the old numbers on `:root` after `tokens.css`: `--radius-control: 10px; --radius-sm: 6px; --radius-md: 8px; --radius-lg: 10px; --radius-cover: 20px`.
  
  `rounded-sm` is a tag, `rounded-md` a control, `rounded-lg` and `rounded-xl` a card and `rounded-2xl` a dialog. Alert dialogs are dialogs, and so are the message box's panels on a phone (28 before). `foundation.css` no longer sets its own corners.

## 12.0.58

### Patch Changes

- 555d222: A question an agent asked stays readable in the chat: the whole question in normal type, on up to three lines of its own. Commands and paths keep their one line.
- ede2179: A panel that slides in from an edge has round inner corners and a soft edge, with no line down its side. It stays square where it meets the screen, and on a phone when it covers the whole width.
  
  Native radios, checkboxes and sliders are violet instead of the browser's blue.

## 12.0.57

### Patch Changes

- 4491fcb: `FileBar` puts the buttons of a lone `FileView` in the host's own bar and gives it the bar's keys. `FileView` takes `only` to show a file one way, without the switch.
- f49dd6e: A file that arrives while the file browser is reading its list no longer disappears when the older list comes in.
- 24b95b7: In a narrow panel the open file's tab stays readable: the view switch gets smaller, and finding, wrapping and discarding move into a More menu.
- 567a59d: An opened step and what it shows are one rounded shape: one fill, one corner, no card inside a card. File changes shown inside a step are flat, and keep their card on their own. A step's icon is one shape, and the keyboard's ring goes around the whole step.
- 4a6dd35: `RowList` is exported: a list of any length and any row height that draws only the rows near the screen.
- d49a214: The input and output of an opened tool step wrap to the width of the step. Their long lines ran off the side on a phone. `CodeBlock` takes `wrap` for this; without it a long line still scrolls sideways.

## 12.0.56

### Patch Changes

- f92e348: Escape closes the message box settings even when it is pressed while a model or agent list is still closing.
- 206c47e: In a table in a chat, a number and its unit stay on one line, as in "1.5 s". "1 h 20 min" may break after "1 h".
- 5f86819: Going to the end, the start, a match or a line in a long file always gets there and stays there until the person moves, also while the file is still being counted. Before, End could leave someone at the top.
- ac213b9: A very long line can be read, found in and copied whole, in files of any size. Every reader shows 16,384 characters of a line at a time; `longLineOptions` from `@tangle-network/ui/files` gives a code or diff renderer the same limit, and `longLineLanguage` leaves the colours off a file with many long lines. `FileBrowserTree` shows its rows in a box that has no height of its own, up to 480 pixels.
- debd6d0: No more strips down one side of a thing. A quotation is indented and quieter, a file ticket is plain paper, and the running line and printed output in a code example stand on a fill. An app can refuse new strips in its own build with `sideStrips` from `@tangle-network/brand/side-strips`.
- 3a14061: An agent's tile in the message box settings shows one focus ring instead of two.
- f45751b: A step never shows a tool's code name. Agents' own tools read in plain words ("Read a web page"), a connected app's action shows its name and logo ("GitHub: create issue"), and any other name is split into words. The opened details keep the exact name.
- 983020a: In a table in a chat, a heading always stands on the same side as its column, also when the Markdown sets that side. Times, sizes and counts such as "12 min", "1.4 GB" and "300 tokens" are figures and go right. Columns of mixed text stay left.

## 12.0.55

### Patch Changes

- d314c77: An answer in `ChatMessage` fills the column its container sets, and so do its tables and tool calls. A person's bubble still stops at 85%. The message sets no line length of its own, so give the transcript a column, such as the `max-w-3xl` in `ChatContainer`. Every Tangle app that uses it already has one, from 480 to 896 px.
- bd32556: The words in a row of choices sit in the middle of their buttons again, and each button is 8px narrower, so a row that fitted before 12.0.50 fits again. The focus ring on the last choice no longer counts as overflow, so it keeps its distance and no scroll arrow appears behind it.
- 61981a5: A dialog, sheet or popover with more in it than the window has room for now stays inside the window and scrolls. Its title and its buttons stay in sight, also above an on-screen keyboard. A dialog that fits looks as it did, and apps change nothing.
- 14f3a71: Pressing Edit in the file browser always gives the editor the keyboard, also when the language or its colours load late. Before, someone could type and nothing appeared.
- 2695179: A search in a long table always lands on the row it found. When the row was found just as the table finished counting, the list could land a few hundred rows away. Someone who scrolls or searches while a long text file is still being counted is no longer moved to a line they asked for earlier.
- 1c55b59: A table in an answer shares the width there is: text wraps, and up to four columns fit a narrow chat with nothing cut. A table too wide even then scrolls inside its card and fades on the side that holds more. File paths and code break inside their cell.
- da85c0d: `FileBrowserTree` and `FileBrowser` take `marks`, which says in the whole tree which files were added, changed or deleted and how many a folder holds, and `names`, which calls a folder by a name of its own while its path stays reachable.

## 12.0.54

### Patch Changes

- c1b878a: A chat reads at 16px instead of 18. Only an app that wants to keep 18px needs a line in its styles: `body { --transcript-font-size: var(--font-size-lg); }`.
- c8a4f4e: A model's name no longer repeats the maker its logo shows, long names shorten with the composer, and a composer with one attach action shows it as the button instead of a menu.
  
  A long model list draws only the rows in view, so it opens at once and a search keeps up with typing. Each row says its place and how many there are.
- effeab8: A PDF has its own icon in the file tree, the tabs and the finder. In the PDF reader the zoom number is quiet instead of highlighted while the page fits the width.
- 8a3a376: The small words that were still 13 and 14px in run, money and code stories, file previews and the file browser, the chat sidebar, command output and the reading page are now 15px.

## 12.0.53

### Patch Changes

- 7a5dc42: A table's filters wrap by the width of the table instead of the window, so none is cut off beside a sidebar.
- 4b41f19: A CSV, TSV or JSON lines file of any length is a whole table in the file browser. Over 16 MB it used to stop at its first 20,000 rows. Any row can be reached and found, and the file is read a part at a time.

## 12.0.52

### Patch Changes

- 296f275: `appFrameColor` is exported from `@tangle-network/ui/primitives`, so a host's own frame can take the colour of the app that waits for a person, by the same rule as `ComputerFrame`.
- 8b7c3b8: The logo notes say that a logo's file type can change: Codex went from PNG to SVG in 12.0.39, and Zoom from SVG to PNG in 12.0.43. If you save shared logos to files, read the type from the picture.
- 2b3c5ae: A zip opens as a folder in the file browser. Its list of files comes first, and each file is unpacked when someone opens it. Paths stay inside the folder, a locked or oversized file is not unpacked, and `zipFolder` can be left out with the `folders` prop.
- c93d49b: The open file's tab stays in sight in a narrow file panel. The buttons a PDF adds to the bar used to push it away. A PDF no longer offers to show its source.
- 730c49d: The words of a PDF can be selected, copied and read aloud, and searched with find in file. In the file browser a PDF is read a part at a time, so a long one opens before all of it is here. A page is now a group named "Page 1 of 6" instead of an image.
- f5201f0: A sortable `DataTable` or `ServerDataTable` can be sorted on a phone: while its rows are stacked it shows one menu with the same sorts as its headings, such as "Sort: Date, newest first". `sort.words` names each direction, and `DataTableFrame` takes `stackedToolbar`.
- 806e2da: Every site and app that takes this version shows its 12 and 14px text at 15px. This covers `text-xs`, `text-sm`, labels, help text, and small and medium controls, in Tailwind and in the shared tokens. Look at crowded tables and narrow cards after you update.
  
  A size a page writes itself stays as it is, and so do the initials in an avatar. Inline code stops at 15px.

## 12.0.51

### Patch Changes

- 4b280d5: An app that checks the types of its packages can import the root, files and marketing entries without installing the editor's, PDF viewer's or terminal replay's optional packages. The file browser's review bar no longer cuts its heading short in a middling width.
- ddd71e7: NanoCode's mark fills its square, so it has no white rim on a dark page and no cut corners on a light one.
- 4f8e034: `FileBrowserTree` can open every folder while an app filters its files and then give back the folders a person had open. It tells the app which folder was opened or closed, and takes a name for screen readers, which now hear one for every file tree.

## 12.0.50

### Patch Changes

- e9a7d98: A chosen option has a violet outline and a pale fill, and a chosen tab has a dark line under heavier text.
- 4908095: In a narrow panel and on a phone the file browser shows the list first, until someone chooses a file. `path` or `start` still opens one at once, and `onOpen` hears only files that were chosen or read.
- 82d20eb: On a hand-over card, the empty circle beside a step that comes next can be seen in the light theme.
- 3b0916a: The file browser opens a JSON pack as a folder in its own tree, and reads JSON as a tree and JSON lines as a table. `folders` adds other kinds, `filesInside` shows the files of one pack on their own, `zipFiles` puts every file of a source in one zip, and `FileEntry.fixed` marks a file that can only be read.
- a13c981: An agent's question and plan steps read "Asked" with the question, and "Proposed a plan", instead of the name of the tool that carried them.
- 224737e: A table row with a status is as tall as the other rows and as its placeholder, so a table no longer moves by a pixel a row when its rows arrive.
- 1d31a73: An app that gives a table's headings their own padding no longer gets a taller heading row when the table's rows open.

## 12.0.49

### Patch Changes

- 5eab885: A computer that waits for a person has a large hand on its tab when no app is involved.

## 12.0.48

### Patch Changes

- 07fd309: A code block says itself that its copy button stands on the corner, so its styles no longer make the browser read the whole page again at each change. An app that refuses such rules builds again.
- 24e9ca1: Dark cards, menus and tooltips have no bright line along their top edge.
- e239cc0: A `ComputerFrame` that waits for a person is no longer amber. Pass `app` and it takes that app's colour, with the app's logo and a raised hand on its tab. Without an app, or with a red one or one that has no colour, it is grey. `PaneSwitcher` marks a waiting pane with the hand, and so does the hand-over card in a chat. `--pc-needs` and `--pc-on-needs` are gone.
- 7dbec3d: A question on a `ComputerFrame` tab is shown whole. The tab grows with it, and the button moves below words it has no room beside. The screen of a `fill` frame gives up the height.
- 496b450: A table group's label stays in one piece beside its total on a phone.
- 9780a32: A `DataTable` whose rows open no longer draws a stray placeholder bar in its toggle column while its rows load, and its columns stay put when they arrive.
- e0935f4: A state has one mark and one colour in lists and in tables: "Needs you" is the raised hand on its disc, "Running" is violet, and "Failed" is the same red in dark tables.
- ee1d952: Work under way is violet everywhere: the dot and count in a chat list, the line above the message box, the file an agent has open, and the light on a wire. It was amber in those places and violet in others. A design sheet's `working` colour still changes all of them.
- 58a2d15: An app whose build refuses `:has()` on a bare element accepts the data table again. Tables look the same.
- f2d25d6: Keep the tab of a `ComputerFrame` at one width, so its button no longer moves while the words beside it change and a click on it lands.
- f963d9d: `ProductMark` also shows Zapier as a "Z" below 40px, as `IntegrationMark` does.

## 12.0.47

### Patch Changes

- 2c52d9c: `DataTable` and `ServerDataTable` take `group`: a heading row above each group's rows, with values such as its total under their columns. Given the group's full `count`, the heading says when a page shows only part of it. A `surface="none"` table inside an opened row now lines up with the table around it, and a stacked row keeps its toggle beside its title.
- 0aaf20a: The package no longer carries its own stories, tests and sample data, so an app that lets Tailwind read `src` stops picking up classes only a story used.
- d2f883d: A model and a coding agent are chosen from one list, with room for more: each row is a large logo, the name over whether it can be used, and the price. What can be used comes first. `ComposerModelPicker` and the new `ComposerChoicePicker` take groups, loading, failed and no-match states, a footer, a form field's look and the product's own button; `ChoiceList` is the list alone. Older models follow under their makers instead of in a second menu.
  
  `ChatComposer` takes `twoRows`: the words use the whole width, the controls under them are larger, and the button for who answers joins the logos of the agent, the model's maker and the coding agent. Without it the composer stays as it was.
- e962784: Files and work are marked by plain line icons in the file tree's colours, not painted objects. `Sprite` and `spriteFor` keep their names; a task has one icon, a terminal has its own, and `idle` no longer draws anything. `FileTabs` and `FileTree` use the file browser's icons.
- 410d775: Add `NeedsYou`, a raised hand on an ink disc for whatever waits for a person. A status of "Needs you" is drawn in ink instead of amber, in lists and in server-drawn tables.
- b2dcf41: The shared site footer links straight to the brand kit, privacy, terms and sub-processors pages instead of through a redirect, and no longer lists release notes.

## 12.0.46

### Patch Changes

- 3290e1f: A chat says how many fields or steps an agent did in one go on a sandbox's desktop, instead of the tool's name.

## 12.0.45

### Patch Changes

- c34ace3: `FileBrowser` can show only the changes (`show="changes"`), for a page that already has its own place for files. A source on a live disk sets `recalls: false`, so only the points it can read are offered. A comparison that failed says so instead of "Nothing has changed.", and a commit refreshes the open diffs.

## 12.0.44

### Patch Changes

- 45e61a1: Gmail is blue, not red. `appColor("gmail")` uses the blue of Gmail's own buttons with white text, because a red frame around a message waiting for you read as a failure.

## 12.0.43

### Patch Changes

- 94413e1: Show a piece of work in its app's own colour. Spread `appColor("slack")` on an element, then use `--app-fill` with `--app-on-fill` text, `--app-frame` for an item at rest and `--app-row` for a pale row. Each app has the one official colour it is best known by. A black-and-white brand, or an app with no official colour, gets the neutral frame and row. The shades come with `styles/presentation.css`. Linq WhatsApp, Telegram Bot and more names for the bundled apps now find their logo.
- 36627df: `FileBrowser` on `/files`: one browser for every place that shows files. A source of three functions (list, read a range, watch) feeds a tree, tabs, a reader for each kind of file loaded when needed, one review of every change, and a finder. Files are read in ranges, so one of any size opens and searches.
  
  A code block's language and copy button no longer cover a long first line or leave an empty row above it.
- 9703edd: Recognise Zoom, Typeform and Zapier at small sizes. Zoom and Typeform use their official square icons in place of a tiny word, and Zoom now shows on a dark page. Zapier's only icon is its name, so `IntegrationMark` shows a "Z" on Zapier's orange below 40px, and the full logo above. The letter needs `styles/presentation.css`.

## 12.0.42

### Patch Changes

- b6677b2: Show a connector's own logo from one shared list. `IntegrationMark` draws an integration by provider id, with your fallback while a remote picture loads or when there is none, and `integrationArtwork` returns the same choice as data. Discord, Email, Messages, PagerDuty, Reddit and Shopify join the bundled marks.
- 20fc884: Every row of the composer's Add menu starts its words on the same line. A long description used to squeeze the icon beside it.

## 12.0.41

### Patch Changes

- b006a83: When an agent hands a part-done form to a person, the transcript shows a card with what it filled in, what is left for them and what has not happened yet. `handOverOf` reads the same from a tool call. On the computer's tab, what a person has to do takes a second line instead of being cut off.

## 12.0.40

### Patch Changes

- 45cb605: The composer's Add menu shows each action's whole description on its own line. The account button no longer cuts the tails off letters. A host with a wider column can set `--composer-max-width`.
- 9b09a51: `ServerDataTable` is `DataTable` for a list the server pages, sorts and filters: the caller holds one query and the table draws its filters, sortable headers and page controls. `DataTable` rows can open onto a detail row with `expand`, and a table or frame takes a `toolbar` under its title and a `pager` under its rows.

## 12.0.39

### Patch Changes

- 392bcac: `ComposerAgentTiles` keeps every agent's face in view: four larger faces to a row, names on two lines, and a long list that scrolls in place with New at its end. Disco drew this over the shared picker with its own stylesheet; every composer now has it.
- 889da78: The composer's settings use one row for the model and the agent: the same 24px logo, the same 15px text, the same menu. Logos with their own background have rounded corners.
  
  `ComposerControls` takes `modes`: ways of working one agent has beside its thinking levels. A mode of another agent names that agent, and choosing it changes the agent's row, which lights once. Both menus take a `note` that heads the list, such as "Another agent starts a new chat", and `harness` takes a `lockReason`. An agent list of more than eight has a search. `runsOnPicker` still works and is deprecated.
  
  What an app that already uses the composer will notice:
  
  - Text in the settings, the menus and the agent tiles is 15px instead of 13px. An app that sets its own size on `.tc-control`, `.tc-model` or `.tc-model small` should drop that rule, or its rows and tiles will differ.
  - Codex's `ProductMark` is now the one-colour knot and follows the text colour. It was a picture with a white margin.
  - The agent row shows the agent's name alone. It said "Runs on" first. The button's accessible name still starts with "Runs on", and so does the menu's, which was "Harnesses".

## 12.0.38

### Patch Changes

- e65e42d: The transcript says what an agent did on a sandbox's desktop in words, "Clicked Sign in" and "Opened https://…", where it showed names such as `tangle-sandbox_click_element`. What the agent typed stays out of the row.

## 12.0.37

### Patch Changes

- d910488: Keep a dialog's buttons apart when they stack on a phone.
- f9b0f64: Fetch KaTeX when a page first shows text with maths, and the product logos when a sidebar row first draws one. Both were part of every page that shows Markdown or the chat sidebar. The first maths on a page reads as TeX for a moment, and a server-rendered page keeps the TeX until it runs in the browser.

## 12.0.36

### Patch Changes

- c39f917: `PaintingStage` takes `color` to keep a painting's own colors. Without it the painting stays grey under a brand tint. The headline of a `RunOutcomes` card starts with a capital.

## 12.0.35

### Patch Changes

- 196839a: The example editor draws one row per code line again, keeps its single Copy button, and fits the step's drawing beside its name instead of over it. Commands use the row's full width.

## 12.0.34

### Patch Changes

- 7b0589e: A code block that opts in to the code roles keeps their background. Since 12.0.9 a dark block on a light page drew its light text on a light card.

## 12.0.33

### Patch Changes

- e76d42b: `RunFanout`, `AgentRunCard` and `TerminalStage` have their first look again: a plain Task ticket, square-cornered cables that turn green or red when an agent ends, white cards with one coloured lamp, and terminals that keep a recording's own lines. `RunTask` no longer takes `artwork`. A readable `TerminalReplay` on an outside clock no longer stays empty when the clock ticks before its first write lands.

## 12.0.32

### Patch Changes

- 80944d3: `AgentPointer` in `@tangle-network/ui/computer`: one agent's pointer and name over a screen, in a colour that reads on light and dark. Use one for each agent.

## 12.0.31

### Patch Changes

- d749017: The frame around a working agent's computer is lavender in light themes. It followed the app's accent, which can come out blue.

## 12.0.30

### Patch Changes

- 4957e89: A computer on screen, for any app where an agent and a person share one. `@tangle-network/ui/computer` holds `ComputerFrame`, whose colour says who has the computer, `ControlTab`, `ComputerChip` and `PaneSwitcher`, the strip of small screens. Its styles are `@tangle-network/ui/styles/computer.css`.

## 12.0.29

### Patch Changes

- 4338c25: The shared header's stylesheet no longer has an `html:has()` rule, which made every page that loads it without the header restyle the whole document on each DOM change. A page that links to its own sections sets `scroll-padding-top: var(--site-header-height)` on its `html`.

## 12.0.28

### Patch Changes

- c933801: One header and footer for every Tangle site. `@tangle-network/ui/site-frame` holds `SiteNav`, `SiteFooter`, the company's own destinations (`tangleSite`) and `bindSiteNav` for pages that ship the markup without React; its styles are `@tangle-network/ui/styles/site-frame.css`, which `marketing.css` includes. They follow the tangle.tools design, on light and dark pages; `data-ground="light"` or `"dark"` beside `data-theme="website"` gives a page the same white or near-black ground. The nav takes `menus`, `tools` and `account`. Existing props keep working. Brand adds `TangleWordmark`, the official logo as one drawing.

## 12.0.27

### Patch Changes

- 41d4b87: Show what an answer's context window held. `ContextMeter` (chat) puts a small ring and "38.2k of 200k" on an answer's byline and opens the parts the window held, the provider's cache for that answer, and what was carried over when a chat moved to another runner, with a cold cache stated plainly. `Progress` takes `segments` for a stacked reading in category tones.

## 12.0.26

### Patch Changes

- ab66131: Offer Codex's top level, Ultra, on the GPT models whose catalog entry lists `max`

## 12.0.25

### Patch Changes

- 7a4c44c: A dropdown menu with its own `aria-label` is announced by it, such as "Models". It was announced by its trigger's name.
  
  A dialog, alert dialog or sheet opened by its parent returns focus to the control that opened it. It left focus at the top of the page.

## 12.0.24

### Patch Changes

- 22d277f: A model search answers in one list, with the models that can run first, and the submenu reads "More models". A row's note takes at most two lines.

## 12.0.23

### Patch Changes

- 765f2f6: Find a model in the composer's picker by its id as well as by its name and maker

## 12.0.22

### Patch Changes

- 642a56d: Keep a work card's picture inside its column when the card is narrow, so it no longer covers the title.

## 12.0.21

### Patch Changes

- 18131c7: Name the thinking slider's knob without a `:has()` rule, which made Chrome re-check the page on every change

## 12.0.20

### Patch Changes

- 0332a22: The composer's thinking control names each level as the coding agent does: Low, Medium, High, Extra high, Max, or Ultra on Codex, or On and Off for a plain switch. Pass `thinking.harness`, `thinking.model` and `stops: thinkingStops({ harness, model })`, which lists the levels that pair takes. A wish the pair does not take is kept, and the control says what runs instead. A model or agent without levels says so. `ThinkingPicker` is the same control for a settings form.

## 12.0.19

### Patch Changes

- 3f9a095: Selected and folded sidebar rows are flat fills, without the raised edge and shadow. A composer in a column wider than 760px sits in the middle of it. The boxes of a code field use the same fill as every other field, so they stay lighter than a dark card.

## 12.0.18

### Patch Changes

- dae2062: Long filenames in the WorkReader menu wrap so you can see the extension and the selected item without scrolling sideways. Short status labels keep their space when the title is long.

## 12.0.17

### Patch Changes

- 92ed52d: Chat rows can keep the title on one line and leave just enough room for the date. Folded sections show how many chats need a reply and how many are running.

## 12.0.16

### Patch Changes

- c836743: Let a shared scroller keep Home and End with `handleScrollerKeys={false}`. `VirtualList` now reveals the beginning of a tall row without jumping between its edges when using `targetAlign="nearest"`.

## 12.0.15

### Patch Changes

- 59a2e1f: Keep the loading placeholder flat while opening a conversation or file. The finished handoff keeps its background and shadow.

## 12.0.14

### Patch Changes

- 7fad148: The chat menu draws every state label (Running, Scheduled, Needs you, Failed, Finished) in the menu's own sans font, fills the open chat with the shared `--chat-row-selected` token instead of a colour mixed per host, and opens the folded rail's flyout clear of the rail with a plain title and room before its open-all link.
- 5039939: A chat row drawn as a button keeps its state, last words and time in its description when the host also gives it an `aria-describedby`: the host's description comes first and the row's follows, as it already did for link rows.

## 12.0.13

### Patch Changes

- 57a68ac: A chat row's accessible name is now its title alone. Its pin, state, last words, time and trailing count are read as the row's description, so "Saved workspace proof" stays "Saved workspace proof" when the menu shows "now" beside it.

## 12.0.12

### Patch Changes

- 55f6ebb: A one-line draft in the chat composer now sits on the same row as the plus and Send buttons, level with their centre, at every width. A draft that wraps, has a line break or carries a file moves above the buttons and the composer grows upward. The placeholder follows the same rule and keeps to one line.
- 7650898: Chat times stay beside the last words, progress shows a percentage, and New chat uses the primary button colour. Small labels and controls now grow with your design sheet.
- 7650898: On a touch screen, every button and link in the chat menu is at least 44 by 44 px, including a chat's actions button in the phone drawer.

## 12.0.11

### Patch Changes

- 134605b: A design sheet's base type size now reaches labels, rows and captions. A wider scale ratio no longer shrinks small text.

## 12.0.10

### Patch Changes

- 6153794: Change a look with one design sheet and try it live on the workspace, feed, settings and spending screens. Compare the same work across looks in dark and light, with a warning when a surface blends into its neighbour.
- 812f0fa: Chat titles have room to wrap, with the last words and time together underneath. A raised purple row shows your place, and a gold light marks running work.

## 12.0.9

### Patch Changes

- cbff7fc: Agents without artwork get a pixel creature in one of eight paint colours that follows them from the picker to their replies. Messages sent via a known agent show its real logo, and people keep their photos or initials.
- 083e337: The file tree separates the open file from the one being worked on, and file comparisons highlight changed words. A run can follow the agent from a file to its command output, with controls to pause and resume.
- c7e6530: Follow a purple cable from an assignment to its worker and watch a light travel while the run is active. Finished runs put the result and its evidence first, with larger text on phones and desktops.
- 0ca5ba5: Files open with their name, path and controls in one row, leaving more room to read. Work cards have a picture, a clear open button and a paper ticket for downloads.
- ae5b972: Files, saved work and empty states now show painted tools beside their names. The same work keeps its picture when you open it, and its optional light stays still with reduced motion.
- 0ca5ba5: Generated views can show a temperature chart with its source readings and return answers from labelled fields. The Spring, Ink, Desk and Lamp surfaces keep fields and readings clear as new data arrives.
- a83ffae: Workspaces now use Spring’s purple, near-black and cool grey colours from the sidebar through to open files. The account menu can remember Spring, Ink, Desk or Lamp and follow your choice of system, light or dark mode.
- 0ca5ba5: Open a tool or thought to read its output at message size, with file names and copy controls tucked into the code. Each thought and its text now appear as they arrive, and inline code has warm red ink in chat and the editor.

## 12.0.8

### Patch Changes

- aa46836: Choose from 21 coding agents, including Goose, and see each agent’s logo and terminal command.
  Daily prices and spending caps now open on a plain card, with a softly tinted painting available as an option.

## 12.0.7

### Patch Changes

- afa9b57: Chat titles line up with section labels, and the current chat has a raised, rounded highlight with activity on the right. The account menu shows your balance, theme choices, and the actions your app offers.
- 2510116: Choose the agent, model, harness and thinking level beside Send, and get your preferred level back when you return to a model that supports it.
  The composer glows when focused, and a moving light shows where to stop a reply.

## 12.0.6

### Patch Changes

- 3e1b92d: A reader can scroll up slowly from the bottom of a `ChatContainer` transcript. Showing "Scroll to bottom" used to make the message area 10px taller, which put a slow scroller (a finger drag, a gentle trackpad) back inside the bottom zone and snapped them down again. The button now sits in a strip that takes no space, at the same position, and no longer blocks clicks on the rows beside it.

## 12.0.5

### Patch Changes

- 9b2e01c: Apps on React 18 get the same blocked areas as apps on React 19. React 18 ignored the way these components marked an area as inert, so a disabled `ChatComposer` left a custom editor, attach menu and action buttons usable, the page behind an open phone sidebar stayed reachable by keyboard, and the marketing example editor kept its collapsed rows on screen. Nothing changes on React 19.
- 7998fc6: A transcript that opens at its newest message stays there when its text gets taller a moment later, for example when a web font arrives. Before, about one load in seven opened roughly 80px short of the bottom with the "Scroll to bottom" button showing.

## 12.0.4

### Patch Changes

- ac41d97: `ChatComposer` takes a `variant` (`chat`, `post`, `command` or `reply`) that sets its placeholder and its labelled send button, plus `context` for a line above the text, `disabled`, and `error` for a message inside the composer. Apps can use the one composer for posts, commands and replies. `ComposerAttachMenu` takes `label`.
  
  Three defaults change for a host that uses the built-in text area. Files alone no longer enable Send: pass `canSend` once they are ready. `canSend` cannot enable Send when there is no text, file, `attachments` or custom `editor`. When `attachments` is passed it draws the whole file row, so `files` chips are not drawn beside it.

## 12.0.3

### Patch Changes

- a5a8cdb: Apps get one responsive sidebar layout, `ChatSidebar`, with a compact rail, a phone drawer and an account menu that shows the balance. Charts keep a gap where a sample is missing and can draw bars above and below zero.

## 12.0.2

### Patch Changes

- 3d861b0: Keep the hover highlight on comparison data rows when apps bundle the shared table styles.

## 12.0.1

### Patch Changes

- 68232ff: GitHub, Notion and other monochrome product logos show their artwork when apps use the published package.

## 12.0.0

### Major Changes

- e066c77: Remove BillingProof, BillingProofProps and LatencyPanel from @tangle-network/ui/marketing. Applications that imported these exports should render their billing table or latency figure in the consuming page before upgrading.
  
  Use ProductMark from @tangle-network/ui/chat for agent, provider and integration logos. The chat shell shares these marks, exposes agent, model and effort controls, and keeps running work compact on phones.

## 11.51.114

### Patch Changes

- 1fe85f1: Use the same surface, highlight, shortcut chip and trailing selection mark for dropdown and context menus. Right-click menu labels now share one left edge. The account menu accepts an avatar-only trigger and allowed appearance modes. Composer controls accept a custom trigger summary and model-specific effort choices.

## 11.51.113

### Patch Changes

- 0c7591f: Share the account menu, composer, agent and model controls, effort slider, suggestion rows, and running work strip. Dropdowns and popovers now use the chat surfaces in both themes.

## 11.51.112

### Patch Changes

- 26a3283: Add the dark and light chat surface tokens, flat sidebar rows with trailing status, and collapsible sections with aligned labels.

## 11.51.111

### Patch Changes

- 48cdf3f: WorkReader's header is the shell's 56px row (`--shell-header-height`, border included) at every width and in both layouts, so its divider continues the rail's. It measured 67.4px in the reading layout, 53px in the workspace layout and about 49px with tabs on desktop. Meta sits inline after the title and truncates. The header uses the shell's surface (`--card`) and a full-alpha `--border` divider in both layouts. Opening a reader focuses its scroll region instead of Back, so a deep link no longer draws a focus ring on Back; a ring shows only for keyboard focus. A phone's full-width reader has no left border.

## 11.51.110

### Patch Changes

- 0e52743: Use the run board’s Wire in other diagrams, with light travelling in either direction or both. Show the Tangle sandbox and region alongside a terminal. Use ProgramEditor to show the code beside other results. PriceDay keeps the machine size and drops the default caption. Storybook uses Pi’s official mark.
- 7c7feea: Match field labels, values and control heights across forms. Fields take their fill from the panel underneath. Segmented choices fit their labels or share the row equally. Comparison tables keep plan names in view on phones and desktops.

## 11.51.109

### Patch Changes

- a151c5f: Story components for the next site: TerminalStage and RunBoard take `clock` and `sandbox` to leave the running clock and
  the sandbox id out of the header, and a phone draws terminal text at 12 px or more and scrolls sideways under a fade.
  AgentRunCard and RunFanout take `clock` and a run's `result`. RunOutcomes takes a `measure` that leads the row and its badge.
  CodeRunPanel draws the prompt as the terminal's first line in a fixed box, opens the editor at `focusLine`, tints the lines
  that change on a switch, can `autoAdvance` to the next agent when a clip ends, gives the terminal more of the width, and keeps
  12 px text on a phone. AgentProductsGrid has a `compact` card (the page filling in as the run works, then one line) that
  keeps two columns on a phone. PriceDay sweeps its day in about two seconds with every total in place. CapBill takes `plain`
  for the bill alone in cents, and stacks "Charged past the cap" over its figure.

## 11.51.108

### Patch Changes

- 500f7a0: One primary button and one terminal palette.
  
  - `buttonVariants({ variant: "sandbox" })` now renders the same classes as `default`, so every primary button on sandbox.tangle.tools matches the rest of the family. The `sandbox` name stays as an alias and goes at the next major.
  - Brand adds the terminal's roles beside the code surfaces: `--terminal-background`, `--terminal-foreground`, `--terminal-cursor`, `--terminal-cursor-accent`, `--terminal-selection` and the 16 ANSI colours (`--terminal-red`, `--terminal-bright-red` and so on), with the values the run stage already drew, so nothing changes on screen. `terminalPalette` (from `@tangle-network/brand`) carries them resolved for canvas renderers.
  - ui exports `terminalTheme`, the one xterm theme, from `primitives`, `marketing` and `story`. TerminalStage and RunTimeline pass it to TerminalReplay; `INK_THEME` is now an alias of it and goes at the next major. TerminalReplay always draws on its box's ground.

## 11.51.107

### Patch Changes

- 2922c32: `toneFor(key, palette?)` takes an optional list of tones to choose from, so a place or an agent can skip the hues a status already uses on the same screen. Without a palette it gives the tones it always gave. Every surface that shows one entity must pass the same palette to agree on its colour. On a phone, `WorkReader`'s header is one 56px row like the shell's, with the 44px Back button centred in it, instead of 53px.

## 11.51.106

### Patch Changes

- 4de73b7: One neutral family: ink takes the theme's hue, dark fields sit lighter than what holds them, and the long-form paper is for reading only.
  
  - Brand: every ink tier (primary, secondary, muted, dim, and the light inverse surface) takes the theme's own hue at OKLCH chroma 0.01 instead of a hue-0 grey, so text, planes and lines read as one family. Canonical light primary `#232323` becomes `#212227`, muted `#5d5d5d` becomes `#5c5d64`; canonical dark primary `#e6e6e6` becomes `#e7e6ee`, muted `#ababab` becomes `#aaaab1`. Every contrast floor the solver holds is unchanged.
  - Brand: in dark a field sits one plane above what holds it, so the page is darkest, a card lighter, a field lighter again and a popover lightest. `--well-page` was the page mixed 30% toward black (`#040307` under a `#0b0a13` page); it is now the card plane, `--well-card` the raised plane and `--well-raised` the popover plane. On the top plane (`--well-raised-2`, and the new `--well-overlay` that a `role="dialog"` or `"alertdialog"` sets as `--well`) a field takes one plane down. Named dark themes follow the same order; Hospitality keeps its tuned ladder. Light fields are unchanged. Intelligence now reads `--text-muted` and `--text-dim` from its own planes (the canonical dim fell to 4.2:1 on its lighter popover).
  - Brand README: the long-form paper (`--longform-paper`) is for long-form reading only, never an app's conversation surface.
  - UI: the `SegmentedControl` row thumb takes the popover plane so it still steps off its well. `marketing.css` keeps recorded windows and command boxes recessed through its own `--mk-well`.
  - UI: a "Foundations/Surface ladder" story shows a conversation with its composer, a card of fields under an open menu, a dialog of fields and reading text.

## 11.51.105

### Patch Changes

- 3b6c541: Add the multi-agent run pieces to `@tangle-network/ui/story`: `RunFanout` (the task wired to each agent), `AgentRunCard`, `TerminalStage` (the big terminal that follows the run), `RunTimeline`, `RunOutcomes` (what each agent did) and `RunBoard`, which puts them on one clock. Styles: `@tangle-network/ui/styles/story-run.css`. `TerminalReplay` takes a `theme` for its colours.

## 11.51.104

### Patch Changes

- 80223de: Add the money story components under `@tangle-network/ui/story`: PriceDay (one machine for a day, priced across providers), CapBill (every charge running up to a spending cap, and what was refused there) and PaintingStage (any component over a blurred painting). Their styles are `@tangle-network/ui/styles/story-money.css`.

## 11.51.103

### Patch Changes

- 18fa3f6: Code surfaces share one palette. Brand adds `--code-*` colour roles (surface, edge, text, output, dim, prompt, done, selection, syntax tokens, Copy and inline code), each one light and one dark value written as `light-dark()`, so a surface follows its section's `color-scheme`. `[data-code-scheme="dark"]` and `[data-code-scheme="light"]` pin the same pairs on a subtree, because builds that polyfill `light-dark()` (Tailwind's Lightning CSS pass in Storybook) resolve it where the role is declared, not where it is painted. Existing `--syntax-*` and `--code-keyword`-style names keep their served colours.
  
  UI adds `CommandRow` (always ink, a lilac `$` that cannot be selected or copied, wraps under its own first letter, 80px Copy chip) and `CopyChip` to primitives; `InstallRow` now renders `CommandRow`. `bindCopyButton` and `CopyButton` set `data-copy-state` (`idle`, `done`, `failed`), and `styles/presentation.css` (also `styles/code-surfaces.css`) draws "Copied" and the tick from it without a width change. `bindCommandRow` wires a server-rendered row. The package has one clipboard writer: `copyText` now uses `writeClipboard`, so a refused clipboard permission reports failure instead of retrying through `execCommand`.

## 11.51.102

### Patch Changes

- fa742d3: Add `CodeField`: a short code (default 8 symbols in two groups of four) drawn as cells over one real input with one-time-code autocomplete. Typing or pasting "wdjb mjht", "WDJB-MJHT" or "wdjbmjht" fills every cell; symbols outside the alphabet (no 0, 1, I or O) are dropped; the last cell calls `onComplete`. `busy` dims the cells and shows a spinner.
- 3ec8485: Add `@tangle-network/ui/story` with two components a product and the website both draw: `CodeRunPanel` (pick an agent, see the program exactly as it ran beside its recorded or live terminal, and the watch link it printed) and `AgentProductsGrid` (many sandboxes building from one prompt, each showing its latest words, what it made and its bill).

## 11.51.101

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
- bcf45fd: `TerminalReplay` takes a `fontSize` prop (default 13) for pages that need larger terminal text.

## 11.51.100

### Patch Changes

- 3ead3cd: FilePreview and FileArtifactPane can display the visible worksheets supplied by a host. Search keeps original row numbers. Changing sheets clears the filter. Workbooks without saved values keep the download card.

## 11.51.99

### Patch Changes

- 85cd6d7: CSV previews keep each field beside its value in a narrow pane. Wide previews retain sticky headings. FileTable provides the same layout for bounded rows from other sources.

## 11.51.98

### Patch Changes

- 4a20ab6: Center Back between the edge of the reader and the title or workspace switcher. On small screens, keep the arrow and its full tap target to make room for the file name and location.

## 11.51.97

### Patch Changes

- ac2e996: Keep the open PDF visible when the browser finishes a background download after the first page is ready. A late progress event also leaves the fallback and retry controls available.
- 065b048: Add WorkspaceHeader to the primitives entry point. Apps can combine keyboard-accessible workspace views with a return link, live status and actions in one row.

## 11.51.96

### Patch Changes

- 015fccb: Long inline code wraps within its paragraph on narrow screens, including the closing edge of each line.
  
  Markdown and AgentTimeline can show compact SHA-256 values in finished replies. Supply the exact checksums to shorten. Readers can expand the full values and copy the original reply. Streaming text, fenced code, links and ambiguous abbreviations stay intact.

## 11.51.95

### Patch Changes

- efe763f: Clear a copy confirmation or error when the text changes. If a write is still pending, the button identifies the previous text and waits for that write to finish. Keep Copy in place when switching between API examples on a phone.

## 11.51.94

### Patch Changes

- b8a2438: Center a highlighted line in long source files even when the pane height falls between whole pixels or the opening dialog is still animating.

## 11.51.93

### Patch Changes

- 3256f3f: Wide equations in Markdown now scroll within the text column. Tab to an overflowing formula and use the arrow keys, Home or End to read it without moving the surrounding document.
  
  Opening a source reference now centers the selected line inside the code pane even while the surrounding dialog scales into view.
  
  Set `showElapsed={false}` on `ThinkingIndicator` when the runtime reports a signal without a start time. Ordinary chat messages keep their elapsed timer.

## 11.51.92

### Patch Changes

- 596904b: Show up to two lines of a completed command in narrow transcripts. The shell name remains in the accessible label and opening the row still shows the original command.

## 11.51.91

### Patch Changes

- d1e0e83: Shell rows show the command inside a quoted shell invocation. Open the row to inspect the original command, output and recorded exit status.

## 11.51.90

### Patch Changes

- 7828513: Keep your place when opening a tool group or command in a conversation. Keyboard focus marks the icon on the selected row. Return to the latest message to follow new output again.

## 11.51.89

### Patch Changes

- c523a39: WorkFilter shows project and topic buttons when the labels and counts fit the available space. It switches to one chooser when the row would overflow.

## 11.51.88

### Patch Changes

- bf4e20b: Keep long tool summaries inside the activity row on phones and in narrow workspace panels. The collapsed row shows up to two lines. Open it to read the full title.

## 11.51.87

### Patch Changes

- 651824f: Add an optional `fill` layout to SegmentedControl rows. The choices share available space, center their labels and preserve touch targets in narrow panels.

## 11.51.86

### Patch Changes

- bb9749b: Keep the project or retry time visible when WorkActivity shows a measurement. Lay out the title, progress and actions side by side when the individual entry has room.

## 11.51.85

### Patch Changes

- 75262d7: CodeBlock can highlight a one-based line and bring it into view inside a bounded code pane. Lean and Lean 4 fences use the shared syntax palette.

## 11.51.84

### Patch Changes

- 1dcfadd: Group saved studies, notebooks and research results with WorkCollection and WorkEntry. WorkFilter switches between a compact chooser and individual buttons, and WorkCollectionSkeleton holds the reading order during loading.

## 11.51.83

### Patch Changes

- 574c7db: Make a saved file in WorkHandoff a full-width native download link. Keep its filename visible and its secondary action independently clickable.

## 11.51.82

### Patch Changes

- 15bd810: Read simple motion durations directly from scoped CSS tokens so switching timeline rows avoids repeated style recalculations.
- 5a31482: Show recent work, measured limits and next actions with WorkActivityList and WorkActivity. Progress now paints values relative to the supplied maximum, honors reduced motion and leaves the percentage blank for an unknown reading.

## 11.51.81

### Patch Changes

- 449449d: Use `WorkReader layout="workspace"` for one row of controls above a full-width inspection surface. The default reading layout keeps its document measure.

## 11.51.80

### Patch Changes

- 630ee70: ItemActions accepts navigation links and local commands. The menu keeps each link's destination and keyboard behavior, separates commands when both groups exist, and hides the trigger when no actions are available.

## 11.51.79

### Patch Changes

- 2666543: Use ItemActions for secondary commands on a row. The trigger and its menu share the row's accessible name. The same control now serves settings lists and supports returning focus from a dialog.

## 11.51.78

### Patch Changes

- 60b0ff6: Keep a sheet open when a touch opens a menu inside it and the browser sends the end of that tap to the backdrop.

## 11.51.77

### Patch Changes

- 6c8367b: Dismiss a sheet when the first tap on its backdrop comes immediately after opening. Sheets that handle outside interactions keep control of dismissal.

## 11.51.76

### Patch Changes

- 0ade542: Give the lead result in a collection a responsive PageHeader and WorkReportSpread feature layout. Place the next action after the finding, pair it with optional evidence, and keep source details in a separate footer. WorkReportSkeleton uses the same layout while the record loads. Skeleton placeholders now use foreground contrast and support inline text slots.

## 11.51.75

### Patch Changes

- bc69511: Message timestamps fit the chat column in narrow drawers and split views. Touch readers can see the UTC time without hovering.
  
  WorkReader can switch conversations and artifacts inside one sheet. Its optional title menu supports keyboard navigation, a current selection and per-item details. Only references with destinations receive the link accent.

## 11.51.74

### Patch Changes

- ea84a71: Scope the quickstart detail selector to its run row so consumers can ship the stylesheet with the shared selector check enabled.

## 11.51.73

### Patch Changes

- 633401c: Preserve the HTTP status on errors from createAuthFetcher and pass through standard Headers and header pairs.

## 11.51.72

### Patch Changes

- f6a5324: Give documents, source files and figures their own reading measure in WorkReader. Use the active theme, scale Markdown and code for sustained reading and keep navigation visible on phones.

## 11.51.71

### Patch Changes

- 16f0cec: Bound choice menus to the viewport, raise their surface above the page and distinguish the checked value from keyboard focus.

## 11.51.70

### Patch Changes

- a988392: Use the shared interface typeface and reading size for message bodies, increase help text, and tint incoming participant messages by their author's identity. Keep the full text available through one keyboard-accessible disclosure.

## 11.51.69

### Patch Changes

- 17207a1: PageShell can own keyboard-accessible scrolling inside a bounded workspace. SkeletonTable supports labelled loading states and responsive two-line record rows.

## 11.51.68

### Patch Changes

- 3241afb: Keep a newly focused control active when another popover finishes closing. Escape alone continues to restore the trigger.

## 11.51.67

### Patch Changes

- 6acd446: Lay out a finding and its evidence with WorkReportSpread. Present a visual artifact with its title, provenance and inspection control using WorkFigure from the chat entry point.

## 11.51.66

### Patch Changes

- 01f4291: Open a worker or artifact from a shared, keyboard-accessible handoff. Timeline artifacts use the same reading layout and support an independent secondary action.

## 11.51.65

### Patch Changes

- 8379202: The example workbench keeps a tool name whole beside its detail at phone width. "Edit" and "Read" broke into "Edi t" and "Rea d" because the trace let the name shrink and wrap anywhere, a rule meant for a shell command that is the row's only text. A command alone still wraps anywhere.

## 11.51.64

### Patch Changes

- 9d0b032: `DataTableNote`: a value's note on its own line under it, small and muted. It wraps even in a numeric (`align: "end"`) cell, which keeps its number on one line, and a long link breaks anywhere, so a reason or a link beside a number no longer widens a table past its card. The Lab's Boards table needed 1528 px for a screen reason and a link after its Disco best number, which scrolled its Status column out of a 1400 px card.

## 11.51.63

### Patch Changes

- 7703a00: A loading data table marks its table body `aria-busy` (the scroll region, or the ARIA table of an `as="grid"` frame) instead of the whole card, so its "Loading <label>" live region sits outside the busy subtree and a screen reader that holds a busy region's changes still announces that the read started.

## 11.51.62

### Patch Changes

- 3fda5e4: A data table that reads its rows says so: `loading` on `DataTable` or `DataTableFrame` marks the card busy, announces "Loading <label>" in one live region and sweeps a line along its top edge, keeping the title and header in place. With no rows yet, `DataTable` draws skeleton rows (`loadingRows`, 5 by default) where each value will sit, numbers at the end and labelled when rows stack on a phone, instead of its empty state; rows already drawn stay readable while they are read again. `DataTableLoading` gives a frame's native or `as="grid"` rows the same skeleton. Reduced motion stills the bars and the line.

## 11.51.61

### Patch Changes

- cdf7644: A stacked data table cell flows as one value whatever nodes it holds, its label floated at its start, so a value written as several text runs and elements (a name, a figure, a date and a link) no longer splits into columns or breaks its words on a phone.

## 11.51.60

### Patch Changes

- 9876ca4: Add the data table: `DataTable` (columns and rows) and `DataTableFrame` (native table markup) on a card surface, with
  `DataTableStatus`, `DataTableBar`, `DataTableMoney` and `DataTableEmpty` cells, density, right-aligned tabular numbers,
  row hover and selection, and rows that stack into label and value pairs under 40rem of their own width. Its values live
  in `styles/presentation.css` and its class names in `dataTablePresentation`, so a consumer without Tailwind renders the
  same table. `runStatus` now reads `live`, `passed`, `pass`, `solved` and `fail`.

## 11.51.59

### Patch Changes

- 2270a24: Marketing: a readable `TerminalReplay` measures each row's own drawn width. Rows clip their overflow, so the width of the whole screen never showed a row of box-drawing or block glyphs that ran past the right edge of its box.

## 11.51.58

### Patch Changes

- 64d5d9a: Marketing: a readable `TerminalReplay` fits the width it draws, not the width of its columns. A row of box-drawing or block glyphs that the mono font lacks comes from a fallback font with a wider advance and ran past the right edge of its box; the replay now measures the widest row it has drawn and leaves room for it when it picks the columns and the scale.

## 11.51.57

### Patch Changes

- d5abd73: Export `mapPlainChatMessages` so a product that stores plain `{ role, content, model }` turns can render them through the shared chat container. `ChatContainer`'s `partMap` is optional (defaults to an empty map) for transcripts that do not carry agent parts yet. Session messages may carry an optional `model` id.

## 11.51.56

### Patch Changes

- 17907f1: Render inline and display TeX in Markdown using native MathML. Existing Markdown consumers need no extra stylesheet or fonts.

## 11.51.55

### Patch Changes

- 0e74ff4: Marketing: a `readable` `TerminalReplay` narrower than its recording shows whole lines. The recording still plays at its own columns, so a full-screen TUI keeps its layout, and the screen is shown wrapped to the columns that fit the box, instead of cutting each line at the right edge. This needs the new optional peer `@xterm/addon-serialize`; without it, the replay scrolls sideways as before.

## 11.51.54

### Patch Changes

- b31f0c0: Marketing: `TerminalReplay` takes `elapsedMs` from a caller's clock and plays the recording's paced timeline in a loop. Each pass rests `loopHoldMs` (3 s by default) on the last frame that prints text, then starts again; it draws no transport bar. One clock can drive a grid of recordings, and each still compresses its idle time. A controlled replay exposes the recorded time it shows as `data-position-ms`.

## 11.51.53

### Patch Changes

- de26e8e: Open PDFs at a requested physical page with `initialPage`. The toolbar keeps the selected page when adjacent sheets also fit in view and follows the reader again when they scroll.

## 11.51.52

### Patch Changes

- 6e7b398: Fit wide PDF sheets inside narrow readers and return to fit when zooming out from the smallest manual zoom step.

## 11.51.51

### Patch Changes

- 494be96: Add a controlled upload progress dialog with per-file status, measured or indeterminate progress, and optional recovery actions.

## 11.51.50

### Patch Changes

- fb0e0aa: Show provider implementations together in the example editor, preserve timeline spacing and short request timings, and support TSX sources.

## 11.51.49

### Patch Changes

- f9165e3: ExampleWorkbench supports starting a recording once as the reader scrolls it into view. Manual pause takes precedence, and reduced motion opens on a still preview.

## 11.51.48

### Patch Changes

- c299a6e: Add an optional streaming mode to Markdown that keeps incomplete inline formatting out of an incoming answer.
- 2a31ab4: Add installation and first-use examples to the published package guides.

## 11.51.47

### Patch Changes

- a637aec: Start a recording when a reader presses Play or chooses an example with its controls in view. Automatic playback keeps its existing visibility threshold.

## 11.51.46

### Patch Changes

- d141302: Keep the page still when searching the example menu with a multiword title.

## 11.51.45

### Patch Changes

- 39acd6e: Pressing End in a focused recording reattaches immediately to the growing output.

## 11.51.44

### Patch Changes

- 148579c: Allow terminal recordings to follow a shared external clock and keep their text readable on narrow screens.

## 11.51.43

### Patch Changes

- 27c46b5: Keep the page in place when choosing an example. Align short traces to the bottom and follow growing output until the reader scrolls back.
- b155f10: Keep a streaming example pinned when the browser adjusts the scroll position during text reflow. Reader navigation still pauses following.

## 11.51.42

### Patch Changes

- a49bdd0: Add a shared recorded example workbench with a flat example chooser, compact command trace and readable output.

## 11.51.41

### Patch Changes

- 1cd1015: Start a recorded example when selected and show its first recorded step before playback.

## 11.51.40

### Patch Changes

- 0fab322: Show each recorded SDK example in the same interactive agent timeline. Playback starts on request, with source highlighting and recorded output attached to its step.

## 11.51.39

### Patch Changes

- 13d18c2: Add optional native heading permalinks and explicit section IDs to Markdown documents.

## 11.51.38

### Patch Changes

- b205701: Restore the moving source line and corresponding SDK call during recorded example playback. Allow sites to omit the run receipt.

## 11.51.37

### Patch Changes

- cdb1ab0: Show a recorded command's stdout or tabular result before its expandable run details. Keep all source lines visible when a recorded example scrolls.

## 11.51.36

### Patch Changes

- Keep completed code lines highlighted and selectable while an answer streams. Literal replies render without starting the Markdown parser, and Markdown tables use the shared clipboard control.

## 11.51.35

### Patch Changes

- 41c88f0: Marketing: `HarnessStrip` becomes a selectable grid when its harnesses carry `capture` or `launchHref`, opening a panel with the harness's recorded terminal session, its provenance and one "Run it live" link; plain `hrefTemplate` link tiles keep working. New `TerminalReplay` plays an asciinema v2 recording in xterm.js (optional peer `@xterm/xterm`, loaded on first use) with play, pause, seek, input markers and compressed idle time. New `CliPlayground` replays recorded output for a short list of `tangle` commands beside a sign-in link. New `UseCaseCards` replays recorded runs as short stories that end in a template link.

## 11.51.34

### Patch Changes

- c56c23e: Add shared marketing sections with data-only content and layout props. Extend the example editor with featured tabs, recorded returns, result views and receipts.

## 11.51.33

### Patch Changes

- 5ef9813: `ExampleEditor` on a narrow screen no longer opens with its tab rows cut at the left edge. Each row scrolls the least that shows the chosen subject or job whole and starts on a whole label, measured against the row itself rather than the page.

## 11.51.32

### Patch Changes

- 93cf68c: Add `@tangle-network/ui/marketing` with `ExampleEditor`, the tangle.tools example editor moved from the website, and its stylesheet `@tangle-network/ui/styles/marketing.css`. It takes subjects, ideas and run-record URLs as props, so tangle.tools and sandbox.tangle.tools render one implementation.

## 11.51.31

### Patch Changes

- 22987a0: SettingsRow's inline layout no longer squeezes a short label to nothing beside a wide control outside a settings section: the label cell keeps its minimum content width (normally the label's longest word) and the control column gives up width instead. Wide rows are unchanged.

## 11.51.30

### Patch Changes

- b877f9c: Markdown ordered lists widen their marker gutter for their widest number, so a list starting at 391 (a one-line reply of "391.") no longer has its first digits cut by a clipping parent such as the reasoning row.

## 11.51.29

### Patch Changes

- 219d5be: Give each VirtualCommand opening its own native focus lifecycle while preserving consumer inspector handoff and Escape return after rapid same-value selection.

## 11.51.28

### Patch Changes

- 0c0d93e: Return native focus to the VirtualCommand trigger on Escape after rapid pointer selection and reopen, preserving nonmodal outside-action focus and popup motion.

## 11.51.27

### Patch Changes

- 248f5ff: Preserve the committed VirtualCommand choice and native input focus when reopening during popover exit after a search selection.

## 11.51.26

### Patch Changes

- 6996e75: Own measured VirtualList and add VirtualCommand with full-collection cmdk filtering and navigation, bounded option and group DOM, and separate highlight and committed selection. Sandbox's existing VirtualList path can forward this canonical primitive.

## 11.51.25

### Patch Changes

- c0ea6af: Keep running-status glyphs still under reduced motion, expose cmdk's exact public scorer and share command heading styling with virtualized owner compositions.

## 11.51.24

### Patch Changes

- d8acf16: Expose the maintained cmdk Command namespace through public primitives, with a token-based command-menu stylesheet for searchable pickers.

## 11.51.23

### Patch Changes

- d14e215: Reserve space for expandable-panel controls so they remain visible and never intercept controls in the panel content.

## 11.51.22

### Patch Changes

- df08ce7: Keep delegated previews readable across their own anchor, content and focused actions. Share the existing scoped CSS time reader with previews, canvas consumers and clipboard feedback; preserve zero and missing budgets and resolve scoped calc() values.
- 5219d82: Export the existing native event-stream lifecycle from hooks so imperative adapters share the hook's cursor, reconnect, terminal-event and cleanup behavior. Native retries now back off during outages; buffered streams retain their configured policy.
  
  Delegated hover anchors that attach after pointer entry now open through the same token delay as direct triggers.

## 11.51.21

### Patch Changes

- b1f7c14: Reconcile preferences changed by another tab while theme consumers are unmounted, retaining in-memory preferences when browser storage is unavailable.
- 66a2c78: Add configurable theme persistence and product attributes through the existing theme engine, and controlled accessible sorting on TableHead. Existing useTheme callers retain their default behavior.

## 11.51.20

### Patch Changes

- 9d50cbe: `FileTabs`: `onClose` is optional. Without it the tabs render no close buttons and Delete does nothing, for tab strips that only switch between files.

## 11.51.19

### Patch Changes

- 76fef41: `DropdownMenuContent` returns focus to its trigger without the keyboard focus ring when the menu closed after a pointer choice. Radix restores focus with a plain `focus()`, which Chromium draws as `:focus-visible`. Every bordered trigger therefore kept a ring after a mouse selection until focus moved elsewhere. A keyboard choice still shows the ring.
- 09487a5: Menu separators (`DropdownMenuSeparator`, `ContextMenuSeparator`, `SelectSeparator`) draw in `--border-strong` instead of `--border`. On the dark popover the old line measured 1.1:1 against its surface and disappeared, so a closing action such as Billing read as one more choice in the list above it. It now measures 1.8:1 in dark and 2.3:1 in light.

## 11.51.18

### Patch Changes

- df719a3: `timeAgo` counts days past 24 hours (`3d ago`) instead of hours.

## 11.51.17

### Patch Changes

- f84605b: Add `usePhone` and `PHONE_MEDIA` to `@tangle-network/ui/hooks`: the one phone breakpoint (767 px) a workspace switches to one region at a time on. sandbox-ui's `agent-inspector.tsx` and the Discovery viewer's `use-phone.ts` carried their own copies at 767 px and 1023 px; both move to this one.

## 11.51.16

### Patch Changes

- 09798b6: Restore `LiveDuration` and `RunRowStatusDot` in `@tangle-network/ui/run`. @tangle-network/sandbox-ui 7.0.2 imports both, so their removal in 11.51.14 broke consumers in a patch release.

## 11.51.15

### Patch Changes

- ab4348b: Restore `isOpen` (`@tangle-network/ui/run`) and `formatCost` and `formatCount` (`@tangle-network/ui/utils`). 11.51.14 removed them as unused, but the Discovery viewer imports them, so the removal broke a public API in a patch release.

## 11.51.14

### Patch Changes

- 40a98a3: Add `ExpandablePanel` to `@tangle-network/ui/primitives`: any panel can fill the screen in place, keeping its subtree, and Escape closes the top-most one after inner popovers, menus and dialogs.

## 11.51.13

### Patch Changes

- 919beef: The user's turn in `UserMessage` and `ChatMessage` is an indigo tint (`bg-primary/15`, foreground text) instead of the inverted foreground bubble, which rendered near-white in dark mode beside dark transcripts (run-page panel, 2026-11-04).

## 11.51.12

### Patch Changes

- e5f85bd: Preserve sequence zero when a named native stream reconnects; omit the cursor before any event arrives.

## 11.51.11

- Keep tool-row actions and navigation reachable after a hover preview. HoverCard uses its anchor for placement, preserves keyboard inspection, and dismisses previews when a nested control commits an action. Touch actions do not become hover intent.

## 11.51.10

- Render Runtime’s recorded `down` outcome as Failed; cancellation and no-winner remain Stopped.

## 11.51.9

- Share HoverCard intent and Popover positioning/focus, with existing DOM anchors and local theme containers for virtualized canvases.

- Share duration, clock, compact count, cost and UTC formatting through the pure `utils/format` export; remove private file/upload/chat formatters.

# @tangle-network/ui

## 11.51.8

- Retire mock-dependent component tests while preserving the real editor source-saving integration without callback spies. Component implementations and built exports are unchanged; packed-consumer and browser checks remain.

## 11.51.7

- Expose the existing retained report component and follow-tail modules without optional chat stores. Derive all build entries from the package export map.

## 11.51.6

- Expose the existing run-clock and status modules directly so minimal graph/server consumers do not load unrelated optional session stores.

## 11.51.5

- Render user-message times explicitly in UTC so server and browser hydration agree across timezones. Share one clock across run duration, stream age and graph readers; keep replay timestamps fixed and export the canonical open-state predicate.

## 11.51.4

- Normalize retained record lifecycle aliases through the shared status vocabulary; stopped and absent terminal states remain distinct from success.

## 11.51.3

### Patch Changes

- Share the native event-stream lifecycle and measured-content following between existing UI chat hooks and retained-run consumers; preserve buffered-stream retries, authenticated host transports and existing exports.

## 11.51.2

### Patch Changes

- d8990b5: Re-export canonical server-safe speaker grouping from AgentInterface; preserve every UI chat name. Record the adopted GTM heading reduction in the owning drift baseline.

## 11.51.1

### Patch Changes

- dfdfc77: Keep streamed blockquotes stable under host typography styles by suppressing generated quotation marks. Explicit quotation marks in Markdown content remain visible.

## 11.51.0

### Minor Changes

- ee52171: AgentTimeline folds a run of steps into one row: a `fold` item names what its tool calls did ("Read 6 files · Ran 2 commands", `foldSummary`) and opens to the rows; a failed call keeps the row in the failure ink with its error under it. A user bubble can fold a long message to its first `collapsedLines` lines, with a fade and a "Show more" inside the bubble. The bubble's hover time reads at 14px.

### Patch Changes

- d5798a3: FileTabs tells two open files with one name apart by the nearest folder that differs ("CHECK.md · route-a-lead-2"), and an inactive tab keeps a tab's slot with a 1px divider. A SegmentedControl's count reads at 14px in tabular figures.

## 11.50.3

### Patch Changes

- 7ff67c6: `Progress` passes its `value` to the Radix root, so the bar announces `aria-valuenow` and reads `data-state="loading"` or `"complete"`. Before this, a screen reader heard every bar as indeterminate whatever it showed.

## 11.50.2

### Patch Changes

- 035f031: `codePresentation.header` carries the header's type (`font-sans text-sm`), so a server-rendered code block header built from it shows its label and a text copy button in the header type, not the code font. The React `CodeBlock` label takes it from the header.

## 11.50.1

### Patch Changes

- 22512f2: `SpeakerHeader` keeps the responder's name whole on a narrow row: the `@handle` truncates first.
- d9ad4c2: `SpeakerHeader` draws its Answering and Failed glyphs with `RunStatusIcon`, and an `AgentTimeline` status card with tone `error` shows the failed glyph (`statusMeta("failed")`, CircleX) instead of the warning triangle. On a narrow row a speaker's handle now takes only the space its name and state leave, so the name never shows an ellipsis while the handle can still give way.

## 11.50.0

### Minor Changes

- dec4a5b: Settings gaps found while adopting the settings system (#414, #415, #422):
  
  - `SettingsNote`: a line or block of a `SettingsSection` that is not a row (an empty list, a loading line, a notice, a refusal, or a figure such as a `MetricStrip`), on the rows' gutters and divider, with `tone` (`default`, `muted`, `warning`, `danger`) and `role`. Warning and danger lead with a glyph.
  - `SettingsListItem` takes `tone` (a `StatusTone`): the state leads with the tone's glyph in its ink, and its text keeps its colour.
  - List titles and meta, and row values, keep a URL, address or event name whole: it moves to the next line, and one wider than its column breaks only at its punctuation.
  - `MetricStrip columns={2}`, one column below `sm`.
  - `bindSettingsNav` in `@tangle-network/ui/presentation` binds PageShell's settings nav in any host, React or server-rendered. A plain click on a link to another document marks it current at once; a back-forward restore shows the link the page left.
  - A host whose page scrolls under its own sticky header sets `--tangle-settings-sticky-top`, and the settings nav sticks below it.
  - A labelled `CopyButton` uses the header's sans 14px type instead of the code font.
  - `Progress` takes `tone` (`neutral`, `success`, `warning`, `danger`), filled with that status ink.

## 11.49.0

### Minor Changes

- 29e2a49: `statusMeta(status)` returns the one `{ label, icon, token }` for Running, Waiting, Needs you, Done, Failed, Stopped, Idle and Unknown, and `RunStatusIcon` draws it on the 16px lucide grid at stroke 1.75. `runStatus` maps the vocabularies ui already speaks (completed, error, attention-needed, cancelled …) and reads anything else as Unknown. Failed is always CircleX; only Needs you takes the warning amber; Running breathes on `--motion-ambient` instead of spinning. `RunPhaseList`, `ExpandedToolDetail` and `RunGroup` render their status through it, so a failed phase reads "Failed" with CircleX and a finished run reads "Done" with CircleCheck.

## 11.48.0

### Minor Changes

- 182708a: `@tangle-network/ui/chat` adds `partitionBySpeaker` and `SpeakerHeader` for a turn addressed to several agents. `partitionBySpeaker(parts)` splits one assistant turn's parts by responder: a stored row by position after each speaker part, a live stream by each part's `speaker` tag, and a repeated speaker part carries that responder's end state. `SpeakerHeader` is the author line with the agent's handle and its state: answering, done (silent) or failed. `MessageAuthor` now renders children after the name and role.

## 11.47.0

### Minor Changes

- 99cf964: A windowed transcript keeps the chat's rhythm and edge. `AgentTimeline` now renders through two new exports, `AgentTimelineColumn` (the centred reading column) and `AgentTimelineStep` (one row with the gap its neighbour pair calls for, from `agentTimelineStepKind`), so a consumer that virtualizes a long transcript renders its rows inside one column instead of one `AgentTimeline` per row.
  
  `RunRowShell` (and so `InlineToolItem` and `InlineThinkingItem`) marks a failure on the row's own glyph, tinted to the danger ink beside the tool's name, instead of a red dot at the row's far edge. `data-run-row-status="error"` moves to the glyph slot. The collapsed error line, the hover duration, an opened reasoning body, a user message's timestamp row and the "Show more steps" toggle read at `text-sm` (14px) instead of 10–12px.

## 11.46.0

### Minor Changes

- 7924be7: SegmentedControl (row): the selected segment is a raised thumb on one quiet well instead of a tint inside an inset ring, the track uses the hairline border token, and the control is 36px tall so it sits inside a 44px toolbar with air above and below.

### Patch Changes

- 9bd1487: RunRowShell shows its description (the file, command or query) at every width, truncated, instead of hiding it below 640px, where a transcript read as a column of bare verbs ("Read", "Read", "Shell").

## 11.45.0

### Minor Changes

- 14a7a9e: FileTabs: the active tab paints the card plane and covers the strip's baseline, so it joins the content below it; the close button sits inside each tab; long names are cut in the middle so their end and extension stay readable. The strip is a `tablist` with one tab stop: arrow keys, Home and End move the selection, and Delete closes the focused tab. New `label` names the list (default "Open files"). A host whose own border is the baseline passes `shadow-none`, as FileArtifactPane does.

### Patch Changes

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

## 11.44.1

### Patch Changes

- 5ef0ec4: Update runtime dependencies (Radix primitives, lucide-react, marked, motion, shiki) to their latest versions.

## 11.44.0

### Minor Changes

- e19c28a: Add read-only `value` and optional `mono` presentation to SettingsRow while preserving children, the public props interface, and control message wiring. Value rows use the inline layout and stack in narrow cards; rows without a value keep their existing layout.

## 11.43.0

### Minor Changes

- aa8a429: Add `ComplianceBadge`, the single compliance claim every public surface renders. It defaults to `status="ready"` ("HIPAA-Ready", outlined); HIPAA's `status="compliant"` ("HIPAA Compliant", filled) is reserved for after the documented launch gate closes per compliance/policies/hipaa-security-program.md. `product="soc2"` consolidates the website's bespoke badge: SOC 2 Type II is an attained audit (compliance/evidence/2026-09-01-final-audit), so its `status="compliant"` copy "SOC 2 Type II" is legitimate to render today, with plain "SOC 2" as the ready form.

## 11.42.0

### Minor Changes

- 1160d59: Add hand-rolled SVG chart primitives. `SeriesSparkline` and `MetricChart` (exported from `@tangle-network/ui/primitives`) draw viewBox-scaled line charts with `currentColor` against theme token classes — no chart dependency, no hardcoded hues, dark-mode correct. `MetricChart` adds y gridlines, x date ticks, dual-series (`value2`) support and dashed reference lines. The React-free series math (`normalizeSeries`, `seriesExtent`, `seriesScale`, `periodDelta`, `seriesMean`, path builders) lives in `src/lib/series.ts` and is re-exported from primitives; `chartPresentation` joins the shared presentation map. Period deltas are measured relative to the latest measurement, never the wall clock. Named `SeriesSparkline` to stay distinct from the sample-index `Sparkline` already exported by `@tangle-network/charts`.

## 11.41.0

### Minor Changes

- 13f5880: HoverCard and Breadcrumb: two high-value shadcn-convention components our products needed.
  
  HoverCard: a rich hover preview (person, product, record) on the L4 overlay surface, lazy-mounted, Radix-backed. The face of every @mention, vendor name, and staff reference in a chat thread.
  
  Breadcrumb: workspace navigation depth as one scrollable line — each crumb is a link except the last, which is the page. Fade-masked on narrow viewports, not wrapped.

## 11.40.2

### Patch Changes

- c22e1b3: PageShell `measure="settings"` re-centres the phone section strip only when the current link changes. Scrolling or tapping an arrow to the first or last section now sticks instead of snapping back to the current link.

## 11.40.1

### Patch Changes

- af0c788: Give Button, Input and SelectTrigger a shared 44px minimum in both dimensions on coarse primary pointers, including compact density. Icon buttons keep a square 44px touch target. Fine-pointer sizes and the existing field text floor are unchanged.
  
  Name UploadProgress retry and remove actions after their file, and render them with the shared ghost icon Button for consistent focus and hit areas. Actions remain non-submitting buttons; retry is available only for failed files.

## 11.40.0

### Minor Changes

- 63e1e7e: Add the settings atoms to `@tangle-network/ui/primitives`, so every product's settings page draws from one owner:
  
  - `Field` and `fieldMessageId`, promoted from Agent App's profile form with the same API. The info tip is a bare `Button` with a 44px hit area on coarse pointers.
  - `SettingsRow`: `inline`, `compact` and `stacked` layouts; a save status after the label, announced politely; an error (with optional Retry) or a lock reason that replaces the description, describes the control and marks it invalid. No className sizing hooks.
  - `SettingsSection`: a `Card` with a 16px title, an anchor `id`, a `danger` tone, top-right actions and a footer on the muted plane.
  - `SettingsList` and `SettingsListItem`: subgrid-aligned leading, state, action and menu columns. The item's one at-rest `action` is an outline button, so it never reads as the state; with a `disabledReason` it stays focusable, does nothing and shows the reason under the meta. Destructive actions go in the ⋯ menu, where an unavailable item stays focusable with its reason.
  
  `Button` gains `variant="destructive-outline"` for a destructive action at rest, such as a danger section's "Delete project…". `Avatar` gains `size` (`sm` 32px, `md` 40px by default). `Switch` keeps its 36 x 20 track and gets a 44px hit area on coarse pointers, like the info tip.
  
  Rows and lists answer to their card's width: below 34rem rows stack and list items become two lines with the state under the title.
  
  `PageShell` gains `measure="settings"` and a `header` slot. The settings measure is a 48rem column of cards with a sticky 13rem section column once its frame is 60rem wide, and a sticky 56px tab strip below that which keeps the current tab in view by scrolling the strip only, including when the links are replaced or the web font swaps. Without navigation it is the 48rem column alone. Its `className` goes on the frame, so a `max-w-*` bounds the width the layout answers to.
  
  The reading layout adds its 13rem navigation track only when it has a navigation, so an article with a header or an outline but no navigation no longer drops into that track. Every existing export is unchanged.

## 11.39.0

### Minor Changes

- f10bf8a: Support TooltipContent portal={false} for content that belongs to its local container. Keep the default portal, shared Content/SurfaceMotion owner, positioning, forwarded refs, asChild and Root state APIs.
  
  Preserve the caller as the asChild slot target when Radix adds accessibility content.

## 11.38.2

### Patch Changes

- b33914e: Keep accepted Tooltip reopens open while exit content is retained. Preserve controlled/defaultOpen APIs, native disabled-trigger descriptions and sibling-tooltip dismissal through the shared Root owner.

## 11.38.1

### Patch Changes

- c049dc4: Bound shared surface dismissal by its scoped role deadline so missing CSS animation events cannot strand Radix cleanup or focus return. Preserve retained motion values on reopen.

## 11.38.0

### Minor Changes

- f115dda: Wizard: the shared multi-step flow primitive. Compound composition (`<Wizard.Step>`), uncontrolled by default with a controlled escape hatch, per-step primary actions with async gating, mobile-first progress, themed by the existing semantic tokens. The end of bespoke stepper markup across products.

## 11.37.0

### Minor Changes

- c01503e: Share canonical syntax highlighting, exact-copy feedback and accessible code-tab behavior with Hono. Extend CodeBlock with language examples and request/response/error metadata; add API schema presentation without API-specific data.

### Patch Changes

- 6087148: Pin the shared surface motion runtime to the compatible maintained dependency chain so consumers can retain their existing package-age policies.
  
  Route Popover through the shared interruptible surface owner and apply the shared control transition to bare buttons.
  
  Restore native copy announcements on binding cleanup and omit orphaned tab relationships for a single example.

## 11.36.0

### Minor Changes

- 19a10d9: Extend PageShell reading slots, Heading and PageHeader opt-in presentation, and Button display size. Publish React-free primitive presentation classes and native-dialog binding for Hono without changing existing control defaults.

## 11.35.0

### Minor Changes

- 19e3cd6: SegmentedControl: a strip whose options outgrow it now shows a chevron at each edge with options past it, instead of an edge fade that a host's inline padding or a cut between two options made invisible. The chevrons page the strip on click or tap and take no room in the row. The selected option is kept fully in view clear of the chevrons, and this now also works for a row control a host made scroll with `flex-nowrap overflow-x-auto`.

## 11.34.0

### Minor Changes

- d81b6ec: The rich Markdown editor writes back the file's own bytes. Opening a file and leaving it reports no change; an edit changes only the edited span, keeping list markers, emphasis delimiters, escapes, setext headings, reference links and blank lines as written. Blocks the editor has no node for (GFM tables, raw HTML, images, task lists, link definitions) are shown read-only and kept verbatim, so opening Edit no longer flattens a table into one paragraph.
  
  `DocumentEditorPane` and `FileArtifactPane`'s `editor` option take `dirty`, so a host that tracks unsaved edits itself drives the save state and the Save button. The pane shows one save state at 14px ("Unsaved changes", "Saving…" or "Saved"), shows Save only while there is something to save, and saves on Ctrl+S / Cmd+S.

### Patch Changes

- 0b915b2: Markdown tables contain their copy control's screen-reader status line. The card is now `relative`, so a table deep inside a scrolling panel no longer stretches the page past the viewport and lets a wheel scroll the whole app away.
- 2d96408: InlineThinkingItem previews reasoning as plain text (no `**` or `#` marks), and takes `openWhileActive` (default true) so a product can keep a live reasoning row closed until the reader opens it. Adds `plainTextFromMarkdown` to the utils.

## 11.33.0

### Minor Changes

- 03c7da0: Surface ladder and one interaction language.
  
  Brand: Hospitality gets a stepped ladder (light page 91.6, white cards with a two-layer shadow, raised 95.6; dark page 16.9, card 31.1, raised 37.9 with a top highlight, popover 42.0), field wells that are always the opposite step from their parent, a 3:1 `--field-border`, darker muted text, and status fills retuned for its planes (success, warning, danger, neutral). Dark accent text (#b2dbc2) and the dark destructive red (0 80% 88%) are lifted so they keep 4.5:1 on the lighter raised and popover planes. New tokens `--hsl-raised`, `--hsl-raised-2`, `--well-page`, `--well-card`, `--well-raised`, `--well-raised-2`, `--well`, `--field-border`, `--shadow-raised`, `--shadow-well` and `--edge-highlight` default to the plain spine, so other themes look as before. Shared `--ix-hover`, `--ix-hover-border`, `--ix-press`, `--ix-after`, `--ix-sel-ring`, `--ix-sel-bg` and `--ix-hover-bg` derive from `--hsl-ring`. A `[data-slot="card"]` rule re-declares `--card` and `--well` per card level.
  
  UI: new `ixControl`, `ixControlAfter`, `ixControlSoft`, `ixField`, `ixSelected`, `ixTabUnderline` and `ixRow` (exported from `@tangle-network/ui/utils`) give hover, press, after-click and selected states in the focus ring hue; the keyboard focus glow is unchanged. Button, Input, Textarea, `focusFieldWithin`, SelectTrigger/Item/Content, DropdownMenu content and items, Card, SegmentedControl and TabsTrigger apply them. Card renders `data-slot="card"` with `--edge-highlight` + `--shadow-card`, gains `interactive`, and CardDescription clamps at two lines. Select and DropdownMenu content paint the popover level. See docs/surfaces-and-states.md.

## 11.32.2

### Patch Changes

- 07e7a78: tangle-drift ignores CSS comments when counting header_height_literal and transcript_type_override, and no longer counts a step-progress bar (`.steps-bar`) as a header row. UI's RunGroup sets its Markdown with the shared TRANSCRIPT_TEXT instead of a fixed 15px / leading-7, so a run reads at the transcript scale.

## 11.32.1

### Patch Changes

- c94bde7: Fix shared defects from the Hospitality design audit.
  
  Brand: dark `--destructive` is now a light red carrying dark ink (`0 90% 77%` on `0 60% 10%`), so `text-destructive` clears AA (at least 4.5:1) on the canvas, card, popover and muted planes of every dark theme; it measured 2.5:1 on Hospitality's dark card. Destructive fills keep their foreground at 8:1. The `--font-sans` and `--font-display` stacks name `"Inter Variable"` ahead of `"Inter"`, and the README now recommends `@fontsource-variable/inter` so apps render every weight the scale uses. Brand still loads no fonts itself.
  
  UI: the `tabs` SegmentedControl scrolls the selected tab into view inside the strip (never the page) and fades the edge that has more tabs past it; tab items take a 44px hit height on coarse pointers; labels keep one weight in both variants, so changing the selection no longer shifts the row. SelectTrigger values end in an ellipsis with a gap before the chevron instead of clipping mid-glyph. Plain-text code fences (`text`, `txt`, `plain`, `plaintext`) show no language label.

## 11.32.0

### Minor Changes

- 02b2d30: One shell header height and one transcript type scale. Brand adds `--shell-header-height` (56px, utility `h-shell-header`) and `--shell-inset-gutter` so every shell header row shares one bottom divider, and `--transcript-font-size` / `--transcript-line-height` with the `tangle-transcript-text` rule. UI's `AgentTimeline`, `UserMessage` and `ChatMessage` set the person's and the agent's message text with the same `TRANSCRIPT_TEXT` treatment (exported), so they differ only by alignment and surface; an agent message no longer renders at a different leading from the person's. `tangle-drift` gates two new metrics: `header_height_literal` (a header row given its own height) and `transcript_type_override` (product CSS restyling transcript text).

## 11.31.3

### Patch Changes

- 58bce3d: FilterField labels read at 14px (`text-sm`) instead of 12px, so a toolbar's field labels meet the same type floor as the controls beside them.

## 11.31.2

### Patch Changes

- 7789ba9: The Markdown table card and link chips now out-rank `.tangle-prose` rules inside the renderer. A consumer that ships an older copy of those rules no longer turns the table into its own scroller, adds cell borders, left-aligns figure headers, or underlines and recolors chips.

## 11.31.1

### Patch Changes

- 05857b3: The `.tangle-prose` table rules (`display: block`, a sideways scroll on the table itself, and cell borders) now skip the Markdown table card, which marks its table `data-markdown-table` and scrolls inside its card. The prose link color and underline skip link chips (`data-link-chip`).

## 11.31.0

### Minor Changes

- f09ecc4: Chat-grade components:
  
  - **Markdown tables** render as cards with a header row, subtle row lines, right-aligned tabular figures, a Copy CSV control, and horizontal scrolling inside the card on narrow screens.
  - **Code blocks** highlight with Shiki in Brand's syntax colors, name their file from the fence (`title="src/x.ts"`, `ts:src/x.ts`, or a bare path), and render single-line fences as blocks. react-syntax-highlighter is no longer a dependency.
  - **Link chips:** a host can render links to known objects as icon chips with `Markdown`'s new `linkChip` resolver.
  - **Run components:** `ui/run` adds `TaskList` (status pills, with priority shown only when tasks differ), `ApprovalCard` with `ApprovalDiffSummary` (plain-language title, plan step, files with +/− lines, raw input behind Details), and `RunPhaseList` (tool runs grouped by step, one line each).

## 11.30.2

### Patch Changes

- df8514f: `Toolbar` keeps its filters at content width on one `lg` line while they fit, and gives search the rest between a 16rem floor and `max-w-sm`. The even split had clipped the Assets bar's third field (Schedule for) at the scroll edge at 1440px while search sat at 384px. Filters now shrink and scroll only once search is at its floor.

## 11.30.1

### Patch Changes

- 0b6d379: `Toolbar` wraps its filters below `lg` instead of scrolling them as one line, so a phone shows every filter: at 390px the second select had started at 403px, off screen. From `lg` up the filters still share one scrollable line. `SidebarDropZone` sets its title on the label size (`--font-size-label`, 14px) and its description on the help size (`--font-size-help`, 12px) instead of 12px and 10px literals, and `UploadProgress` sets its size and error lines on the help size.

## 11.30.0

### Minor Changes

- e53977b: Add `RadioGroup` and `RadioGroupItem` (Radix), drawn like `Checkbox` so single- and multiple-choice lists read as one family, to replace native radio inputs.

## 11.29.0

### Minor Changes

- 1cc87f0: Add `Calendar` (a keyboard-navigable month grid), `DatePicker` (a control-scale trigger that opens it and reports `YYYY-MM-DD`, shown in the viewer's locale instead of a `mm/dd/yyyy` mask) and `TimeSelect` (a Select of `step`-minute slots reporting `HH:MM`) to replace native date and time inputs. `Button` gains `variant="bare"`: the shared focus ring and disabled behavior for rows, tiles and pills that draw their own layout. Fields read their fill from `--field-surface` (default the field well), and `Toolbar` sets it to the card surface, so filters on the page canvas render as raised controls.

## 11.28.2

### Patch Changes

- 9f4d5b8: A file `Input`'s selector button inherits the field's text size, so `sm`, `lg` and coarse-pointer file inputs no longer keep a 14px button.

## 11.28.1

### Patch Changes

- 084cd75: A Markdown image without alt text now gives its full-size link the accessible name "Open image full size".

## 11.28.0

### Minor Changes

- 5f50a1b: Put `Button`, `Input`, `Textarea` and `SelectTrigger` on one control scale: `sm` 32px/12px text, `md` (default) 36px/14px, `lg` 44px/16px, read from Brand's control tokens with pixel fallbacks. Visible changes: a default `Input` is now 36px (was 44px) with 12px side padding (was 16px), matching the default `Button` and `SelectTrigger`; `Input` `sm` is 32px (was 36px) and `lg` 44px (was 48px); `SelectTrigger` uses the `rounded-lg` corner at md and gains `sm|md|lg`; `Button` `lg` text is 16px (was 14px); fields render 16px text on a coarse pointer so iOS does not zoom on focus. `Button` adds `md`, `icon-sm` (32px) and `icon-lg` (44px). New `HelpText` (`tone="hint" | "error"`, 12px) renders `Input` and `Textarea` hints and errors (were 14px); `Label` reads `--font-size-label`. `compact`, `touch` and `xl` are unchanged.

## 11.27.0

### Minor Changes

- 3ceb5fc: Markdown images open full size in a new tab, and an image that is unsafe or fails to load renders a labelled "Image unavailable" placeholder instead of the browser's broken-image icon. Images already wrapped in a Markdown link keep that link.

## 11.26.0

### Minor Changes

- 950b7ca: `./files` gains document primitives. `PdfViewer` renders a PDF's pages to canvas with pdf.js, so a file reads the same on Android Chrome and iOS Safari as on a desktop: a scrolling column of pages with page navigation, zoom, fit-to-width and Download, one toolbar row at 360px, and only the pages near the screen holding a canvas. `FilePreview` and `FileArtifactPane` now show PDFs through it. `pdfjs-dist` (6.x) is a new optional peer, reached only through a caught dynamic import; without it, or when a file will not open, the viewer says why and falls back to the browser's `<object>` viewer and then a download card. `configurePdfViewer({ workerSrc, assetsUrl })` sets the page-wide worker and the decoder assets that scanned pages need; with neither, pdf.js runs on the main thread and no CDN is contacted. `FileCard` describes one file with its kind, size, date, uploader and actions, and replaces FilePreview's private download card. `FileList` is a flat document list whose rows open, download or delete a file and hand the host's own record back.

## 11.25.0

### Minor Changes

- cf29d7e: Chat transcripts can carry more than one person beside the agent, such as a client and an attorney. `ChatMessage`, `UserMessage` and `AgentTimeline` message items take an optional `author` (`ChatAuthor`: `id`, `name`, optional `role` and `avatarUrl`), and `ChatMessage`, `UserMessage` and `AgentTimeline` take the reader's `viewerId`. The reader's own messages keep the end-aligned inverse bubble. Anyone else's sit at the start on a card under a `MessageAuthor` line: avatar (image, or initials on a tone keyed to the author's id), name, and role tag. An agent's author line opens its turn in `AgentTimeline` and is not repeated after each tool row. Without `author`, every component renders exactly the markup it did before. `MessageAuthor`, `isViewerMessage` and `ChatAuthor` are exported from `./chat`, and `ChatAuthor` from `./types`.

## 11.24.0

### Minor Changes

- 6098fc6: Pagination: add a link mode for lists paged by URL. Pass `hrefFor` (zero-based page in, URL out) instead of `onPageChange` and each enabled control renders as a link, through `linkComponent` (default `"a"`) when a router link is needed. The current page carries `aria-current="page"`, and a disabled previous or next renders as a `<span aria-disabled="true">` with no `href`. `PaginationProps` is now a union of `PaginationButtonProps` and `PaginationLinkProps`; button mode is unchanged.

## 11.23.0

### Minor Changes

- 57f4e3d: `Tag` takes `wrap` to break a long label across lines instead of truncating it, for text that must be read in full without a hover (model-written part names on a phone or on paper).

## 11.22.3

### Patch Changes

- 191de4b: Switch: draw the on state as an `--accent-text` track carrying a `bg-card` thumb. The `bg-primary` track measured 2.4:1 against the dark card and canvas, and its `bg-background` thumb 2.5:1 against the track, so a checked switch did not clear the 3:1 non-text floor in dark themes. Accent text clears 3:1 against the card and the canvas in every theme, which `@tangle-network/brand` now asserts per theme.

## 11.22.2

### Patch Changes

- e78325b: Input, Textarea, Select and the terminal prompt draw placeholder text in `--text-dim`, the faintest text tier, instead of `muted-foreground`. An empty field's example text no longer looks like an entered value; `--text-dim` still clears 4.5:1 on the field well in both themes.

## 11.22.1

### Patch Changes

- eb11ddd: Switch: draw the off state as an outlined track with a filled thumb in `muted-foreground`, which clears 3:1 against the card and the canvas. The old filled `bg-input` track and `bg-background` thumb looked like one flat shape in both themes, so an unchecked switch could not be seen.

## 11.22.0

### Minor Changes

- 17162d7: Metric accepts an optional decorative `icon` before its label. EmptyState accepts `titleAs` (h2, h3 or h4) so the title follows the page outline. CopyButton is a `type="button"` with an `aria-label` and a polite status announcement when the copy succeeds, and its check icon uses the success text token. The CodeBlock header label renders at `text-xs` (12px) instead of one pixel below it.

## 11.21.0

### Minor Changes

- a69c72f: Add `Pagination` (zero-based `page`, `pageCount`, `onPageChange`; a constant number of page slots with first and last always reachable) and `Alert` with `AlertTitle` and `AlertDescription` (Brand status tones plus `neutral`). `SegmentedControl` options take `testId`, and the group takes `data-testid`.

## 11.20.0

### Minor Changes

- 24ea445: IconTile gains `xl` (64px) and `2xl` (80px) sizes for page and profile headers, so an app can show an entity's face at header scale without a local avatar component.

## 11.19.0

### Minor Changes

- 7828921: Add `Popover` (with `PopoverTrigger`, `PopoverContent`, `PopoverAnchor`, `PopoverClose`), `Collapsible` (with `CollapsibleTrigger`, `CollapsibleContent`), `AlertDialog` (with `AlertDialogTrigger`, `AlertDialogContent`, `AlertDialogHeader`, `AlertDialogFooter`, `AlertDialogTitle`, `AlertDialogDescription`, `AlertDialogAction` with a `tone="destructive"` option, `AlertDialogCancel`), `ContextMenu` (the `DropdownMenu` item set, plus `tone="destructive"` on `ContextMenuItem`) and `Slider` (one thumb per value, `thumbLabels` for accessible names) to `@tangle-network/ui/primitives`, on Brand tokens. Apps that kept shadcn CLI copies of these five can import them instead.

## 11.18.0

### Minor Changes

- a53b246: Add the `super` and `super-light` named themes for SUPER: warm green-grey surfaces with a forest action colour. Button, selection and accent-surface tokens follow the forest fill. Status and category tones are inherited. `ThemeToggle` keeps the pair when it switches modes.
- a627055: Add `Checkbox`, `Separator`, `Sheet` (with `SheetTrigger`, `SheetContent`, `SheetHeader`, `SheetFooter`, `SheetTitle`, `SheetDescription`, `SheetClose`) and `Tooltip` (with `TooltipProvider`, `TooltipTrigger`, `TooltipContent`) to `@tangle-network/ui/primitives`, on Brand tokens with the shared focus treatment. Apps that kept shadcn CLI copies of these four can import them instead.

### Patch Changes

- e05254d: `useTheme()` and `ThemeToggle` keep Brand's new `agents` / `agents-light` named pair within its family when switching mode.

## 11.17.0

### Minor Changes

- ff1cb8b: Add `Tag`, `Chip` and `IconTile` on brand's categorical tones, plus `toneFor`, `CATEGORY_TONES` and `TONE_CLASSES`.
  
  - `Tag`: a static label (tone, `soft` or `outline` emphasis, `sm` or `md`), squared off so a category never shares the status pill's round silhouette. `onRemove` adds a native, named remove button.
  - `Chip`: a native button. Without `selected` it is an action chip; with `selected` it is a filter or toggle with `aria-pressed`, and a selected chip shows a check, a stronger border and a deeper fill, never colour alone.
  - `IconTile`: a square identity mark that falls back from an image to a glyph to initials, with a stable tone derived from the name. Decorative unless `label` is given.
  
  `StatusPill` remains the one status primitive. `Badge`'s sandbox lifecycle variants (`running`, `creating`, `stopped`, `warm`, `cold`, `deleted`) are deprecated compatibility over the status triples: `running` now paints success (was teal), `creating` info (was violet) and `warm` warning (was orange). No export is removed.

## 11.16.11

### Patch Changes

- cbfa303: A terminal output whose height cap hides lines ends in a "Show all stdout (N lines)" control that shows the rest in place, so a region that stops flush with its frame no longer hides that more output exists.

## 11.16.10

### Patch Changes

- 06b665d: A closed terminal command is two lines of plain text that end in an ellipsis when cut, with the whole command in its title, so a reader can see that text is missing. Terminal output wraps on every width again: scrolling it sideways on a phone clipped columns with no sign that more was there.

## 11.16.9

### Patch Changes

- 272704e: On a phone, terminal output keeps its own lines and scrolls sideways inside the block, so listing columns stay aligned and hashes and URLs are not split mid-token. A closed command shows at most two lines at every width.

## 11.16.8

### Patch Changes

- c8ab512: A terminal command whose tool reported an error with nothing recorded about the command shows its "tool reported error" badge in the warning tone and sans type, so it reads as a status rather than metadata. Red stays reserved for a nonzero exit, a timeout or a signal.

## 11.16.7

### Patch Changes

- 083c632: A closed terminal command has no border, so it reads as the same kind of row as the other tool calls beside it. On a phone its exit badge takes its own line under the command, so the command keeps the row's width. A tool error with nothing recorded about the command reads "tool reported error", which states what is known.

## 11.16.6

### Patch Changes

- 74fbea5: A closed terminal command is a quiet bordered row on the surface it sits on, and turns into the dark terminal only when opened, so a list of commands no longer reads as a stack of black bars. Red is kept for evidence the command failed: a nonzero exit, a timeout or a signal. A tool that reported an error with nothing recorded about the command shows a neutral "tool error" badge. A command wraps between its tokens, so `--short` is no longer split at its hyphen; a token wider than the line still breaks, and the copied text is unchanged. The status pill marks a failed state with a cross instead of a slashed disc, which read as "disabled".

## 11.16.5

### Patch Changes

- 44ce397: Let model tool-schema converters accept the OpenUI node schema: container `children` no longer declares a nonempty minimum, which formed a required recursive loop that opencode rejected for `render_ui`. The persistence gate still rejects an empty stack, grid, or card children list.

## 11.16.4

### Patch Changes

- 11fbba5: Chat text renders at the 15px body size. The user bubble, assistant prose, legacy `ChatMessage` and thinking timer wrote their size tokens as `text-[var(--font-size-…)]`, which Tailwind compiles to a color, so assistant prose fell back to the Markdown default of 14px and the user bubble inherited 16px. They now use `text-[length:var(...)]`, and the dist check fails on the untyped form.
  
  The streaming caret follows the last word instead of starting a new line. A code block that scrolls sideways takes keyboard focus as a named region (axe `scrollable-region-focusable`). The Show more toggle under a tool's output or error sits inside the card's inset instead of against its edge.

## 11.16.3

### Patch Changes

- 0132f5c: Terminal blocks wrap a long command, stdout and stderr at spaces first and break inside a token only when the token is longer than the line. `break-all` split `factory-playground` and `git` mid-word on a phone.
- a95c717: Each scrollable terminal output region carries `role="region"`, so its `aria-label` (stdout, stderr, error) names a landmark screen readers announce. A label on a bare `<pre>` is prohibited ARIA, and axe flagged it on the platform run page.

## 11.16.2

### Patch Changes

- 74e6dfb: `CommandPreview` output regions are keyboard-focusable and labelled (stdout, stderr, error), so a long output that scrolls inside the block can be scrolled without a pointer (WCAG 2.1.1; axe `scrollable-region-focusable`).

## 11.16.1

### Patch Changes

- c59ed11: `CommandPreview` prints a failed command's text once when the producer persisted it as both the output and the error.
  
  It also reads a JSON string as a `{ stdout, stderr, exitCode }` envelope only when every key is an envelope key, so a command whose own output is JSON with a `stdout` field is shown as printed, and an `error` status turns the exit badge red even when the retained exit code is 0.

## 11.16.0

### Minor Changes

- 14c9406: `CommandPreview` renders a shell command as a terminal block: a `$ command` prompt line with its exit status, and stdout and stderr in separate regions on a dark inset that keeps its contrast in both themes. It reads the plain-string output a workflow persists as well as `{ stdout, stderr, exitCode }`, shows an exit-code badge only when a code is known, and is collapsed until opened (`defaultExpanded` opts out; the expanded tool row passes it).

## 11.15.3

### Patch Changes

- 2ecce2e: Cancel pending toast auto-dismiss timers when a toast is dismissed or its provider unmounts.

## 11.15.2

### Patch Changes

- 11d515d: Keep file-tree selection callbacks current after rerenders and synchronize controlled selection through the native item API.
  Closing a file clears its selection so the same file can be opened again.

## 11.15.1

### Patch Changes

- 34c2d3c: Retain non-empty synthetic text as labelled, plain-text Application notes in both transcript presentations. Preserve note ordering and synthetic-only messages without merging notes into user speech, parsing them as OpenUI, or counting them as agent responses. Existing public component props and callbacks are unchanged.

## 11.15.0

### Minor Changes

- 1327903: Use scoped recessed field fills, readable link-action ink and time-valued control motion. Add opt-in compact/touch control sizing and three-to-six-column MetricStrip presets that own their separators. Preserve existing sizes, imports and interaction contracts; wrap metric content and retain numeric-zero qualifiers as descriptions.

### Patch Changes

- cb72f8d: Give the shared Select its designed states by default: accent border and surface while open, a rotating chevron, the dropdown shadow on the menu, and accent focus and checked rows with an accent checkmark. Consumers no longer need per-app overrides to avoid a flat menu.

## 11.14.0

### Minor Changes

- 999438e: Add DialogContent hideCloseButton with a false default. It hides only the built-in close button, preserving Radix dismissal handlers, explicit close actions, variants and refs. Callers that require an explicit choice must still guard Escape/outside events and provide an accessible cancel or completion action.

## 11.13.1

### Patch Changes

- 5cbda07: Load the full Highlight.js syntax renderer only when a code block mounts.
  Keep code readable until highlighting arrives, and leave prose-only Markdown free of syntax-engine requests.

## 11.13.0

### Minor Changes

- 11a29e6: Port Sandbox's Heading and PageShell into the generic UI package. Use one
  Heading renderer for page and card titles; preserve existing PageHeader inputs
  and map the existing Sandbox inputs. Normalize card padding, keep hover
  decorative, support explicit card title levels, and make table-wrapper
  accessibility configurable with a wrapper opt-out for caller-owned scrolling.

### Patch Changes

- 805a2d1: Repair Input and Textarea accessibility relationships with stable generated IDs, shared Label styling, merged descriptions, and invalid state. Keep hints available alongside errors. Preserve Button action names and form defaults while enforcing disabled/loading behavior for native and slotted controls, exposing busy state, and respecting reduced motion.
- ac3344e: Use canonical Brand colors for the RichFileTree background, search field, rows, hover, border, and focus ring in light and dark themes.
- 48b9dcf: Keep Brand dark-default while exporting a checked, generated light-default compatibility stylesheet. Re-resolve shared aliases and syntax colors at nested mode boundaries, retain named identities, and make ThemeToggle SSR-, storage- and system-change-safe. CodeBlock now uses scoped semantic CSS variables with immediate browser recoloring.
- fe145f8: Preserve UI output modules so unused heavyweight exports can be removed through existing package entrypoints, retaining the legacy primitives CodeBlock export. Add packed-consumer import-boundary, compatibility, and controlled bundle-layout comparison checks.

## 11.12.0

### Minor Changes

- c7953d8: Allow document and file editors to compare controlled drafts against a separate persisted baseline.
  This preserves unsaved changes when a host switches between Source and Rich views.

## 11.11.8

### Patch Changes

- dc29f33: Use semantic theme colors for inline code in Markdown and the InlineCode primitive.

## 11.11.7

### Patch Changes

- cad5ba2: Use inverse theme colors for user messages and leave assistant prose unboxed across the shared chat renderers.

## 11.11.6

### Patch Changes

- f58fc3d: Resolve the file tree theme peer without changing the diff theme context.

## 11.11.5

### Patch Changes

- 688868d: Add sanitized heading IDs and URL transform forwarding for Markdown rendered in OpenUI artifacts.

## 11.11.4

### Patch Changes

- 720de9a: Normalize the shared neutral palette and regenerate standalone chart tokens so charts follow the palette. Make user message cards wrap in narrow layouts.

## 11.11.3

### Patch Changes

- 717bb42: Pass Markdown URL transforms through file and rich editor previews.
- 4c8afe1: Export the renderer's OpenUI JSON schema and validator, and show unsupported saved nodes explicitly.

## 11.11.2

### Patch Changes

- 658ae83: Use each colored AgentTimeline card's tone foreground for its status detail and artifact text.
  Keep neutral cards on the normal muted foreground.

## 11.11.1

### Patch Changes

- 1f0b651: Keep the native field fallback outline off borderless editors inside composite fields. The shared focusFieldWithin helper retains the rounded outer border and halo; standalone fields keep their own focus treatment.

## 11.11.0

### Minor Changes

- dc84d1c: Update every dependency to its latest release and build with tsdown on TypeScript 7.
  `@tangle-network/ui` now accepts `@nanostores/react` 2 as a peer, moves to lucide-react 1 and marked 18, and drops the unused `react-pdf` and `@radix-ui/react-toast` dependencies.
  Export paths are unchanged; internal chunk file names differ.

## 11.10.0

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

- 53add99: `focusFieldWithin` lights the container only while a field inside it has focus: a text input, textarea, select or contenteditable editor. It used `:focus-within`, so clicking a composer's send button drew the field ring around the whole composer, and tabbing to that button showed two indicators. A focused button, checkbox or button-type input inside the container now shows only its own ring. Because the rule keys off `:has()`, a consumer's `focus-within:*` class does not override it; compose your own classes for a different container focus.

## 11.9.0

### Minor Changes

- b047084: Expose react-markdown's typed `urlTransform` hook through the shared Markdown component.

## 11.8.0

### Minor Changes

- 3416c80: `FileArtifactPane` (and `FilePreview`, its body) now previews every file kind a sandbox produces, so a product no longer builds its own image, PDF, CSV, video, audio, or spreadsheet viewers. Pass `blobUrl` (an object URL or remote URL) for binary content and the pane renders an image fit to the pane on a checker ground (click for natural size), a PDF at full pane height, or a video/audio player; pass `content` for CSV and the pane parses quoted commas and line breaks (RFC 4180) into a sticky-header table capped at `CSV_PREVIEW_ROW_LIMIT` (500) rows with a "Showing N of M rows" line; an `.xlsx`/`.xls` file renders a download card with the filename, its size when the new optional `size` prop (bytes) is set, and a Download button wired to `onDownload`. A file with no `blobUrl` and no text content renders one sentence, "This file needs a download link to preview.", with the same Download button. Text, code, JSON, YAML, and markdown render as before. `@tangle-network/ui/files` also exports the pure `resolveFilePreviewKind(filename, mimeType)` helper (`FilePreviewKind`: MIME type wins over extension; anything unmatched is `binary`), `parseCsv`, and `CSV_PREVIEW_ROW_LIMIT`; `detectFileFormat` gains the `video` and `audio` formats and the `avif` image extension.

## 11.7.0

### Minor Changes

- 0982a63: Quiet transcript rows: the agent transcript (`AgentTimeline`, `ChatContainer`'s `timeline` presentation) now reads as one column of prose with tool calls as quiet one-liners between the paragraphs. `RunRowShell` (and so `InlineToolItem` / `InlineThinkingItem`) rests with no card chrome — transparent border and fill, a bare 14px glyph, title and description at `text-sm` in `text-muted-foreground` that brighten on hover — and takes the bordered `--md3-surface-container` card only while open; the expand chevron replaces the glyph on hover and open, the success dot is gone (success is silence), the running spinner and live-ticking duration are gone (a running row shimmers its title through the new `TextShimmer` primitive, exported from `/primitives`), and the completed duration shows on hover only. `RunRowStatusDot` still exists and now draws only the error dot; `RunRowShellProps.startTime` is accepted and ignored (deprecated). `getToolDisplayMetadata` titles are the bare verb (`Read`, `Edit`, `Write`, `Shell`, `Search`, `Find`, `Web search`, `Fetch`, `Task`) and the path, command, pattern or query lives in `description` only, so a row no longer prints its subject twice; `targetPath` / `commandSnippet` are unchanged. `AgentTimeline` drops the connector spine, the uppercase "Tool activity" header above grouped calls (the group keeps that name as its `aria-label`), and the per-block timestamp on assistant prose; prose renders at 15px/1.5 with a muted streaming caret, and vertical rhythm now follows the pair of neighbours (`mt-4` at a user turn, `mt-1` inside tool sequences and between prose and tools). `UserMessage` loses its border and shows its timestamp beside the bubble on hover. Consumers that composed `RunRowShell` with a shimmer title of their own get the intended result now that the shell draws no spinner beside it.

## 11.6.0

### Minor Changes

- b52965b: Load the `./editor` entry's optional peers through a dynamic `import()`.

  The entry declares `@tiptap/*`, `@hocuspocus/provider` and `yjs` as optional peers, but reached them through static imports. A bundler resolves an uninstalled optional peer to a stub module that carries a default export only, so `import { EditorContent } from "@tiptap/react"` and `import { HocuspocusProvider } from "@hocuspocus/provider"` failed the build of every consumer that did not install them, with `MISSING_EXPORT`. The failure was not limited to `./editor`: `./files` reaches `DocumentEditorPane` through a lazy import, so `@tangle-network/ui/files` failed the same way.

  `EditorProvider`, `TiptapEditor` and the local markdown editor are now built from namespaces that `loadCollaborationPeers`/`loadDocumentEditorPeers` resolve at first render. A consumer without the peers builds clean and sees an error that names the packages to install, and only when it renders an editor. Preview-only use of `DocumentEditorPane` needs no peer at all. The two loaders stay separate so the local markdown editor still runs on `@tiptap/react` and `@tiptap/starter-kit` alone, without yjs or Hocuspocus.

  A bundler reads the literal specifier in a dynamic `import()`, so the clean build is not automatic in every bundler. Vite and Rollup leave the unresolved peer to run time on their own. esbuild does so only when the call carries a `.catch()`, which every peer import now has, and `pnpm test:package` builds the packed consumer under esbuild as well as Vite to hold that. webpack has no such rule: a webpack consumer that installs none of the peers must give `resolve.fallback` the value `false` for each one, which `packages/ui/README.md` documents.

  `EditorProvider` loads `yjs` and `@hocuspocus/provider` on its own, through `loadEditorProviderPeers`. It reads no tiptap namespace, so a consumer that installs those two peers and drives its own editor from the provider's context keeps working — the same set the provider imported statically before.

  Rendering an editor now goes through a `Suspense` boundary: `TiptapEditor` and the local editor show a "Loading editor…" placeholder for the first frame, and `EditorProvider` renders its children only after the peers land, because every child hook reads a context that only the loaded provider supplies.

## 11.5.0

### Minor Changes

- 8dbe359: Export `RunRowShell` (+ `RunRowStatusDot`, `RunRowStatus`) from the `/run` entry. The shell is the shared run-row grammar beneath `InlineToolItem`/`InlineThinkingItem`; consumers whose row carries behaviors the fixed items don't model (a treated title, a streaming plain-text body) can now compose the grammar directly instead of re-forking it.

## 11.4.0

### Minor Changes

- ef1be75: Publish the redaction renderer on its own `./redaction` subpath.

  `RedactedDocument` is the client half of agent-app's reversible redaction: agent-app builds a document of masked spans and reveals one at a time through `revealSpan`, where authorization and the audit record happen, and this component renders that document and calls back for a reveal. It reached the package only through the root entry, and no consumer imports the bare package — every app takes ui through a subpath — so the component was unreachable in practice.

  The module gains a header stating what it pairs with, including why its segment type omits the `cipher` that agent-app's carries: the ciphertext stays on the server, so the type a browser holds cannot name it.

- b7c12be: `RunRowShell`'s `title` prop widens from `string` to `ReactNode` — purely additive (strings render unchanged). Lets a row carry a treated title (e.g. an active-state shimmer sweep) so consumers composing the canonical run-row grammar don't have to re-fork the shell for it.

## 11.3.0

### Minor Changes

- e67a809: Raise the dark surface ladder to AA and add the page-level primitives.

  In the dark spine, `--md3-surface-container-high` and `--md3-surface-container-highest` sat close enough to the ink ramp that `--text-dim` fell under 4.5:1 on them. The ladder is re-spaced and the ink ramp moves with it, so every ink tier clears AA on all five planes.

  Dark status chips keep their hue, drop 14% chroma, and lift the fill to 1.50:1 from the card. A new `--run-mix-*` ramp carries proportional bars, spaced in relative luminance so adjacent segments clear the 3:1 floor for non-text contrast.

  One light token moves: `--surface-warning-text` goes `#b45309` to `#ab4f09`. It is a contrast fix, not a hue change. The old value measured 4.16:1 on the light page canvas, under the 4.5:1 body floor, whenever the colour was used as text away from its own pill background; the new value measures 4.51:1 there and 5.25:1 on the pill. Every other light value is unchanged.

  `@tangle-network/ui` gains four primitives: `PageHeader`, `StatusPill`, `MetricStrip`, and `Toolbar`/`FilterField`. All additive; no existing export changes.

## 11.2.4

### Patch Changes

- 2088fb9: Retune the token spine to a neutral-grey surface ladder with indigo as trim rather than as field, in both themes. Surfaces separate by their own fill so a card, a nested panel and an overlay each read as a distinct plane, and the canvas sits off pure black so long reading sessions land away from the glare end of the range.

  Faint text in `Input`, `Textarea`, `StatCard` and `TerminalLine` now takes a dedicated `--text-dim` token instead of a faded stronger one. A translucent foreground renders as its colour composited over the plane behind it, so those hints, subtitles and timestamps measured differently on a card than on the canvas and fell under the 4.5:1 floor on both.

  **Worth a look after upgrading:** in dark mode `--sidebar-background` is now one step BELOW the canvas rather than above it, so the nav reads as chrome the content sits in front of instead of as another raised card. Apps that composited their own surfaces on top of the sidebar assuming it was the lighter plane should give that area a visual pass. Light mode is unchanged — the sidebar is still paper on a grey canvas.

## 11.2.3

### Patch Changes

- 7eeed23: Show the animated thinking row immediately after a user submits a message, before the first assistant event arrives.

## 11.2.2

### Patch Changes

- 172d68a: Accept React Router 8 as a supported peer dependency.

## 11.2.1

### Patch Changes

- 8dd0d68: Declare the editor and session-store optional peers in the published manifest and prove every packed public export in a clean consumer before release.

## 11.2.0

### Minor Changes

- ac4eaf4: feat(files): host-aligned artifact surface props

  - `ArtifactPane`: `headerClassName` + `hideTitleBlock` (header row collapses when empty).
  - `FileArtifactPane`: threads both through all render paths; `headerActions` is `undefined` (not an empty fragment) when there are no actions.
  - `DocumentEditorPane`: `previewClassName` now governs the whole preview box (gutter/border/surface/padding), enabling a full-bleed document body.
  - `FilePreview`: text previews sit on `bg-card` for a white surface in light theme.

### Patch Changes

- c5dfc7d: Use tokenized Tangle prose styling for markdown previews so light themes stay readable.

## 11.1.0

### Minor Changes

- ea6f23e: Unify the agent reasoning and tool rows onto one shared row shell: both keep a
  consistent semantic lead icon with a small trailing status dot/spinner (status
  no longer hijacks the icon), on a calm neutral badge that is uniform across
  reasoning and tool rows. Expanded and open rows read as the same surface as
  their collapsed siblings (no background elevation), the reasoning body inherits
  the card surface and stays readable in dark mode, and the timeline spine dot is
  centered on card rows. Add a per-row content clamp with "Show more/less" for
  long reasoning text and tool output, and an opt-in `collapseAfter` on
  `AgentTimeline` (threaded as `collapseTimelineAfter` on `ChatContainer`) that
  collapses the timeline to the first N steps behind a "Show N more steps" toggle.

## 11.0.0

### Patch Changes

- Updated dependencies [0ef3a1a]
  - @tangle-network/brand@1.0.0

## 10.0.0

### Patch Changes

- 68e5053: Transcript spacing, markdown styling, and the remaining WCAG AA fixes.

  - **Markdown was unstyled**: `@tailwindcss/typography` isn't loaded and `tangle-prose` was undefined, so structured markdown had no styling — table cells collided (no dividers/padding) and text ran flush into code blocks. Defined `tangle-prose` (self-contained, theme-tokened): tables get border-collapse hairline dividers + cell padding, and blocks (headings, paragraphs, lists, `pre`, code) get proper vertical rhythm. Links use `--accent-text` (readable in every theme).
  - **Timeline spacing**: user messages sat flush against the status/tool/agent row below them. They're off-spine, so they now carry their own vertical rhythm (`mt-6 mb-4`).
  - **WCAG AA (measured live across 7 themes)**: `--btn-primary-*` (dark + all named themes were 4.47/2.98 → now ≥5.9 via `#5B4ED4`/`#4F46E5`); `--hsl-destructive` button/badge (3.67 → ≥4.5); named light themes now carry light-tuned `--hsl-destructive`/`--hsl-secondary-foreground`/`--surface-neutral-text` (were inheriting dark values, secondary badge ~1.05); input borders (`--input` → `--hsl-muted-foreground`) now clear 1.4.11 3:1 as visible field boundaries.

- Updated dependencies [68e5053]
  - @tangle-network/brand@0.9.0

## 9.1.3

### Patch Changes

- 26cc012: Give run/timeline tool rows a proper elevation ladder. Rows read as the same value as the canvas: `InlineToolItem` used `bg-card/40` (near-transparent) and RunGroup's OpenUI/running blocks used `bg-[var(--bg-root)]` (literally the page background). Both now use `--md3-surface-container` — one clear step above the `--bg-root` canvas — with hover/open stepping to `--md3-surface-container-high`. Rows now separate from the background instead of blending into it.
- 26cc012: One user-message bubble. There were two: the exported `UserMessage` (a loud filled purple bubble with an uppercase "You" label + shadow, used by the run/message list) and a separate cleaner inline bubble inside `AgentTimeline`. Unify on the clean one — `UserMessage` is now a quiet right-aligned bordered bubble on the muted surface (no fill, no uppercase label), and `AgentTimeline` renders through it instead of its own copy. `UserMessage` accepts either session-model `parts` or a direct `content`/`timestamp`, so both call sites share it.
- 26cc012: WCAG 1.4.3 AA contrast fixes across all 7 themes (measured with a cascade-resolved contrast audit).

  - **Primary buttons**: `text-primary-foreground` on `bg-primary` was below 4.5:1 in `dark` (4.41) and `arena-light` (4.20). Darkened those two primaries (dark L 67%→62%, arena-light L 30%→27%) — all 7 themes now ≥5.0:1, hue unchanged.
  - **Status colors in the named light themes**: `aubergine-light` / `arena-light` / `tangle-light` inherited the dark `:root` bright status palette (`#f87171`/`#34D399`/…), so danger/success text + glyphs dropped to ~2.5:1 on their light surfaces. Added a shared light-tuned status palette (dark-on-light text, mirroring the base light theme) — status text now passes AA and glyphs pass 1.4.11.
  - **Running tool state**: the "running" label + spinner used `text-primary`, which fell to 2.98:1 on the dark row surface. Switched to `--accent-text` (the readable accent tier) — passes in every theme.
  - **Thinking timer**: the elapsed-seconds counter used the faint `--text-dim` tier (~3:1). Moved it to `--text-muted` (passes AA everywhere).

  Text now meets AA in all 7 themes; most pairs are AAA.

- Updated dependencies [26cc012]
  - @tangle-network/brand@0.8.2

## 9.1.2

### Patch Changes

- d50f746: Give run/timeline tool rows a proper elevation ladder. Rows read as the same value as the canvas: `InlineToolItem` used `bg-card/40` (near-transparent) and RunGroup's OpenUI/running blocks used `bg-[var(--bg-root)]` (literally the page background). Both now use `--md3-surface-container` — one clear step above the `--bg-root` canvas — with hover/open stepping to `--md3-surface-container-high`. Rows now separate from the background instead of blending into it.
- d50f746: One user-message bubble. There were two: the exported `UserMessage` (a loud filled purple bubble with an uppercase "You" label + shadow, used by the run/message list) and a separate cleaner inline bubble inside `AgentTimeline`. Unify on the clean one — `UserMessage` is now a quiet right-aligned bordered bubble on the muted surface (no fill, no uppercase label), and `AgentTimeline` renders through it instead of its own copy. `UserMessage` accepts either session-model `parts` or a direct `content`/`timestamp`, so both call sites share it.

## 9.1.1

### Patch Changes

- a8d770e: Give run/timeline tool rows a proper elevation ladder. Rows read as the same value as the canvas: `InlineToolItem` used `bg-card/40` (near-transparent) and RunGroup's OpenUI/running blocks used `bg-[var(--bg-root)]` (literally the page background). Both now use `--md3-surface-container` — one clear step above the `--bg-root` canvas — with hover/open stepping to `--md3-surface-container-high`. Rows now separate from the background instead of blending into it.

## 9.1.0

### Minor Changes

- deb065a: AgentTimeline now accepts `renderToolActions` (and carries the source `ToolPart` on its tool items) so consumers can render actions beside a tool call — e.g. "open in artifacts". Previously these hooks reached only the run-grouped `MessageList`, not the timeline presentation. ChatContainer exposes this through a new `renderTimelineToolActions?(part)` prop; the existing `renderToolActions(part, options)` contract for the `runs` presentation is unchanged.

  The timeline tool-call summary now shows a human-readable detail (file path / command via `getToolDisplayMetadata`) instead of the raw input JSON, and drops the redundant `title: description` label. The source `ToolPart` is threaded into `ToolCallStep`, so the expanded detail renders the full input + output via `ExpandedToolDetail` (previously the timeline's expanded view showed only the output).

## 9.0.0

### Major Changes

- 87252cf: Flip the transcript convergence: RunGroup adopts AgentTimeline's look, not the reverse. 8.1 made AgentTimeline fold tool activity into RunGroup's single filled box (`AssistantRunShell`); that boxed all steps into one card and lost the timeline's separated, distinct rows. Reverted.

  - **`RunGroup`** now renders as separated steps on a timeline spine (connector line + accent dots, one row per tool/reasoning/text part) with a quiet collapsible header (chevron · label · summary · status) — no wrapping `bg-card` box, and consecutive tools are no longer joined into one block. It reads like `AgentTimeline`, plus collapse.
  - **`AgentTimeline`** is restored to its prior flat, separated rendering (no tool-run folding). The `collapsibleToolRuns` / `defaultToolRunsOpen` props added in 8.1 are removed.
  - **`AssistantRunShell`** (added in 8.1) is removed — the boxed shell is gone.

  BREAKING: `AssistantRunShell` / `AssistantRunShellProps` are no longer exported, and `AgentTimeline` drops the `collapsibleToolRuns` / `defaultToolRunsOpen` props.

## 8.1.0

### Minor Changes

- 79b55f5: Converge the two transcripts on one collapsible run. New `AssistantRunShell` primitive (the header · summary · status pill · chevron · Radix collapse extracted from `RunGroup`) is now used by both `RunGroup` and `AgentTimeline`, so there is one implementation of "an assistant run" instead of two divergent ones. `AgentTimeline` folds consecutive tool / tool-group items into that shell (`collapsibleToolRuns`, default on; `defaultToolRunsOpen`, default open) so a burst of tool activity reads as one toggleable step on the timeline spine instead of a long ladder of rows — matching `RunGroup`. Additive: `AgentTimeline`'s `items[]` API is unchanged and folding happens internally; consumers building their own item arrays keep working.

## 8.0.0

### Major Changes

- 831e935: One composer, no zombie API. `ChatInput` is deleted — the canonical composer is `AgentComposer` in `@tangle-network/sandbox-ui`, composed below the transcript by the app. `ChatContainer` is now transcript-only: the input props (`onSend`, `onCancel`, `placeholder`, `hideInput`, `modelLabel`, `onModelClick`, `pendingFiles`, `onRemoveFile`, `onAttach`, `disabled`) and the `PendingFile` type are removed. `ChatMessage` drops the no-op `avatar`/`hideAvatar` props. `ToolCallStep`/`ToolCallGroup` are no longer exported (internal adapters over `InlineToolItem`); the `ToolCallType`/`ToolCallStatus` types stay public via `ToolCallData`, and `ToolCallFeed` is unchanged.

## 7.0.0

### Minor Changes

- 46592b3: Calmer chat/run design + named multi-theme system.

  - `ChatMessage`/`RunGroup`: role labels move above the bubble (plain text-xs), avatar circles removed (`avatar`/`hideAvatar` are deprecated no-ops), `InlineToolItem` rows are taller with quiet inline failed/running text instead of uppercase pills. `ToolCallStep`/`ToolCallFeed` stories leave Storybook (source adapters remain).
  - `@tangle-network/brand` adds `themes.css`: `[data-theme]` scopes (`aubergine`, `aubergine-light`, `arena`, `arena-light`, `tangle-light`) that re-skin every component through the `@theme` semantic mappings, plus a `Foundations/Theme Showcase` story.

### Patch Changes

- Updated dependencies [46592b3]
  - @tangle-network/brand@0.8.0

## 6.0.0

### Patch Changes

- Updated dependencies [e199bc7]
  - @tangle-network/brand@0.7.0

## 5.2.0

### Minor Changes

- b0bf106: Single tool-call row implementation. `ToolCallStep` (the timeline/feed row used by `AgentTimeline` and `ToolCallFeed`) is now a thin adapter over the canonical `InlineToolItem` — it maps its flat `label`/`status`/`detail`/`output`/`duration` props onto a `ToolPart` and delegates rendering. The duplicate bespoke row markup is deleted, so every transcript (`RunGroup`, `AgentTimeline`, `ToolCallFeed`) shares one row component and one look. `InlineToolItem` gains optional `title`/`description` overrides for callers that supply explicit labels. No public API changes.

## 5.1.0

### Minor Changes

- 6db1ce3: Calmer, unified agent transcript. The tool-call rows read as harsh black-and-white outlines on dark surfaces; soften the whole transcript to one calm design language:

  - `ToolCallStep` (used by `AgentTimeline`): subtle `--border-subtle` row border instead of full-strength `border-border`, a borderless tinted status badge, and a quiet status glyph (green check / red alert) in place of the loud bordered uppercase `SUCCESS`/`ERROR` pill.
  - `InlineToolItem` (used by `RunGroup`): same subtle border, and a blueprint-style accent left-border indent on the expanded detail so expanding reads cleanly.

  No API or capability changes — purely the visual treatment, applied consistently so `RunGroup` and `AgentTimeline` share one calm look.

## 5.0.0

### Patch Changes

- Updated dependencies [c56ea6c]
  - @tangle-network/brand@0.6.0

## 4.1.0

### Minor Changes

- d7a442d: Share theme-aware file-format rendering across the preview and artifact surfaces. `FilePreview` now routes `code`/`json`/`yaml` through the same theme-aware `CodeBlock` the chat markdown renderer uses, so code is syntax-highlighted and theme-consistent in the artifact pane instead of monochrome. A new `files/file-format` module (`detectFileFormat`, `getFormatLabel`, `getSyntaxLanguage`, `fileExtension`) is the single source of truth for extension/MIME detection, consumed by `FilePreview`, `FileArtifactPane`, and `WriteFilePreview`. `CodeBlock` gains an optional `label` prop to display a header name independent of the highlight language.

## 4.0.0

### Patch Changes

- Updated dependencies [184c8bb]
  - @tangle-network/brand@0.5.0

## 3.0.0

### Patch Changes

- Updated dependencies [8152d92]
  - @tangle-network/brand@0.4.0

## 2.1.0

### Minor Changes

- 12f5565: Add `<RedactedDocument>` viewer (`@tangle-network/ui/redaction`): renders a server-produced redacted document with masked, click-to-reveal spans. The client holds only `{ id, kind }` per span; revealing one round-trips through an `onReveal` callback so authorization and the audit trail stay server-side (pairs with `@tangle-network/agent-app/redact`'s `buildRedactedDocument` / `revealSpan`).

## 2.0.0

### Major Changes

- 4d7cc77: Drop `editor` re-exports from `@tangle-network/ui` root barrel. The `@tangle-network/ui/editor` subpath is unchanged.

  **Rationale:** the editor surface drags `@tiptap/*`, `yjs`, and `@hocuspocus/provider` type chains into the package root's `.d.ts`. These are specialized collaboration tooling, not generic UI primitives — they should not appear in a consumer's default import.

  **Migration:**

  ```ts
  // before
  import {
    TiptapEditor,
    EditorToolbar,
    DocumentEditorPane,
  } from "@tangle-network/ui";

  // after
  import {
    TiptapEditor,
    EditorToolbar,
    DocumentEditorPane,
  } from "@tangle-network/ui/editor";
  ```

  `sed` recipe:

  ```bash
  grep -rl '"@tangle-network/ui"' src/ \
    | xargs sed -i '' -E '/Tiptap|Editor|Collaborat|useYjs|useAwareness|DocumentEditor|ConnectionState/s|"@tangle-network/ui"|"@tangle-network/ui/editor"|g'
  ```

  **Known residual:** `dist/index.d.ts` still emits type-only side-effect imports for `@hocuspocus/provider` and `yjs`. These come from `FileArtifactPaneEditorOptions` in `files/file-artifact-pane.tsx`, which types its optional collaboration config against `DocumentEditorMode`/`DocumentEditorBackend`/`DocumentEditorPaneCollaborationConfig` from `editor/`. The actual editor symbols (`TiptapEditor`, `EditorProvider`, etc.) and `@tiptap/*` types are no longer at the root. A follow-up PR can either extract the editor option types out of `editor/` or drop `./files` from the root barrel; both exceed this PR's scope.

## 1.0.1

### Patch Changes

- 0db7afc: Expose `ThemeToggle` and `useTheme` from `@tangle-network/ui/primitives`. The component and hook were bulk-imported in `1.0.0` but never wired into `primitives/index.ts`, leaving them inaccessible to consumers.

## 1.0.0

### Minor Changes

- b72f91d: Initial public release. 14 subpath exports: `primitives`, `chat`, `run`, `openui`, `files`, `editor`, `markdown`, `auth`, `hooks`, `sdk-hooks`, `stores`, `types`, `utils`, `tool-previews`. Bulk-imported from `@tangle-network/sandbox-ui`. Logo re-exported from `@tangle-network/brand`. `InlineCode` and themed `CodeBlock`/`CopyButton` exposed on the primitives subpath. Tailwind v4-native; no CSS shipped — consumers re-import `@tangle-network/brand/styles`.

### Patch Changes

- Updated dependencies [2330781]
  - @tangle-network/brand@0.3.0
