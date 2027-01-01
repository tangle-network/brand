# @tangle-network/ui

React buttons, dialogs, forms, Markdown, file views and recorded examples. Import the part of the library your app uses. Its styles use the tokens in [@tangle-network/brand](https://github.com/tangle-network/brand/blob/main/packages/brand/README.md).

## Install

In a React project that builds Tailwind CSS v4, install the packages and load the styles below.

```sh
npm install @tangle-network/ui @tangle-network/brand react react-dom
```

```css
/* src/styles.css */
@import "tailwindcss";
@import "@tangle-network/brand/styles";
@source "../node_modules/@tangle-network/ui/src";
```

```tsx
import { Button } from "@tangle-network/ui/primitives";

export function PrintPage() {
  return <Button onClick={() => window.print()}>Print page</Button>;
}
```

## Choose an entry point

| Import | Use it for |
| --- | --- |
| `@tangle-network/ui/primitives` | Buttons, dialogs, tabs and form fields |
| `@tangle-network/ui/markdown` | Formatted text, code blocks, tables and links |
| `@tangle-network/ui/files` | File lists, previews and optional PDF support |
| `@tangle-network/ui/marketing` | Recorded example editors and terminal replays |
| `@tangle-network/ui/utils/format` | Pure formatters for time, bytes and currency |

See [package exports](https://github.com/tangle-network/brand/blob/main/packages/ui/package.json) for the full list. Each entry lists its types and runtime module.

`partitionBySpeaker` and the speaker types in `/chat` re-export the canonical
`@tangle-network/agent-interface/speaker` contract. Server consumers import that
entry directly; `SpeakerHeader` remains the UI renderer.

## Styling

Most controls use Tailwind utilities from the package source. Components with additional styles, such as the example editor and command menu, also export their own stylesheets.

### Work cards and file viewers

Import the reader stylesheet after Brand for `WorkHandoff`, `WorkReader` and file previews. The shared `@tangle-network/ui/styles/presentation.css` import already includes it.

```css
@import "@tangle-network/ui/styles/work-reader.css";
```

The card chooses its icon from the filename. Set `sprite` to choose another, or pass a product mark in `icon` beside the status. Spring is the default look. Set `data-work-look="ink"` for violet surfaces, `"desk"` for raised controls or `"lamp"` for warm light around the picture. Apply the attribute to the document element to include drawers and menus opened in portals.

### Scan this package

Your Tailwind or UnoCSS build has to read this package's files. Neither scans `node_modules` on its own, so a class that only this package names is never generated. Nothing fails loudly when one is missing: the element still renders, still occupies space and still takes clicks, it just looks inert. A `Switch` with no track colour in either state, a `Tabs` where the selected tab is indistinguishable from the rest, and a `Textarea` collapsed to one row all come out of this.

Tailwind v4, in the stylesheet that imports `tailwindcss`. `@source` paths resolve relative to that stylesheet, so adjust the prefix to wherever yours lives:

```css
/* from src/styles/app.css, with node_modules two levels up */
@source "../../node_modules/@tangle-network/ui/src/**/*.tsx";
@source "../../node_modules/@tangle-network/ui/src/**/*.ts";
```

`sandbox-ui` runs exactly these two globs in `src/styles/globals.css`, alongside `@import "tailwindcss" source(none)` so the scan is the whole of what the bundle compiles from.

UnoCSS, in `uno.config.ts`:

```ts
content: {
  filesystem: ["node_modules/@tangle-network/ui/dist/**/*.js"],
}
```

Under pnpm that plain glob can match zero files. `node_modules/@tangle-network/ui` is a symlink into `node_modules/.pnpm`, and UnoCSS's globber does not follow it, which leaves you exactly where you started with no error. Pre-expand the glob with something that does follow symlinks, resolve each hit through `realpath`, and hand UnoCSS concrete paths. `tangle-network/blueprint-agent`'s `apps/web/uno.config.ts` carries a worked version that walks the import graph of the two entries it uses rather than the whole `dist`.

Two things to check after wiring this up, because the failure is silent either way. Read the generated CSS for a class this package alone names, rather than eyeballing the app. And assert the scan resolved a non-zero number of files: a scan that silently matches nothing looks identical to no scan at all.

One consequence worth knowing. This is a scan, not a manifest, so a consumer emits only the classes the version it installed actually names. Upgrading this package can introduce a class your build has never generated, and it will go missing the same silent way.

### Import the brand stylesheet

`@tangle-network/brand` is a peer dependency. It holds the tokens every colour here resolves through, and a few real classes that some components reference by name instead of composing out of utilities. `Badge` with `dot` is the one to know about: it emits `status-dot status-dot-running` and its siblings, which are defined in `@tangle-network/brand/styles/globals.css` and nowhere else. Without that import the dots have no size and no colour.

```css
@import "tailwindcss";
@import "@tangle-network/brand/styles";
```

See [`@tangle-network/brand`'s README](https://github.com/tangle-network/brand/blob/main/packages/brand/README.md) for the token-level breakdown, the finer-grained imports, and the fonts, which brand deliberately does not bundle.

### Icons for work

`Sprite` and `spriteFor` are available from `@tangle-network/ui/primitives`. They draw one plain line icon for each kind of file or work. The standard Brand stylesheet includes them. Apps that import individual styles can import `@tangle-network/brand/styles/work-sprites.css`. Do not copy its rules: a copy loads later and wins, so an icon added here, such as `bulb` for reasoning, shows there as a blank page.

```tsx
const icon = spriteFor({ filename: "launch-brief.pdf" });
<Sprite name={icon} size={64} plate />
```

Pass a file and its optional MIME type, a work kind such as `"spreadsheet"`, or `{ taskId }` for a task. Use 24 or 40 in a row and 64 or 96 for a featured one. Omit `label` beside visible text.

### Focus treatment

Every control shares one focus treatment, exported from `utils` as class strings.
Compose them with `cn` so tailwind-merge resolves any override.

- `focusField` — a text field: neutral hairline, a slightly darker border on hover, and on `:focus` a `--focus-border` border with a 3px `--focus-halo` ring.
- `focusFieldWithin` — the same, for a container that wraps a borderless field, such as a composer around a textarea. It lights while a text input, textarea, native `<select>` or contenteditable editor inside it has focus, not while a button inside it does. It keys off `:has()`, so a `focus-within:*` class does not override it.
- `focusFieldInvalid` — the error state of a field. Compose it after `focusField`.
- `focusRing` — keyboard focus on a button, tab, switch or link: a 1px `--focus-border` outline with the halo beyond it, on `:focus-visible` only.
- `focusRingInset` — `focusRing` drawn inside the box, for a control in a scrolling strip.

The colors come from the `--focus-*` tokens in `@tangle-network/brand`, so they need brand 1.6 or later.
To remove the ring from a field nested in a focusable container, pass `focus:ring-0 border-0` and put `focusFieldWithin` on the container.

### Choice menus

Use the Brand popover surface and dropdown shadow for a floating list. An open trigger keeps its edge and turns its chevron. The selected value keeps a tint and a check while keyboard focus moves between rows. Escape restores focus to the field. These treatments follow the active theme.

For recorded comparisons and other choices with long descriptions, give the field and primary line the same size (16 px on the reading scale). Put context on a second 14 px line. Bound the menu to the viewport, keep the full selected description on the page, and test the longest real value on a phone.

## Subpaths

Seventeen named exports: `primitives`, `chat`, `run`, `openui`, `openui-schema`, `files`, `editor`, `markdown`, `auth`, `hooks`, `sdk-hooks`, `stores`, `types`, `utils`, `tool-previews`, `nav`, `redaction`.

`openui-schema` has no React imports.
Its validation functions are compiled from the shared JSON Schema at build time, so importing the subpath does not use dynamic code generation at Worker startup.
Use `OPENUI_NODE_JSON_SCHEMA` to describe one model-authored node and `validateOpenUIJsonNode(value)` before writing it.
Use `validateOpenUIJsonArtifact(value)` for a saved single node or node array.
Both validators return `{ ok: true, value }` with a typed renderer node, or `{ ok: false, issue: { path, message } }`.
They reject unknown node types, hidden fields, malformed cells, and unsupported nested children.
The renderer reports an unsupported saved node at its path instead of silently omitting it.

A card can carry a painted work mark (`clock`, `keyboard`, or `cabinet`). Use a `chart` for timestamped measurements and a `sources` node for the records behind them. A `form` returns the action ID and an `answers` object through `onAction`; each field has its own stable name. The host owns any subsequent save or side effect. Without a handler the form explains why submission is unavailable.

Spring is the default surface. Set the renderer’s `appearance` to `ink` for a high-contrast live instrument, `desk` to open source records on paper, or `lamp` to light the work mark during input. Pass `streaming` while new data is arriving. The Ink indicator stops when the stream closes and holds still under reduced motion.

For a stream of complete JSON snapshots, pass decoded text chunks to `readOpenUIStream` from `@tangle-network/ui/openui-schema`. Separate records with a newline and reuse node IDs across updates. Render each yielded value immediately. A malformed record ends the iterator with its line number; retain the last good view when handling the error. The [press log fixtures](src/openui/artifact-fixtures.ts) and [interactive stories](src/openui/openui-artifact-renderer.stories.tsx) show the payloads and host callbacks.

### A computer on screen

`@tangle-network/ui/computer` draws a computer that an agent and a person share. Import `@tangle-network/ui/styles/computer.css` after Brand.

`ComputerFrame` holds any content: a live page, a picture, a film, a document or a remote desktop. Its colour is `control`, which says who has the computer: `agent`, `needs`, `you`, `idle`, `busy` or `off`. Pass `app="google-sheets"` for work about one app: its logo is on the tab, and a frame that waits for a person takes the app's colour. Without an app, or with a red one or one that has no colour, it waits in grey, with a raised hand on the tab. `ControlTab` puts that in words, with the buttons that change it. A question for a person is shown whole: the tab grows and its button moves below. A screen reader hears each new title; pass `quiet` where many frames share a page.

`AgentPointer` draws one agent's pointer and name over a screen. Give it a `name`, a `color` and where its tip is, from 0 to 1 across and down the positioned box it sits in; use one for each agent. It moves only when you move it. Its colours read on light and dark screens, and leave out purple, which on a frame means a person is driving.

`PaneSwitcher` moves between panes or between many computers. Give each option a `picture` address: it is fetched and drawn once it is on screen or close to it, and the component starts no request or timer of its own, so the app decides when a newer picture arrives. Set `tileWidth` when there are more than fit in the row. The colours follow the theme; set `--pc-agent`, `--pc-you` or `--pc-idle` on `:root` to change one.

### Composer

`ChatComposer`, `ComposerAttachMenu` and `ComposerControls` come from `@tangle-network/ui/chat`; the [example](src/chat/composer.example.tsx) puts them together. The app supplies the draft, the choices and the commands. Keep a rich editor, paste and mentions in `editor`, and use `actions` for dictation or a queue.

Turn on `twoRows` for a composer that is the page's main control. The words then use the whole width, and the controls under them are larger. The button for who answers joins three logos, the agent, the model's maker and the coding agent, beside the agent's name. The exact model is in its tooltip and accessible name.

On a phone, add `oneRowWhileEmpty` to `twoRows`. The box then takes one row while it is empty and nobody uses it, and the conversation above it gets the room. A press between the buttons opens it with the cursor in it. Words, a file, an error or an open menu keep it open, and it rests again after Send. A button that waits for something of its own, such as a recording, keeps the open box open with `data-state="open"`. A page that ends above the box should follow its height, so a reader at the end stays there.

Put `ChoicePanel` in `controls`. It is the button for who answers and the one panel it opens: the agent, the model with the program it works in, and how hard it thinks. Its lists open in its own place, a choice closes it and returns to the message, and typing in it finds any agent, model or program. Pass `agent`, `model` and `program` as `{ value, groups, onChange }`, and leave out `agent` in a chat with one agent. `trouble` is what stops the next answer, in one line, with the one button that settles it. `gone` is a program that no longer runs.

An agent, a model or a program is chosen from one list everywhere. `ChoiceList` is the list, and `ChoiceField` is its row closed in a form. Give each choice a `label`, a `description` that is true of it and not of every other one, and its `price` as `{ in, out }`: the list writes the price for reading large and the price for answers under the name. When the person's own plan pays, give `paidBy`, such as "Your plan": it stands where the price does. Say `trouble` only when something is wrong, never that a choice is available. The order is yours, and the one in use leads its group. A group has a `label`, the `unit` of its prices, and an `action` when its label names a trouble. An entry with `onOpen` opens something, and one with `searchOnly` appears when a search finds it. Do not build another list of models.

`ComposerControls`, `ComposerAgentTiles`, `ComposerModelPicker`, `ComposerChoicePicker` and `ThinkingPicker` are the older parts. They draw the same rows, and leave with the next major version.

A way of working that only one agent has goes in `modes` with its `agent`, and choosing it switches to that agent. When a choice does more than change a setting, such as starting a new chat, say so in the list’s `note`.

For the thinking control, name the coding agent and model in `thinking.harness` and `thinking.model`, and pass `thinkingStops({ harness, model })` as `thinking.stops`. It shows the agent’s own names for each level. Put the catalog’s accepted values in `model.efforts`, the levels a server admits in the second argument of `thinkingStops`, and `auto` first when the host can send no level. The control keeps the last deliberate choice, says which level runs when the pair does not take it, and reports it through `thinking.onChange`. To save the preference, store `thinking.onWishChange` and pass it back as `thinking.wish`. `ThinkingLine` is the same control for a form. Do not draw another one or keep a list of level names.

At 540px of its own width or less the field moves above the controls. At 560px of window width or less the settings open as a sheet. Enter confirms an active input method before it sends, and Shift+Enter adds a line.

### Transcript text and colours

`TextPart.synthetic: true` marks text the app wrote. `ChatContainer` shows it in order as a plain-text note with a dashed border, and does not count it as an agent’s reply. Write it so that it reads on its own: a screen reader announces a note and then these words.

Load `@tangle-network/ui/styles/presentation.css` after Brand, then set these properties on `ChatContainer`, `AgentTimeline` or an ancestor.

| Property | Default |
| --- | --- |
| `--transcript-font-size` | `--font-size-base` for messages and thoughts. Code uses 15/16 of it, at least 15px. |
| `--transcript-tool-surface` | `--chat-field` |
| `--transcript-tool-border` | `--border-subtle` |
| `--transcript-tool-accent` | `--accent-text` |
| `--transcript-thinking-surface` | `--chat-field` |
| `--transcript-thinking-text` | `--text-primary` |
| `--transcript-code-surface` | `--bg-card`. Inside a tool, code shares the row’s surface. |
| `--transcript-code-highlight` | `--accent-text` for the line named by `highlightLine` |

When you send events through `useSdkSession`, give each thought a stable part ID and reuse it for that thought’s updates.

### Pages rendered on the server

A Hono or static page uses the same classes as the React components. Import `@tangle-network/ui/styles/presentation.css` after Brand, let Tailwind scan `@tangle-network/ui/src`, and take the classes from `@tangle-network/ui/presentation`, which has no React in it.

| Part | React, from `/primitives` | Server, from `/presentation` |
| --- | --- | --- |
| Heading | `Heading`, `PageHeader` with `presentation` | `tangle-display`, `tangle-heading`, `tangle-page-header` |
| Large call to action | `Button size="display"` | `buttonVariants({ size: "display" })` with the matching `data-variant` |
| Reading page | `PageShell` with `navigation`, `article`, `outline` | `tangle-reading-shell`, `-nav`, `-article`, `-outline` |
| Field, native select | `Input`, `Textarea`, `SelectTrigger` | `inputVariants`, `labelVariants`, `helpPresentation`, `fieldPresentation`, `fieldSizes`, `fieldTouchText` |
| Table | `Table` family | `tablePresentation` |
| Data table on a card | `DataTable` (`group` heads each group's rows with its total, `expand` opens a row), `ServerDataTable` (the server pages, sorts and filters; `total={null}` until it has counted), `DataTableFrame`, `DataTableStatus`, `DataTableNote`, `DataTableBar`, `DataTableMoney`, `DataTableEmpty`, `DataTableLoading` | `dataTablePresentation` and its `data-*` attributes |
| Dialog | `Dialog`, `Sheet` | `dialogPresentation`; `tangle-native-dialog` with `bindDialog` |
| Tabs | `TabsList`, `TabsTrigger` | `tabsPresentation.list`, `.trigger`, with `data-state="active"` or `"inactive"` |
| Metrics | `MetricStrip`, `Metric` | `metricPresentation`, `metricLayouts` |
| Nothing to show | `EmptyState` | `emptyStatePresentation` |
| Code, copy and API blocks | `CodeBlock` from `/markdown` | `@tangle-network/ui/code-presentation` |

For a dialog, render a native `dialog` with `class="tangle-native-dialog"`, an ID and `aria-labelledby`. Call `bindDialog(dialog, trigger)` once and keep the cleanup it returns. Put `data-dialog-close` on close actions.

A button group without panels uses `aria-pressed` with `ixSelected` and `ixControlSoft`. Section links use `aria-current`.

A Tailwind app with `.btn`, `.input`, `.card`, `.stat-card` or `.table-header` classes can import `@tangle-network/ui/styles/compat.css` after Brand and delete its own definitions. Put `data-slot="card"` on cards that hold other cards.

### Code blocks and copying

`@tangle-network/ui/code-presentation` has no React in it and exports `highlightCode`, `codePresentation`, `codePreStyle`, `codeTextStyle`, `bindCopyButton`, `bindCodeTabs`, `schemaRows` and `apiMetadataText`. Render what `highlightCode(code, language)` returns as escaped text. An unknown language or a failed download leaves readable plain text.

Make the scrolling `pre` a named `role="region"` with `tabindex="0"`. Give `bindCopyButton(button, status, getExactText)` a `role="status"` element. For language tabs, call `bindCodeTabs(tablist)`. Keep the cleanup each returns. In React, pass `examples` to `CodeBlock` for tabs, `metadata` for a request or response, and use `ApiSchema` from `/markdown`.

A command row and a terminal are always dark. A code block, inline code and the copy icon follow their section. `data-code-scheme="dark"` or `"light"` fixes one part. React has `CommandRow` and `CopyChip` in `/primitives`; elsewhere use `codeSurfacePresentation` with `bindCommandRow(row)`. The control sets `data-copy-state` to `idle`, `done` or `failed`.

Copying takes one write at a time and shows success only when the browser confirms it. A refused permission stays visible as a failure. The waiting times come from Brand’s `--interaction-*` values. `CopyButton` takes a visible `label`, `copiedLabel` and `failedLabel`.

### Marketing

`@tangle-network/ui/marketing` holds the components the public sites share. `ExampleEditor` is the tangle.tools example editor: pass `subjects` (each with its ideas' source, install line and optional recorded-run `url`) and an optional `initial` key; it fetches each run record from its `url` and replays it. Import `@tangle-network/ui/styles/marketing.css` beside Brand styles, and set `class="dark" data-theme="website"` on an ancestor for the tangle.tools look.

### Markdown and OpenUI links

`Markdown` adds GitHub-style heading IDs before sanitising the rendered document.
The existing sanitizer keeps its `user-content-` prefix to prevent DOM clobbering.
For a link into another Markdown file, use `getSanitizedMarkdownHeadingIdFromRawFragment` with raw fragment text, without a leading `#` or sanitizer prefix.
`Markdown` applies the same mapping to local `#fragment` links.
Custom URL transforms still pass through ReactMarkdown's safe protocol check.
`OpenUIArtifactRenderer` forwards its `urlTransform` prop to nested Markdown nodes.

## Optional peers

`@types/react` and `@types/react-dom` are optional peers for TypeScript. Install them in your app, and this package's props keep their types under every installer.

`@tiptap/core`, `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-collaboration`, `@tiptap/extension-collaboration-caret`, `@hocuspocus/provider` and `yjs` back the `./editor` entry. The entry reaches every one of them through a dynamic `import()`, and gets a loud error that names the missing packages only when it renders an editor. `./editor` splits the cost three ways, so each surface costs only the peers it uses:

| Surface | Peers it needs |
| --- | --- |
| `DocumentEditorPane` in preview mode | none |
| `MarkdownDocumentEditor` (local) | `@tiptap/react`, `@tiptap/starter-kit` |
| `EditorProvider` (collaboration transport) | `@hocuspocus/provider`, `yjs` |
| `TiptapEditor` (collaborative) | all of the above, plus both collaboration extensions |

`EditorProvider` builds the document and the socket from `yjs` and `@hocuspocus/provider` alone, so a consumer that drives its own editor from its context — through `useEditorConnection`, `useCollaborators` and the other `./editor` hooks — installs those two and no tiptap package.

A bundler still reads the literal specifier in a dynamic `import()`, so what a consumer without the peers must do depends on the bundler:

| Bundler | A consumer that installs none of the peers |
| --- | --- |
| Vite, Rollup | Builds. The unresolved peer becomes a chunk that throws when it loads. |
| esbuild | Builds. Each import carries a `.catch()`, which moves the unresolved path from build time to run time. |
| webpack | Needs configuration. Give `resolve.fallback` the value `false` for each peer you do not install, for example `resolve: { fallback: { "@tiptap/react": false } }`. |

A TypeScript consumer resolves these entries through the emitted declarations, and those declarations name the optional peers in their own import statements. Keep `skipLibCheck: true` — the common default — and a consumer without the peers type-checks: its own imports resolve, and TypeScript skips the declaration files that name the packages it does not have. With `skipLibCheck: false`, TypeScript reads those files and reports `TS2307` for each absent peer; install the peers, or add a module declaration for each one you omit.

`pnpm test:package` builds a packed consumer that installs none of the peers, under both Vite and esbuild, and type-checks it. `scripts/validate-dist.mjs` rejects a static import of any of them, and rejects a dynamic import that lost its `.catch()`.

Because the peers now resolve at first render rather than at build time, a missing one surfaces as a thrown error while React renders. Wrap the editors in an error boundary, so the install list reaches a surface you control instead of unmounting the tree.

### Browse files

`FileBrowser` shows any set of files: a tree, tabs, a reader for each kind, changes since an earlier version, and a finder. Give it a source, which is a set of functions, and a height.

```tsx
import { FileBrowser, readHttp, type FileSource } from "@tangle-network/ui/files";

const source: FileSource = {
  id: "report",
  list: async () => (await fetch("/api/files")).json(),
  read: (path, { from, to, signal }) => readHttp(`/api/files/${encodeURIComponent(path)}`, { from, to, signal }),
};

export const Files = () => <div className="h-dvh"><FileBrowser source={source} /></div>;
```

`read` is asked for a range, so a file of any size opens. Add `watch` for files still being written, `versions` and `changes` to compare, and `write` to let people edit. `show="file"` draws one file for a card in a chat. `show="changes"` draws only the changes. `readers` adds a kind the app draws itself.

### PDF pages

`pdfjs-dist` backs `PdfViewer` in `./files`, which `FilePreview` and `FileArtifactPane` use for PDFs. It follows the editor's rule: the entry reaches it only through a caught dynamic `import()`, so a consumer without it builds under Vite and esbuild. Without it, `PdfViewer` says so and shows the browser's own viewer through `<object>`, which Android Chrome does not have, so a reader there sees a notice and can use the header’s Download action when the host supplies one.

```sh
pnpm add pdfjs-dist
```

`PdfViewer` imports pdf.js's legacy build, which carries the polyfills that phone browsers a year or two old need. Two settings are page-wide, because pdf.js's own worker setting is. Set them once, before the first viewer renders:

```ts
import { configurePdfViewer } from "@tangle-network/ui/files";
import workerSrc from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url"; // Vite

configurePdfViewer({ workerSrc, assetsUrl: "/pdfjs/" });
```

- `workerSrc` moves parsing into a worker. Without it, the viewer runs pdf.js's worker code on the main thread, which needs no bundler setup and no CDN, at the cost of scrolling while a large file parses.
- `assetsUrl` is where the app serves the installed pdfjs-dist's `wasm/`, `cmaps/`, `standard_fonts/` and `iccs/` directories. pdf.js 6 decodes JBIG2, CCITT fax and JPEG 2000 images with the wasm modules, and black-and-white scans use the first two, so without it a scanned page renders blank. The viewer warns once in the console when it is missing. Copy the directories at build time; they must come from the same pdfjs-dist version as the worker.

An http(s) `src` on another origin needs CORS, as any `fetch` does. When it fails, the viewer falls back to `<object>`, which does not.

`nanostores` and `@nanostores/react` back `./stores`, and `react-router` backs `./nav`.
Those entries create values at module scope, so consumers must install their peers before importing them.
The package root also re-exports `./stores`, so a root import requires both nanostores peers.
Consumers that use only other subpath entries do not need these three peers.

Retained report readers can import existing `chat/agent-timeline`, `chat/speaker`, `run/expanded-tool-detail`, `run/inline-thinking-item`, `run/run-row-shell` and `hooks/use-follow-tail` modules directly. These entries preserve their broad-entry bindings without importing chat session stores.

### Shared formatters

`@tangle-network/ui/utils/format` is a pure module for duration, clock, compact counts, USD, bytes, local times and UTC labels. It loads without React. Charts re-exports these helpers for static figures and record views. `formatDuration` and `formatUptime` remain aliases of `formatSpanDuration`; chat times are on the reader's clock through `LocalTime`, and file/upload sizes share `formatBytes`.

`HoverCard` shares Popover positioning, portal and keyboard behavior. Its optional `anchor` accepts an existing DOM element for virtualized rows or canvas nodes. Hover delays default to the trigger's `--duration-fast` token. `HoverCardContent` and `PopoverContent` accept the local theme container, so previews preserve inherited tokens without copying computed styles.

### Forms and plan comparisons

Wrap an input, select, slider or segmented control in `Field`. Supply `label` and `htmlFor` once. Set `size` on the field to size its label, control and optional `value` together. Use `hint` for help or `error` for validation. A segmented row fits its options by default. Set `fill` to give the options equal widths.

For a plan comparison, import `@tangle-network/ui/styles/presentation.css` or `@tangle-network/ui/styles/marketing.css` after Brand. Use `Table variant="comparison"` with one `TableHead scope="col"` per column, then `TableHead scope="row"` for each feature name. Keep the wrapper so a narrow table stacks the feature name above its values. Set `--tangle-table-sticky-top` to clear a fixed page header.

Use `TableCheck` with an `included` boolean for a yes or no cell. Set `label` to localize its spoken text. Mark the monthly fee row with `data-price` and each cell in the highlighted plan with `data-featured`. See the [light and dark pricing stories](https://github.com/tangle-network/brand/blob/main/packages/ui/src/primitives/pricing.stories.tsx).

### Product theme and table sorting

Create a `createThemeController({ storageKey, defaultTheme, storageValues, attribute })` once outside React components when a product has established persisted names or a mode attribute. Its `useTheme` shares state across components and tabs; `setTheme` persists the preference, while `applyTheme` applies a temporary page mode without replacing it. The parameterless `useTheme` keeps the default `theme` key and named Brand themes.

For a personal workspace, create one controller per signed-in account. Emit its script in the document head **before stylesheets and first paint**. Use the same account ID for hydration. Mount the hook in the workspace so it follows system changes when the menu is closed.

```tsx
import { createAccountAppearance } from "@tangle-network/ui/primitives";
import { ChatAccountMenu } from "@tangle-network/ui/chat";

const appearance = createAccountAppearance("rowan-vale");
// Server document head, with the application's CSP nonce if required
const headScript = <script dangerouslySetInnerHTML={{ __html: appearance.initialScript }} />;

function WorkspaceAccount() {
  const choices = appearance.useAppearance();
  return <ChatAccountMenu name="Rowan Vale" initials="RV" appearance={choices} />;
}
```

Pass `choices.look` to `ChatSidebar` when using its activity marks. For `ChatComposer`, pass `motion={choices.look === "ink" ? "orbit" : choices.look}`. Spring uses a soft purple rim, Ink an orbit, Desk a raised console and Lamp a warm working light.


`TableHead` accepts `sort={{ direction, onSort, label, buttonClassName }}`. It owns the native button, keyboard activation, indicator and column `aria-sort`; the consumer owns row ordering, comparator, URL state and sort cycle. `direction` is `asc`, `desc` or omitted. Supply `label` when the header is not plain text.

### Searchable command menus

`Command` from `@tangle-network/ui/primitives` is the exact upstream cmdk namespace, including its Input, List, Item, Group and Empty parts. Compose it inside the public Popover and import `@tangle-network/ui/styles/command.css` beside Brand styles for the owned token treatment. Use stable item IDs and searchable label keywords; cmdk owns filtering, highlighting and keyboard selection. The stylesheet bounds the scroll viewport; it does not virtualize item registration. Keep selection commits in Item.onSelect, separately from the highlighted value.

`VirtualCommand` composes that menu and Popover over the shared `VirtualList`. Supply `items`, a committed `value`, `onSelect`, accessible `label`/`listLabel` and a button `trigger`; items carry stable unique values, labels and optional keywords, groups, disabled state or display content. It searches the full collection with the public scorer while mounting the viewport and active option. Highlighting never commits. Load the same command stylesheet and scan UI sources as above.

`VirtualList` measures rows in a supplied `scroller`; `target` settles a logical key and `keepMounted` retains one active row. Increment `targetRevision` to repeat a reveal request for an unchanged key. Optional semantic `groups` wrap only rendered rows without adding layout height: headings belong in measured items. `collectionTarget` moves through the full logical collection, independently of mounted DOM. Sandbox retains its established entry through an exact UI bridge.

Home and End on the focused scroller go to the first and last row. Set `handleScrollerKeys={false}` inside a longer article so those keys reach the article's ends. Use `targetAlign="nearest"` to reveal a row within the scroller without scrolling the page. A row taller than the viewport aligns at its top.

### Streaming Markdown

The renderer typesets inline TeX such as `$x^2$` or `\(x^2\)` and display equations between `$$` or `\[` and `\]` on their own lines. It outputs native MathML using browser fonts. Code spans and ordinary prices stay literal.

Set `streaming` while the answer is arriving. Unfinished formatting stays out of the text, and a partial link stays plain text until its destination closes. Clear the flag when the reply finishes so the final message uses ordinary Markdown, including any literal markers.

```tsx
import { Markdown } from "@tangle-network/ui/markdown";

export function Reply({ text, pending }: { text: string; pending: boolean }) {
  return <Markdown streaming={pending}>{text}</Markdown>;
}
```

### Integration logos

Use `<IntegrationMark id="google-drive" className="size-5" fallback={<PlugIcon />} />` next to a connector's name. It draws the bundled logo, or loads the picture the shared list names and shows the fallback until it arrives. `integrationArtwork(id)` returns the same choice as data.

Spread `appColor("slack")` on an element to colour it for that app, and use `--app-fill` with `--app-on-fill` text, `--app-frame` at rest and `--app-row` for a pale row. An app with no official colour gets the neutral ones. The shades need `@tangle-network/ui/styles/presentation.css`.

### What waits for a person

Put `<NeedsYou />` beside the heading ("2 need you") and on each waiting row or card. It is a raised hand on an ink disc, and a screen reader skips it, so say what is wanted in words beside it.

### Agent pictures

Use `<ProductMark name={agent.name} seed={agent.id} productId={agent.productId} decorative />` next to the name. The catalog supplies known logos. An unknown agent gets the same creature anywhere its record id is used, including after a rename. Without an id, the name supplies the seed. Pass `kind: "agent"` and the optional catalog `productId` on a chat author whose messages arrive on the user channel.

Use `Identicon` directly for a seeded picture, with a `label` when it stands alone. Its optional `idle` blink respects reduced motion. A host may narrow the coats by setting, for example, `--identicon-blue: var(--identicon-glass)` on its container. Keep coat and trim colours at least 3:1 against `--identicon-tile`. An `IconTile` with `person` keeps a person's photo or initials.
