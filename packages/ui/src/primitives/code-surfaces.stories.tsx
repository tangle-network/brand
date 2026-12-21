import type { Meta, StoryObj } from '@storybook/react'
import type { ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { CodeBlock } from './code-block'
import { CommandRow, CopyChip } from './command-row'
import { codeSurfacePresentation as surface, type CopyState } from '../lib/code-presentation'

/**
 * Every code surface side by side, on paper and on ink. Commands and terminals are always ink;
 * code blocks, inline code and the icon Copy take the light or dark of their section.
 * All colours come from Brand's --code-* roles; nothing here types a hex.
 */
const meta: Meta = {
  title: 'Primitives/Code surfaces',
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj

const LONG = 'curl -fsSL https://tangle.tools/install.sh | sh -s -- --channel stable --prefix "$HOME/.local" --with-completions'
const SAMPLE = `import { Sandbox } from "@tangle-network/sandbox";

// Start a box and run one command in it.
const box = await Sandbox.create({ image: "node:22", cpu: 2 });
const result = await box.exec("node --version");
console.log(result.stdout, 42);`

const STATES: CopyState[] = ['idle', 'done', 'failed']

/** A Copy chip held in one state, to show what the shared stylesheet draws for it. */
function HeldChip({ state, size }: { state: CopyState; size: 'word' | 'icon' }) {
  return (
    <button type="button" tabIndex={-1} aria-label={`Copy, ${state}`} data-copy-size={size} data-copy-state={state} className={surface.copy}>
      {size === 'word'
        ? <span className={surface.copyFace}><span data-copy-show="idle">Copy</span><span data-copy-show="done">Copied</span></span>
        : <span className={surface.copyFace}><Copy aria-hidden data-copy-show="idle" /><Check aria-hidden data-copy-show="done" /></span>}
    </button>
  )
}

/** A command row held in one state. */
function HeldRow({ state, command }: { state: CopyState; command: string }) {
  return (
    <div data-code-scheme="dark" className={surface.commandRow}>
      <span aria-hidden="true" className={surface.prompt} />
      <code className={surface.command}>{command}</code>
      <HeldChip state={state} size="word" />
    </div>
  )
}

function Section({ scheme, children }: { scheme: 'light' | 'dark'; children: ReactNode }) {
  return (
    <section
      data-code-scheme={scheme}
      style={{ padding: '2rem 1rem', background: 'var(--code-surface)', color: 'var(--code-text)', display: 'grid', gap: '1.5rem', fontFamily: 'var(--font-sans)' }}
    >
      <h2 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>{scheme === 'light' ? 'On paper' : 'On a dark section'}</h2>
      {children}
    </section>
  )
}

function Label({ children }: { children: ReactNode }) {
  return <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--code-dim)' }}>{children}</p>
}

function Surfaces({ scheme }: { scheme: 'light' | 'dark' }) {
  return (
    <Section scheme={scheme}>
      <Label>Command row: live. Click Copy, or anywhere on the row.</Label>
      <CommandRow command="npm install -g @tangle-network/cli" copyLabel="Copy install command" />
      <Label>A long command wraps under its own first letter and is never cut.</Label>
      <CommandRow command={LONG} copyLabel="Copy install script command" />
      <Label>Command row: idle, done, failed.</Label>
      {STATES.map((state) => <HeldRow key={state} state={state} command="tangle sandbox create --image node:22" />)}
      <Label>Terminal: the same ink frame, output under the command's first letter.</Label>
      <div data-code-scheme="dark" className={surface.terminal}>
        <CommandRow command="tangle --help" copyLabel="Copy help command" />
        <pre className={surface.output}>{'Usage: tangle <command> [options]\n\n'}
          {'  sandbox   '}<span className={surface.dim}>Create, list and stop sandboxes</span>{'\n'}
          {'  login     '}<span className={surface.dim}>Sign in to your Tangle account</span>{'\n'}
          {'  run       '}<span className={surface.dim}>Run an agent on a task</span></pre>
      </div>
      <Label>Code block: follows its section.</Label>
      <CodeBlock code={SAMPLE} language="typescript" className={surface.codeRoles} />
      <Label>Inline code: follows its section.</Label>
      <p style={{ margin: 0, fontSize: 'var(--font-size-base)', lineHeight: 1.6 }}>
        Set <code className={surface.inline}>TANGLE_API_KEY</code> before you run <code className={surface.inline}>tangle login</code>.
      </p>
      <Label>Copy, word and icon: idle, done, failed. The width never changes.</Label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
        {STATES.map((state) => <HeldChip key={`w-${state}`} state={state} size="word" />)}
        {STATES.map((state) => <HeldChip key={`i-${state}`} state={state} size="icon" />)}
        <CopyChip text="sk_live_example" label="Copy example key" />
      </div>
    </Section>
  )
}

export const CodeSurfaces: Story = {
  name: 'Code surfaces',
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 32rem), 1fr))' }}>
      <Surfaces scheme="light" />
      <Surfaces scheme="dark" />
    </div>
  ),
}
