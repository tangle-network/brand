import type { Meta, StoryObj } from '@storybook/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { useSdkSession } from '../hooks/use-sdk-session'
import { InlineThinkingItem } from '../run/inline-thinking-item'
import { AgentTimeline } from './agent-timeline'
import type { AgentTimelineItem } from './agent-timeline'
import { ChatContainer } from './chat-container'
import type { SessionMessage } from '../types/message'
import type { SessionPart } from '../types/parts'

const meta: Meta<typeof AgentTimeline> = {
  title: 'Chat/AgentTimeline',
  component: AgentTimeline,
  parameters: {
    layout: 'fullscreen',
    backgrounds: { default: 'dark' },
  },
  decorators: [
    (Story) => (
      <div className="min-h-screen bg-[var(--bg-root)]">
        <Story />
      </div>
    ),
  ],
}

export default meta
type Story = StoryObj<typeof AgentTimeline>

const NOW = Date.now()
const t = (offsetSeconds: number) => new Date(NOW - offsetSeconds * 1000)

const checksums = [
  'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
  'b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9',
]

export const RecordedChecksums: Story = {
  args: {
    items: [
      { id: 'request', kind: 'message', role: 'user', content: 'Do all three examples match the manifest?' },
      {
        id: 'reply', kind: 'message', role: 'assistant', compactChecksums: checksums,
        content: [
          '**All three match.** I hashed the text without a trailing newline.',
          '',
          '- `abc` → `sha256:' + checksums[0] + '`',
          '- `hello` → `sha256:' + checksums[1] + '`',
          '- `hello world` → `sha256:' + checksums[2] + '`',
        ].join('\n'),
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Full coding session — agent answers a TypeScript question with tool use
// ---------------------------------------------------------------------------

const codingSession: AgentTimelineItem[] = [
  {
    id: 'user-1',
    kind: 'message',
    role: 'user',
    content:
      'I need a generic `Result<T, E>` type with helper functions for TypeScript. No external deps.',
    timestamp: t(180),
  },
  {
    id: 'status-start',
    kind: 'status',
    label: 'Planning implementation',
    detail: 'Analyzing requirements — generic Result type with Ok/Err constructors and combinators.',
    tone: 'info',
  },
  {
    id: 'tool-glob',
    kind: 'tool',
    call: {
      id: 'tc-1',
      type: 'glob',
      label: 'Find',
      status: 'success',
      detail: 'src/**/*.ts',
      output:
        'src/index.ts\nsrc/types.ts\nsrc/utils/format.ts\nsrc/utils/parse.ts',
      duration: 18,
    },
  },
  {
    id: 'tool-read',
    kind: 'tool',
    call: {
      id: 'tc-2',
      type: 'read',
      label: 'Read',
      status: 'success',
      detail: 'src/types.ts',
      output:
        '// Existing types\nexport type Maybe<T> = T | null | undefined\nexport type Nullable<T> = T | null',
      duration: 31,
    },
  },
  {
    id: 'asst-1',
    kind: 'message',
    role: 'assistant',
    content:
      "Your existing `types.ts` has `Maybe` and `Nullable` — I'll add `Result<T, E>` alongside them and write it to the same file.",
    timestamp: t(150),
  },
  {
    id: 'tool-write',
    kind: 'tool',
    call: {
      id: 'tc-3',
      type: 'write',
      label: 'Write',
      status: 'success',
      detail: 'src/types.ts',
      output: 'File written — 47 lines added.',
      duration: 22,
    },
  },
  {
    id: 'tool-bash-test',
    kind: 'tool',
    call: {
      id: 'tc-4',
      type: 'bash',
      label: 'Shell',
      status: 'success',
      detail: 'npx tsc --noEmit --strict',
      output: '✓ No type errors',
      duration: 1840,
    },
  },
  {
    id: 'status-done',
    kind: 'status',
    label: 'Type-checks clean',
    tone: 'success',
  },
  {
    id: 'asst-final',
    kind: 'message',
    role: 'assistant',
    content: `Here's the \`Result<T, E>\` implementation added to \`src/types.ts\`:

\`\`\`typescript
export type Ok<T> = { readonly ok: true; readonly value: T }
export type Err<E> = { readonly ok: false; readonly error: E }
export type Result<T, E = Error> = Ok<T> | Err<E>

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value })
export const err = <E>(error: E): Err<E> => ({ ok: false, error })

export function map<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => U,
): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result
}

export function flatMap<T, U, E>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, E>,
): Result<U, E> {
  return result.ok ? fn(result.value) : result
}

export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback
}
\`\`\`

All helpers are zero-dependency and fully typed. \`tsc --strict\` passes clean.`,
    timestamp: t(120),
  },
  {
    id: 'artifact-types',
    kind: 'artifact',
    title: 'src/types.ts',
    description: 'Result<T, E> type + ok / err / map / flatMap / unwrapOr helpers',
    tone: 'success',
    meta: <>47 lines added &middot; TypeScript &middot; Zero deps</>,
  },
]

export const CodingSession: Story = {
  args: {
    items: codingSession,
  },
}

// ---------------------------------------------------------------------------
// Long session collapsed to the first N spine rows behind a toggle
// ---------------------------------------------------------------------------

export const Collapsed: Story = {
  args: {
    items: codingSession,
    collapseAfter: 3,
  },
}

// ---------------------------------------------------------------------------
// Session with thinking indicator active
// ---------------------------------------------------------------------------

export const WhileThinking: Story = {
  args: {
    items: [
      {
        id: 'user-1',
        kind: 'message',
        role: 'user',
        content: 'Implement a distributed rate limiter using Redis sorted sets.',
        timestamp: new Date(),
      },
      {
        id: 'status-planning',
        kind: 'status',
        label: 'Reading codebase',
        tone: 'info',
      },
      {
        id: 'tool-glob',
        kind: 'tool',
        call: {
          id: 'tc-1',
          type: 'glob',
          label: 'Find',
          status: 'success',
          detail: 'src/**/*.ts',
          duration: 14,
        },
      },
    ],
    isThinking: true,
  },
}

// ---------------------------------------------------------------------------
// Tool group — parallel reads shown together
// ---------------------------------------------------------------------------

export const WithToolGroup: Story = {
  args: {
    items: [
      {
        id: 'user-1',
        kind: 'message',
        role: 'user',
        content:
          'Audit all the route handlers in src/routes/ and tell me which ones are missing auth middleware.',
        timestamp: t(90),
      },
      {
        id: 'tool-group-reads',
        kind: 'tool_group',
        title: 'Reading route files',
        calls: [
          {
            id: 'tc-1',
            type: 'read',
            label: 'Read',
            status: 'success',
            detail: 'src/routes/users.ts',
            output: "router.get('/', authMiddleware, listUsers)\nrouter.post('/', authMiddleware, createUser)",
            duration: 24,
          },
          {
            id: 'tc-2',
            type: 'read',
            label: 'Read',
            status: 'success',
            detail: 'src/routes/sessions.ts',
            output: "router.get('/', listSessions) // missing auth!\nrouter.delete('/:id', authMiddleware, deleteSession)",
            duration: 19,
          },
          {
            id: 'tc-3',
            type: 'read',
            label: 'Read',
            status: 'success',
            detail: 'src/routes/health.ts',
            output: "router.get('/', healthCheck) // intentionally public",
            duration: 11,
          },
        ],
      },
      {
        id: 'status-warn',
        kind: 'status',
        label: 'Auth gap found in sessions route',
        detail: 'GET /sessions is publicly accessible — no authMiddleware applied.',
        tone: 'warning',
      },
      {
        id: 'asst-1',
        kind: 'message',
        role: 'assistant',
        content: `Found one unprotected route:

| Route | File | Auth |
|-------|------|------|
| \`GET /users\` | users.ts | ✅ |
| \`POST /users\` | users.ts | ✅ |
| \`GET /sessions\` | sessions.ts | ❌ Missing |
| \`DELETE /sessions/:id\` | sessions.ts | ✅ |
| \`GET /health\` | health.ts | ✅ (intentional) |

**Fix:** add \`authMiddleware\` to \`router.get('/', ...)\` in \`sessions.ts\`.`,
        timestamp: t(60),
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// A settled multi-step turn folded into one row, under a long prompt that folds too
// ---------------------------------------------------------------------------

const read = (id: string, detail: string, status: 'success' | 'error' = 'success'): AgentTimelineItem => ({
  id,
  kind: 'tool',
  call: { id, type: 'read', label: 'Read', status, detail, duration: 40 },
  part: { type: 'tool', id, tool: 'read', state: status === 'error' ? { status: 'error', input: { path: detail }, error: `File not found: ${detail}` } : { status: 'completed', input: { path: detail }, output: '…' } },
})

export const FoldedSteps: Story = {
  args: {
    items: [
      {
        id: 'user-1',
        kind: 'message',
        role: 'user',
        collapsedLines: 4,
        content:
          'Build the most correct, most complete zkVM in Rust: every component of the paper, sound end to end, at 120 bits, measured against the paper\'s own tables, and then better. Start from the commission and the previous handoff; read the open blockers first. Keep one owner per path, and re-measure every gain on the same benchmark before you integrate it. Report the proving rate, proof size, verify time and peak memory at every release.',
        timestamp: t(300),
      },
      { id: 'think-1', kind: 'custom', content: <p className="text-sm text-muted-foreground">Reasoning rows sit inside the fold with the calls they led to.</p> },
      {
        id: 'fold-1',
        kind: 'fold',
        summary: 'Read the commission, reviewed the previous handoff and source claims, then checked the latest commits',
        items: [read('r1', 'inputs/commission.md'), read('r2', 'inputs/previous.md'), read('r3', 'inputs/claims.json'), read('r4', 'inputs/sources/handoff.md'), { id: 'b1', kind: 'tool', call: { id: 'b1', type: 'bash', label: 'Shell', status: 'success', detail: 'git -C repo log --oneline -5', duration: 120 } }],
      },
      { id: 'asst-1', kind: 'message', role: 'assistant', content: 'The handoff names four open blockers. I will take the proof-size one first, since the other three depend on it.' },
      {
        id: 'fold-2',
        kind: 'fold',
        items: [read('r5', 'inputs/sources/open-blockers.md'), read('r6', 'inputs/profile-examples/README.md', 'error'), read('r7', 'repo/README.md')],
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Error state
// ---------------------------------------------------------------------------

export const WithError: Story = {
  args: {
    items: [
      {
        id: 'user-1',
        kind: 'message',
        role: 'user',
        content: 'Run the test suite.',
        timestamp: t(30),
      },
      {
        id: 'tool-bash',
        kind: 'tool',
        call: {
          id: 'tc-1',
          type: 'bash',
          label: 'Shell',
          status: 'error',
          detail: 'pnpm test --run',
          output:
            'FAIL src/utils/parse.test.ts\n  ✕ parseDate handles invalid input (12ms)\n    Expected: { ok: false }\n    Received: { ok: true, value: Invalid Date }\n\nTest Suites: 1 failed, 4 passed\nTests:       1 failed, 31 passed',
          duration: 3400,
        },
      },
      {
        id: 'status-error',
        kind: 'status',
        label: '1 test failed — parseDate accepts Invalid Date',
        detail: 'src/utils/parse.test.ts:14 — parseDate should return Err for non-date strings.',
        tone: 'error',
      },
      {
        id: 'asst-1',
        kind: 'message',
        role: 'assistant',
        content: '`parseDate` returns `ok(new Date(str))` without validating `isNaN`. Fix: check `isNaN(result.getTime())` and return `err(...)` instead.',
        timestamp: t(10),
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Artifact handoff
// ---------------------------------------------------------------------------

export const WithArtifact: Story = {
  args: {
    items: [
      {
        id: 'user-1',
        kind: 'message',
        role: 'user',
        content: 'Generate an OpenAPI spec for the users API.',
        timestamp: t(60),
      },
      {
        id: 'tool-write',
        kind: 'tool',
        call: {
          id: 'tc-1',
          type: 'write',
          label: 'Write',
          status: 'success',
          detail: 'openapi.yaml',
          output: '187 lines written.',
          duration: 44,
        },
      },
      {
        id: 'asst-1',
        kind: 'message',
        role: 'assistant',
        content: 'OpenAPI 3.1 spec generated with all CRUD endpoints, request/response schemas, and error codes.',
        timestamp: t(30),
      },
      {
        id: 'artifact-spec',
        kind: 'artifact',
        title: 'openapi.yaml',
        tone: 'success',
        meta: <>187 lines &middot; OpenAPI 3.1 &middot; YAML</>,
        onClick: () => alert('Open openapi.yaml'),
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

export const Empty: Story = {
  args: {
    items: [],
    emptyState: (
      <div className="text-center text-sm text-muted-foreground">
        No messages yet — start a conversation.
      </div>
    ),
  },
}

// ---------------------------------------------------------------------------
// All status tones
// ---------------------------------------------------------------------------

export const StatusTones: Story = {
  args: {
    items: [
      {
        id: 's-default',
        kind: 'status',
        label: 'Default status',
        detail: 'Neutral informational message.',
        tone: 'default',
      },
      {
        id: 's-info',
        kind: 'status',
        label: 'Info status',
        detail: 'Agent is reading files.',
        tone: 'info',
      },
      {
        id: 's-success',
        kind: 'status',
        label: 'Success status',
        detail: 'All tests passed.',
        tone: 'success',
      },
      {
        id: 's-warning',
        kind: 'status',
        label: 'Warning status',
        detail: 'Unprotected route detected.',
        tone: 'warning',
      },
      {
        id: 's-error',
        kind: 'status',
        label: 'Error status',
        detail: '3 tests failed.',
        tone: 'error',
      },
    ],
  },
}

export const ErrorArtifact: Story = {
  args: {
    items: [
      {
        id: 'artifact-error',
        kind: 'artifact',
        title: 'Build output',
        description: 'The compiler stopped before writing the bundle.',
        meta: 'Exit code 1',
        tone: 'error',
      },
    ],
  },
}

// ---------------------------------------------------------------------------
// Full transcript through ChatContainer — the real consumer path. Tool titles
// and descriptions come from `getToolDisplayMetadata`, so this story shows the
// row grammar a product sees (not hand-written labels): prose, reasoning, a
// tool sequence, a running row, an error row, and a streaming reply.
// ---------------------------------------------------------------------------

const transcriptMessages: SessionMessage[] = [
  { id: 'u-1', role: 'user', time: { created: NOW - 240_000 } },
  { id: 'a-1', role: 'assistant', time: { created: NOW - 230_000 } },
  { id: 'u-2', role: 'user', time: { created: NOW - 60_000 } },
  { id: 'a-2', role: 'assistant', time: { created: NOW - 50_000 } },
]

const transcriptParts: Record<string, SessionPart[]> = {
  'u-1': [
    {
      type: 'text',
      text: 'The retry loop in `src/batch-writer.ts` hammers the API when the token expires. Add jittered backoff and make sure the tests cover it.',
    },
  ],
  'a-1': [
    {
      type: 'reasoning',
      text: 'The loop retries immediately on 401. I should read the writer, find where the delay is computed, add exponential backoff with jitter, and extend the existing test.',
      time: { start: NOW - 229_000, end: NOW - 226_000 },
    },
    {
      type: 'tool',
      id: 't-1',
      tool: 'read',
      state: {
        status: 'completed',
        input: { file_path: 'src/batch-writer.ts' },
        output: 'export async function flush(batch: Row[]) {\n  for (let attempt = 0; attempt < 5; attempt++) {\n    try { return await post(batch) } catch (err) { /* retry */ }\n  }\n}',
        time: { start: NOW - 225_000, end: NOW - 224_960 },
      },
    },
    {
      type: 'tool',
      id: 't-2',
      tool: 'grep',
      state: {
        status: 'completed',
        input: { pattern: 'flush\\(', path: 'src/' },
        output: 'src/batch-writer.ts:12\nsrc/batch-writer.test.ts:8\nsrc/batch-writer.test.ts:31',
        time: { start: NOW - 224_000, end: NOW - 223_970 },
      },
    },
    {
      type: 'tool',
      id: 't-3',
      tool: 'edit',
      state: {
        status: 'completed',
        input: {
          file_path: 'src/batch-writer.ts',
          old_string: '} catch (err) { /* retry */ }',
          new_string: '} catch (err) {\n      await sleep(backoff(attempt))\n    }',
        },
        output: 'Applied 1 edit',
        time: { start: NOW - 223_000, end: NOW - 222_980 },
      },
    },
    {
      type: 'tool',
      id: 't-4',
      tool: 'bash',
      state: {
        status: 'completed',
        input: { command: 'pnpm vitest run src/batch-writer.test.ts' },
        output: ' ✓ src/batch-writer.test.ts (3)\n\nTest Files  1 passed (1)\n     Tests  3 passed (3)',
        time: { start: NOW - 222_000, end: NOW - 219_600 },
      },
    },
    {
      type: 'text',
      text: 'Added `backoff(attempt)` — exponential from 200ms with ±25% jitter, capped at 5s — and the writer now waits before each retry. The existing three tests still pass.',
    },
  ],
  'u-2': [
    {
      type: 'text',
      text: 'Now add a test that proves the jitter actually spreads the retries.',
    },
  ],
  'a-2': [
    {
      type: 'tool',
      id: 't-5',
      tool: 'write',
      state: {
        status: 'completed',
        input: {
          file_path: 'src/batch-writer.jitter.test.ts',
          content: "import { backoff } from './batch-writer'\n\ntest('jitter spreads retries', () => {\n  const delays = new Set(Array.from({ length: 50 }, () => backoff(2)))\n  expect(delays.size).toBeGreaterThan(10)\n})",
        },
        output: 'File written',
        time: { start: NOW - 49_000, end: NOW - 48_970 },
      },
    },
    {
      type: 'tool',
      id: 't-6',
      tool: 'bash',
      state: {
        status: 'error',
        input: { command: '/bin/bash -lc "pnpm vitest run src/batch-writer.jitter.test.ts"' },
        output: { exitCode: 1 },
        error: "Cannot find module './batch-writer' — did you mean './batch-writer.ts'? (resolve.extensions does not include .ts in this config)",
        time: { start: NOW - 48_000, end: NOW - 46_800 },
      },
    },
    {
      type: 'tool',
      id: 't-7',
      tool: 'bash',
      state: {
        status: 'running',
        input: { command: 'pnpm vitest run src/batch-writer.jitter.test.ts --config vitest.config.ts' },
        time: { start: NOW - 3_000 },
      },
    },
    {
      type: 'text',
      text: 'The first run failed on module resolution — the test runner was picking up the root config. Re-running with the package config',
    },
  ],
}

export const FullTranscript: Story = {
  render: () => (
    <div className="h-screen">
      <ChatContainer
        presentation="timeline"
        messages={transcriptMessages}
        partMap={transcriptParts}
        isStreaming
      />
    </div>
  ),
}

const shiftParts: SessionPart[] = [
  { type: 'reasoning', id: 'time', text: 'The roster starts at midnight. I’ll check which shift owns the last hour.', time: { start: 0, end: 1280 } },
  { type: 'reasoning', id: 'handoff', text: 'The late shift ends at six. The morning handoff should use the same cutoff.', time: { start: 1400 } },
]
const shifts = [
  '// Use local hours for the handoff.',
  'export function shiftAt(hour: number) {',
  '  return hour < 6 ? "Night" : "Day";',
  '}',
].join('\n')
const shiftItems: AgentTimelineItem[] = [
  { id: 'question', kind: 'message', role: 'user', content: 'When does the night shift hand over?' },
  ...shiftParts.flatMap((part): AgentTimelineItem[] => part.type === 'reasoning' ? [{
    id: part.id!, kind: 'custom', content: <InlineThinkingItem part={part} />,
  }] : []),
  { id: 'roster', kind: 'tool', call: { id: 'roster', type: 'read', label: 'Read', detail: 'roster/shifts.ts', status: 'running', output: shifts } },
  { id: 'answer', kind: 'message', role: 'assistant', content: 'At six, `shiftAt` switches from night to day.' },
]

export const TwoThoughts: Story = {
  name: 'Two thoughts',
  args: { items: shiftItems },
}

const looks = {
  Spring: {},
  Ink: {
    '--transcript-tool-surface': 'var(--transcript-ink-step)',
    '--transcript-tool-border': 'var(--border-accent)',
    '--transcript-tool-accent': 'var(--brand-primary)',
    '--transcript-thinking-surface': 'var(--bg-input)',
    '--transcript-thinking-text': 'var(--text-secondary)',
    '--transcript-code-surface': 'var(--code-surface)',
    '--transcript-code-highlight': 'var(--code-prompt)',
  },
  Lamp: {
    '--transcript-tool-surface': 'var(--transcript-lamp-step)',
    '--transcript-tool-border': 'color-mix(in srgb, var(--transcript-lamp-light) 35%, var(--border-subtle))',
    '--transcript-tool-accent': 'var(--transcript-lamp-light)',
    '--transcript-thinking-surface': 'radial-gradient(130% 190% at 16% -55%, color-mix(in srgb, var(--transcript-lamp-light) 24%, transparent), transparent 82%), var(--transcript-lamp-step)',
    '--transcript-thinking-text': 'var(--text-primary)',
    '--transcript-code-surface': 'var(--transcript-lamp-step)',
    '--transcript-code-highlight': 'var(--transcript-lamp-light)',
  },
}

export const TranscriptLooks: Story = {
  name: 'Transcript looks',
  render: () => <div className="mx-auto grid max-w-[96rem] gap-6 p-4 xl:grid-cols-3">
    {Object.entries(looks).map(([name, style]) => <section key={name} aria-label={name}>
      <h2 className="px-4 text-lg font-semibold text-foreground">{name}</h2>
      <AgentTimeline items={shiftItems} style={style as CSSProperties} />
    </section>)}
  </div>,
}

function HandoffStream() {
  const { messages, partMap, isStreaming, beginAssistantMessage, applySdkEvent, completeAssistantMessage, reset } = useSdkSession();
  const [take, replay] = useState(0);
  useEffect(() => {
    reset();
    const id = beginAssistantMessage({ id: 'handoff' });
    const start = Date.now();
    const blocks = [
      { type: 'reasoning', id: 'roster', time: { start }, text: 'I’ll read the night roster and check the end of the shift.' },
      { type: 'reasoning', id: 'hours', time: { start }, text: 'The cutoff uses local time, so the date does not change the answer.' },
      { type: 'text', id: 'reply', text: 'The morning shift takes over at six local time.' },
    ];
    let offset = 0;
    const timer = window.setInterval(() => {
      for (const { text, ...part } of blocks) {
        const delta = text.slice(offset, offset + 1);
        if (delta) applySdkEvent({ type: 'message.part.updated', data: { part, delta } }, { messageId: id });
      }
      offset++;
      if (blocks.every(block => offset >= block.text.length)) {
        window.clearInterval(timer);
        for (const block of blocks.filter(block => block.type === 'reasoning')) {
          applySdkEvent({ type: 'message.part.updated', data: { part: { ...block, time: { start, end: Date.now() } } } }, { messageId: id });
        }
        completeAssistantMessage({ messageId: id });
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [take, reset, beginAssistantMessage, applySdkEvent, completeAssistantMessage]);
  return <section className="mx-auto max-w-3xl p-4">
    <button className="rounded-md border border-border px-3 py-2 text-sm text-foreground" onClick={() => replay(value => value + 1)}>Replay stream</button>
    <ChatContainer presentation="timeline" messages={messages} partMap={partMap} isStreaming={isStreaming} />
  </section>;
}

export const StreamingThoughts: Story = {
  name: 'Streaming thoughts',
  render: () => <HandoffStream />,
}
