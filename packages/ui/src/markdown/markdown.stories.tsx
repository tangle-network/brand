import type { Meta, StoryObj } from '@storybook/react'
import { useEffect, useState } from 'react'
import { Markdown } from './markdown'
import { CodeBlock, CopyButton } from './code-block'
import { codePresentation } from '../lib/code-presentation'

// ─── Markdown ────────────────────────────────────────────────────────────────

const markdownMeta: Meta<typeof Markdown> = {
  title: 'Markdown/Markdown',
  component: Markdown,
  parameters: { layout: 'centered', backgrounds: { default: 'dark' } },
  decorators: [
    (Story) => (
      <div className="w-[min(680px,calc(100vw-2rem))] text-foreground">
        <Story />
      </div>
    ),
  ],
}

export default markdownMeta
type Story = StoryObj<typeof Markdown>

const CONTRAST_MARKDOWN = `# GTM Agent Repository Overview

Source: \`github.com/tangle-network/gtm-agent\` Live at: [gtm.tangle.tools](https://gtm.tangle.tools)

---

## What It Is

GTM Agent is a go-to-market workspace where founders get a sandboxed environment and an agent that works alongside them.

## Architecture

| Layer | Owns | Location |
|------|------|----------|
| Engine | Stream normalization, DB port, harness | \`@tangle-network/agent-app\` |
| Shell | Auth, billing, RBAC, vault | \`src/routes/**\` |
| Runtime | Customer motion | Live sandbox |

## Tech Stack

- **Frontend:** Remix + Tailwind v4
- **Database:** SQLite + Drizzle ORM
- **Sandbox:** \`@tangle-network/sandbox\`

> Prime directive: ship the shell, never hardcode customer motion.

\`inline code\` stays readable beside paragraphs.

\`\`\`ts
export function readable(theme: 'light' | 'dark') {
  return theme
}
\`\`\`
`

export const LightThemeRegression: Story = {
  name: 'Light theme regression',
  parameters: { backgrounds: { default: 'light' } },
  render: () => (
    <div data-theme="tangle-light" className="rounded-xl bg-background p-6 text-foreground">
      <Markdown>{CONTRAST_MARKDOWN}</Markdown>
    </div>
  ),
}

export const DarkThemeRegression: Story = {
  name: 'Dark theme regression',
  render: () => (
    <div className="rounded-xl bg-background p-6 text-foreground">
      <Markdown>{CONTRAST_MARKDOWN}</Markdown>
    </div>
  ),
}

export const Prose: Story = {
  name: 'Prose',
  args: {
    children: `# Getting Started

Welcome to **sandbox-ui**. This library provides a set of composable components
for building agent-powered interfaces.

## Installation

\`\`\`bash
pnpm add @tangle/sandbox-ui
\`\`\`

## Usage

Import the components you need:

\`\`\`tsx
import { AgentComposer, DropZone, UploadProgress } from '@tangle-network/sandbox-ui'
\`\`\`

> **Note:** Components assume a Tailwind CSS v4 setup with the design tokens
> provided by the sandbox theme.

## Features

- Composable chat input with drag-and-drop
- File upload progress indicators
- Full-window and sidebar drop zones
- Dashboard primitives for sandbox monitoring
`,
  },
}

export const InlineCode: Story = {
  name: 'Inline code',
  args: {
    children: `Use the \`onDrop\` prop to handle dropped files. The \`accept\` prop takes a comma-separated
list of extensions like \`.pdf,.csv,.xlsx\`. When \`disabled\` is \`true\`, all drag events are ignored.`,
  },
}

export const Table: Story = {
  name: 'GFM table',
  args: {
    children: `| Prop | Type | Default | Description |
|------|------|---------|-------------|
| \`onDrop\` | \`(files: File[]) => void\` | — | Drop handler |
| \`accept\` | \`string\` | \`undefined\` | Accepted extensions |
| \`disabled\` | \`boolean\` | \`false\` | Disable drop zone |
| \`title\` | \`string\` | \`"Drop files to upload"\` | Overlay title |
`,
  },
}

const LEASES = `| No. | Business | Who pays for repairs |
|---|---|---|
| 05 | Dallimoth Kayaks | **Silent** — no repairs clause |
| 36 | Arkwimble Gallery | **Landlord** — all repairs, on the Landlord's account (§6.1) |
| 37 | Druridaw Dolls | **Tenant** — §9.2: whoever occupies the whole building does repairs (no part sublet) |
| 38 | Eskerdown Cider | **Split** — Tenant: fittings/pipes/wiring; Landlord: the rest |
| 39 | Osterquin Toys | **Tenant** — repairs as needed, settles every invoice |
| 40 | Wrenfallow Radio | **Landlord** — party wall and building (§7.2: Landlord insures) |
`

