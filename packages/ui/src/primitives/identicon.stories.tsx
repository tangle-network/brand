import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { ChatSidebarRow } from "../chat/chat-sidebar";
import { UserMessage } from "../chat/user-message";
import { SpeakerHeader } from "../chat/speaker";
import { ComposerAgentTiles, RunningWorkStrip } from "../chat/composer";
import { IconTile } from "./icon-tile";
import { Identicon } from "./identicon";
import { ProductMark } from "./product-mark";

const meta = {
  title: "Primitives/Identicon",
  component: Identicon,
  args: { seed: "Research lead" },
  parameters: { layout: "padded" },
} satisfies Meta<typeof Identicon>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Wall: Story = {
  render: () => <div className="grid grid-cols-1 gap-6">
    {[16, 24, 48, 96].map(size => <section key={size} className="min-w-0" aria-label={`${size} pixels`}>
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">{size} px</h2>
      <div className="grid w-fit max-w-full gap-2" style={{
        width: 10 * size + 72, gridTemplateColumns: `repeat(auto-fill, ${size}px)`,
      }}>
        {Array.from({ length: 60 }, (_, i) =>
          <Identicon key={i} size={size} seed={`studio-agent-${i}`} label={`Agent ${i + 1}`} />)}
      </div>
    </section>)}
  </div>,
};

const team = [
  { id: "ap_research", name: "Research lead", task: "Turn the question into a research plan." },
  { id: "ap_maths", name: "Mathematical reviewer", task: "Work as a second reader on the proof." },
];

function AgentList({ before = false }: { before?: boolean }) {
  return <section aria-label="Your agents" className="max-w-sm rounded-2xl bg-[var(--chat-popover)] p-2 text-[var(--chat-ink)] shadow-[var(--chat-shadow)]">
    <h2 className="px-3 py-2 text-sm font-medium text-[var(--chat-muted)]">Your agents</h2>
    <ul>{team.map(agent => <li key={agent.id} className="flex items-start gap-3 px-3 py-3">
      <IconTile size="sm" name={agent.name} seed={agent.id} person={before} className={before ? "rounded-full" : undefined} />
      <div><strong className="text-base font-semibold">{agent.name}</strong>
        <p className="text-sm text-[var(--chat-muted)]">{agent.task}</p>
      </div>
    </li>)}</ul>
  </section>;
}

export const AgentListBefore: Story = { render: () => <AgentList before /> };
export const AgentListAfter: Story = { render: () => <AgentList /> };

const referenceTeam = ["Disco", "Lead", "Critic", "Scout"].map(name => ({ label: name, value: name }));
function TileRow() {
  const [agents, setAgents] = useState(referenceTeam);
  const [value, setValue] = useState(agents[0].value);
  function addAgent() {
    const name = `Agent ${agents.length + 1}`;
    setAgents([...agents, { label: name, value: name }]);
    setValue(name);
  }
  return <div className="tc-settings max-w-full" data-state="open">
    <ComposerAgentTiles agents={agents} value={value} onChange={setValue} onNew={addAgent} />
  </div>;
}
export const AgentTiles: Story = { render: () => <TileRow /> };

export const UnknownMaker: Story = {
  render: () => <div className="flex w-fit items-center gap-3 rounded-xl bg-[var(--chat-popover)] p-4 text-[var(--chat-ink)] shadow-[var(--chat-shadow)]">
    <IconTile person name="Northstar Labs" />
    <ProductMark name="Northstar Labs" size={32} decorative />
    <span>Northstar Labs</span>
  </div>,
};

export const Blink: Story = { args: { seed: "ap_research", size: 96, idle: true, label: "Research lead" } };

function Session() {
  const [selected, setSelected] = useState(team[0]);
  return <div className="grid max-w-xl gap-4 text-[var(--chat-ink)]">
    <nav aria-label="Agents" className="grid gap-1">
      {team.map(agent => <ChatSidebarRow key={agent.id} label={agent.name} agent={agent.name} agentId={agent.id}
        selectionTone="neutral" selected={selected.id === agent.id} onClick={() => setSelected(agent)} />)}
    </nav>
    <RunningWorkStrip title="Reviewing the research plan" detail="2 agents" agents={team} motion="still"
      action={<a href="#agent-reply">Read reply</a>} />
    <article id="agent-reply" tabIndex={-1} className="scroll-mt-4">
      <SpeakerHeader speaker={selected} />
      <p className="mt-2">{selected.task}</p>
    </article>
  </div>;
}
export const InASession: Story = { render: () => <Session /> };

export const ViaAuthors: Story = {
  render: () => <div className="grid max-w-lg gap-4">
    <UserMessage author={{ id: "local-1", productId: "claude-code", name: "Via Claude Code" }}
      content="I checked the first step of the proof." />
    <UserMessage author={{ id: "ap_maths", name: "Via Mathematical reviewer" }}
      content="The bound also holds when the two sets overlap." />
  </div>,
};
