# Packed UI import boundaries

`pnpm test:package` installs the packed `@tangle-network/ui` in a clean npm app and runs these fixtures there, once, with every optional peer installed.

| Fixture | What must hold |
| --- | --- |
| `primitives.mjs`, `root.mjs` | An app that imports Button, Input and Card gets no syntax highlighter, editor, OpenUI or agent runtime, not even in a lazy chunk. |
| `markdown.mjs` | The highlighter is there, and loads only when a page needs it. |
| `editor.mjs` | The Tiptap peers are there. |
| `runtime.mjs` | The packed components render on a server and in a page: fields, tables, metrics, highlighted code and the local editor. |

Vite builds every fixture. esbuild builds `primitives.mjs` only: at the package root it keeps highlighter code that Vite removes.