const REGIONS = `| Region | Sandboxes | Median start | Failed | Restarted | Largest customer | Notes |
|---|---:|---:|---:|---:|---|---|
| Frankfurt | 1,204 | 1.8 s | 3 | 12 | Osterquin | Two hosts replaced on Monday |
| Ashburn | 2,871 | 1.7 s | 9 | 31 | Wrenfallow | Quiet week |
| Singapore | 96 | 2.4 s | 0 | 1 | Dallimoth | Opened in November |
`

const FILES = `| File | Change | Why |
|---|---|---|
| \`products/sandbox/web/src/pages/dashboard/sandbox-session/use-desktop-input.ts\` | Edited | Keys typed on the desktop stay there |
| packages/ui/src/markdown/markdown-table.tsx | Edited | Columns share the width |
| \`tests/browser/desktop-control.spec.ts\` | Added | \`e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855\` |
`

const FOUR = `| Business | Rent | Ends | Who pays for repairs |
|---|---:|---|---|
| Arkwimble Gallery | £1,250 | March 2027 | Landlord-only, building insurance included |
| Eskerdown Cider | £980 | September 2026 | Split between both |
`

const TIMES = `| No. | Step | Took | Waited | Size | Next |
|:---|---|---|---:|---|---|
| 05 | Build | 12 min | 40 s | 1.4 GB | 2 days |
| 36 | Check | 1 h 20 min | not at all | 310 MB | when someone asks |
`

const SPEEDS = `| Model | First word | Whole answer | Speed | What it is good at |
|---|---|---|---|---|
| Small | 0.4 s | 1.5 s | 88 tok/s | short answers, in about 2 s each |
| Middle | 1.5 s | 12 min | 41 tok/s | everyday work |
| Large | about 3 s | 1 h 20 min | 9 tok/s | long research, for up to 90 min |
`

const SALES = `| Month | Store A | Store B | Total | Revenue | What happened |
|---|---:|---:|---:|---:|---|
| February | 449 | 388 | 915 | 17241.60 | Quiet after the holidays |
| May | 560 | 499 | 1137 | 21504.00 | A second till opened in store A |
| September | 518 | 457 | 1053 | 19891.20 | School started, and two days of rain |
| October | 555 | 494 | 1127 | 21312.00 | Autumn sale |
`

const tables = (width?: number) => () => (
  <div style={{ width }}>
    {Object.entries({ LEASES, FOUR, REGIONS, FILES, TIMES, SPEEDS, SALES }).map(([name, table]) => <div key={name} data-table={name}><Markdown>{table}</Markdown></div>)}
  </div>
)

/** As wide as the chat beside an open sandbox, on a screen of 1440. */
export const TablesInANarrowChat: Story = { name: 'Tables in a narrow chat', render: tables(346) }

export const TablesAtFullWidth: Story = { name: 'Tables at full width', render: tables() }

export const CodeFences: Story = {
  name: 'Code fences (multiple languages)',
  args: {
    children: `### TypeScript

\`\`\`typescript
interface DropZoneProps {
  onDrop: (files: File[]) => void
  accept?: string
  disabled?: boolean
  children: ReactNode
}
\`\`\`

### Shell

\`\`\`bash
pnpm build && pnpm storybook
\`\`\`

### JSON

\`\`\`json
{
  "name": "@tangle/sandbox-ui",
  "version": "0.4.0",
  "type": "module"
}
\`\`\`
`,
  },
}

export const ListsAndTaskItems: Story = {
  name: 'Lists & task items',
  args: {
    children: `## Checklist

- [x] Drop zone overlay
- [x] Sidebar drop zone
- [x] Upload progress indicators
- [ ] Resumable uploads
- [ ] Multi-part S3 upload

## Unordered list

- Item one
- Item two
  - Nested item
  - Another nested item
- Item three

## Ordered list

1. Install dependencies
2. Configure theme tokens
3. Wrap your app with providers
4. Import components
`,
  },
}

export const BlockquoteAndHR: Story = {
  name: 'Blockquote & HR',
  args: {
    children: `> This component is designed to be a drop-in replacement for any file upload flow.
> It handles edge cases like nested drag events, accept filtering, and disabled states.

---

Regular paragraph after a horizontal rule.
`,
  },
}

// ─── CodeBlock ───────────────────────────────────────────────────────────────

