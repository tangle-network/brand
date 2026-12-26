import { expect, userEvent, waitFor, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { ChoicePanelExample, type PanelExampleProps } from "./choice-panel.example";
import { ChatComposer, ChoiceField, ChoicePanel, type ComposerChoice } from "./composer";
import { ThinkingLine } from "./thinking";
import { Field } from "../primitives/field";
import { useRef, useState } from "react";

type Props = PanelExampleProps & { open?: "rest" | "agent" | "model" | "program"; typed?: string };
const meta = {
  title: "Chat/Choice panel",
  component: ChoicePanelExample,
  parameters: { layout: "fullscreen", docs: { description: { component: "Who answers, on which model, and how hard it thinks. The panel opens over the message box, and its lists open in its own place. Typing in it finds any agent, model or program." } } },
  render: ({ open: _open, typed: _typed, ...args }: Props) => <main className="flex min-h-dvh flex-col justify-end bg-[var(--chat-panel)] px-3 pb-4 text-[color:var(--chat-ink)] sm:px-8" style={args.middle ? { justifyContent: "center" } : undefined}>
    <div className="mx-auto w-full max-w-[760px]"><ChoicePanelExample {...args} /></div>
  </main>,
  play: async ({ canvasElement, args }) => {
    if (!args.open) return;
    const page = canvasElement.ownerDocument;
    await userEvent.click(canvasElement.querySelector<HTMLElement>(".tc-control")!);
    const panel = await within(page.body).findByRole("dialog");
    await waitFor(() => expect(panel.contains(page.activeElement)).toBe(true));
    if (args.open === "agent") await userEvent.click(panel.querySelector('[data-opens="agent"]')!);
    if (args.open === "model" || args.open === "program") await userEvent.click(panel.querySelector('[data-opens="model"]')!);
    if (args.open === "program") await userEvent.click(panel.querySelector(".tc-choices-aside")!);
    if (args.typed) await userEvent.keyboard(args.typed);
  },
} satisfies Meta<Props>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AtRest: Story = { args: { open: "rest" } };
export const InANewChat: Story = { args: { open: "model", middle: true } };
export const Models: Story = { args: { open: "model" } };
export const ThreePlans: Story = { args: { open: "model", plans: true } };
export const FourAgents: Story = { args: { open: "agent" } };
export const OneAgent: Story = { args: { open: "agent", crew: 1 } };
export const FortyAgents: Story = { args: { open: "agent", crew: 40 } };
export const TwoOfOneName: Story = { args: { open: "agent", twins: true } };
export const ALongName: Story = { args: { open: "agent", long: true } };
export const ALongNameAtRest: Story = { args: { open: "rest", long: true } };
export const Programs: Story = { args: { open: "program" } };
export const AChatWithOneAgent: Story = { args: { open: "rest", crew: 0 } };
export const AnAgentWithoutItsTools: Story = { args: { open: "rest", crew: 0, without: true } };
export const AnyName: Story = { args: { open: "rest", typed: "read" } };
export const NeedsAKey: Story = { args: { open: "rest", typed: "clau" } };
export const NothingFound: Story = { args: { open: "rest", typed: "quaternion" } };
export const EmptyBalance: Story = { args: { open: "rest", state: "empty" } };
export const EmptyBalanceModels: Story = { args: { open: "model", state: "empty" } };
export const EmptyBalanceWithPlans: Story = { args: { open: "model", state: "empty", plans: true } };
export const AModelStopped: Story = { args: { open: "rest", state: "stopped" } };
export const OneOfTheModelsStopped: Story = { args: { open: "model", state: "stopped" } };
export const ItsProgramIsGone: Story = { args: { open: "rest", state: "gone" } };
export const Loading: Story = { args: { open: "rest", state: "loading" } };
export const DidNotLoad: Story = { args: { open: "rest", state: "failed" } };
export const NoModels: Story = { args: { open: "rest", state: "none" } };
export const LongLevelNames: Story = { args: { open: "rest", levels: ["auto", "none", "minimal", "low", "medium", "high", "xhigh"] } };

const form: ComposerChoice[] = [
  { value: "google/gemini-4-neon", label: "Gemini 4 Neon", price: { in: 3, out: 15 } }, { value: "xai/grok-4.7", label: "Grok 4.7", price: { in: 2, out: 6 } },
  { value: "deepseek/deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash", price: { in: .45, out: 1.8 } },
];
function InAFormExample() {
  const [model, setModel] = useState("xai/grok-4.7");
  const [wish, setWish] = useState("high");
  const [program, setProgram] = useState("opencode");
  return <div className="mx-auto grid max-w-[420px] gap-5 pt-[8vh]">
    <Field label="Model"><ChoiceField aria-label="Model" value={model} onChange={setModel} groups={[{ key: "balance", label: "From your Tangle balance", unit: "per million tokens", options: form }]}
      program={{ value: program, onChange: setProgram, options: [{ value: "opencode", label: "OpenCode", description: "The usual choice" }, { value: "claude-code", label: "Claude Code" }, { value: "pi", label: "Pi" }] }} /></Field>
    <ThinkingLine modelLabel="Grok 4.7" stops={["auto", "low", "medium", "high"]} wish={wish} onWishChange={setWish} />
    <ChoiceField aria-label="Model" value="" placeholder="Same as the others" onChange={() => {}} options={form} />
    <ChoiceField aria-label="Model" value="old" onChange={() => {}} options={[{ value: "old", label: "Grok 4.2", provider: "xai", disabled: true, trouble: "Not answering right now" }, ...form]} />
  </div>;
}
export const InAForm: Story = { render: () => <main className="min-h-dvh bg-[var(--chat-panel)] p-4 text-[color:var(--chat-ink)]"><InAFormExample /></main> };

const onTheServer: ComposerChoice[] = ["Kimi K3.1 Pro", "Kimi K3 Turbo", "Kestrel 2"].map(label => ({ value: `far/${label}`, label, provider: "moonshot" }));
/** Its server knows more models than it sent, and answers a short search last. */
function AskingExample() {
  const [asked, setAsked] = useState<string[]>([]);
  const [found, setFound] = useState<ComposerChoice[]>([]);
  const [model, setModel] = useState(form[1]!);
  const last = useRef("");
  const ask = (query: string) => {
    last.current = query;
    setAsked(all => [...all, query]);
    if (!query) return setFound([]);
    setTimeout(() => { if (last.current === query) setFound(onTheServer.filter(({ label }) => label.toLowerCase().includes(query.toLowerCase()))); }, 700 - 150 * Math.min(query.length, 4));
  };
  const options = [...form, ...found].filter(choice => choice.value !== model.value);
  return <><output data-asked="" className="sr-only">{JSON.stringify(asked)}</output>
    <ChatComposer twoRows value="" onValueChange={() => {}} onSend={() => {}} placeholder="Write a message…"
      controls={<ChoicePanel model={{ value: model.value, options: [model, ...options], onChange: value => setModel([...options, model].find(choice => choice.value === value)!), onQuery: ask }} />} /></>;
}
export const AsksAServer: Story = { render: () => <main className="flex min-h-dvh flex-col justify-end bg-[var(--chat-panel)] p-4 text-[color:var(--chat-ink)]"><div className="mx-auto w-full max-w-[760px]"><AskingExample /></div></main> };

const three: ComposerChoice[] = [{ value: "disco", label: "Disco", description: "Plans and starts research" }, { value: "proof", label: "Proof checker", description: "Looks for the gap in a proof" },
  { value: "tide", label: "Tide table keeper", description: "Keeps tide and current tables" }];
function AFewAgentsExample() {
  const [agent, setAgent] = useState("disco");
  return <div className="mx-auto grid max-w-[420px] gap-5 pt-[8vh]">
    <ChoiceField kind="agent" aria-label="All shown" value={agent} onChange={setAgent} options={three} />
    <ChoiceField kind="agent" aria-label="One hidden" value={agent} onChange={setAgent} options={three.map(choice => choice.value === "tide" ? { ...choice, searchOnly: true } : choice)} />
  </div>;
}
export const AFewWithOneHidden: Story = { render: () => <main className="min-h-dvh bg-[var(--chat-panel)] p-4 text-[color:var(--chat-ink)]"><AFewAgentsExample /></main> };