export const CodeBlockOnly: Story = {
  name: 'CodeBlock standalone',
  render: () => (
    <div className="w-full max-w-[680px] p-4 space-y-4">
      <CodeBlock code={`import { DropZone } from '@tangle/sandbox-ui'\n\nfunction App() {\n  return (\n    <DropZone onDrop={files => upload(files)}>\n      <Dashboard />\n    </DropZone>\n  )\n}`} language="tsx">
        <CopyButton text="import { DropZone } from '@tangle/sandbox-ui'" />
      </CodeBlock>
      <CodeBlock code={`pnpm add @tangle/sandbox-ui`} language="bash">
        <CopyButton text="pnpm add @tangle/sandbox-ui" />
      </CodeBlock>
    </div>
  ),
}

export const CodeBlockLabelledCopy: Story = {
  name: 'CodeBlock — labelled copy action',
  render: () => (
    <div className="w-full max-w-[680px] p-4">
      <CodeBlock code={`<script src="https://embed.tangle.tools/agent.js" data-agent="support"></script>`} language="html" label="HTML">
        <CopyButton text={`<script src="https://embed.tangle.tools/agent.js" data-agent="support"></script>`} label="Copy embed code" />
      </CodeBlock>
      {/* A server-rendered host (tangle-router) builds the same header from codePresentation alone. */}
      <div className={`${codePresentation.root} mt-4`}>
        <div className={codePresentation.header}>
          <span>bash</span>
          <button type="button" className={codePresentation.copy}>Copy</button>
        </div>
        <pre className="p-3"><code>export TANGLE_API_KEY="sk-tan-..."</code></pre>
      </div>
    </div>
  ),
}

export const CodeBlockNoLanguage: Story = {
  name: 'CodeBlock — no language',
  render: () => (
    <div className="w-full max-w-[680px] p-4">
      <CodeBlock code="DROP TABLE users;  -- don't run this" />
    </div>
  ),
}

export const CodeBlockLongFirstLine: Story = {
  name: 'CodeBlock — long first line',
  render: () => {
    const code = `curl https://router.tangle.tools/v1/chat/completions --header "Authorization: Bearer $TANGLE_API_KEY" --header "Content-Type: application/json" --data @body.json\n\nexit 0`
    return (
      <div className="w-full max-w-[680px] p-4 space-y-4">
        <CodeBlock code={code} />
        <CodeBlock code={code} language="bash" />
        <CodeBlock code={code} highlightLine={1} />
        <CodeBlock code={code} language="bash" highlightLine={1} />
        <CodeBlock code={code} language="bash" filename="ask.sh" />
      </div>
    )
  },
}

export const CodeBlockLight: Story = {
  name: 'CodeBlock — light theme',
  parameters: { backgrounds: { default: 'light' } },
  render: () => (
    <div className="w-full max-w-[680px] p-4 space-y-4">
      <CodeBlock light code={`interface SandboxConfig {\n  model: string\n  timeout: number\n  env: Record<string, string>\n}\n\n// Create a new sandbox\nconst sandbox = await Sandbox.create(config)`} language="typescript">
        <CopyButton text="interface SandboxConfig" />
      </CodeBlock>
      <CodeBlock light code={`pnpm add @tangle-network/sandbox-ui`} language="bash" />
    </div>
  ),
}


/** Host typography must not add a moving closing quote to streamed text. */
function StreamingBlockquoteFixture() {
  const text = '> **A researcher collects the evidence and a writer prepares the draft.**\n> You decide when the work leaves the workspace. Each person sees the source, the proposed action and the result before approving it.'
  const [length, setLength] = useState(0)
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    const delay = setTimeout(() => {
      let shown = 0
      interval = setInterval(() => {
        shown = Math.min(shown + 4, text.length); setLength(shown)
        if (shown === text.length) clearInterval(interval)
      }, 30)
    }, 1500)
    return () => { clearTimeout(delay); clearInterval(interval) }
  }, [])
  return <div className="streaming-blockquote-fixture" data-stream-length={length} data-stream-complete={length === text.length}>
    <style>{`@layer base {
      .streaming-blockquote-fixture blockquote p::before { content: open-quote; }
      .streaming-blockquote-fixture blockquote p::after { content: close-quote; }
    }`}</style>
    <Markdown>{text.slice(0, length)}</Markdown>
  </div>
}

export const StreamingBlockquote: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => <StreamingBlockquoteFixture />,
}


export const StreamingInlineMarkers: Story = {
  render: () => {
    const [index, advance] = useState(0);
    const parts = ["Income (**MAGI**) between **$79,000** and ", "**", "$", "89,000", "**", ". See ", "[", "details", "](/guide)", "."];
    return <div><button type="button" onClick={() => advance((index + 1) % parts.length)}>
      {index === parts.length - 1 ? "Start over" : "Receive next chunk"}
    </button><Markdown streaming={index < parts.length - 1}>{parts.slice(0, index + 1).join("")}</Markdown></div>;
  },
};
