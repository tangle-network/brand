import { expect, userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { ChoiceFieldsExample, ChoiceListExample, ComposerExample, DraftExample, draftStates, manyAgents, TerminalExample } from "./composer.example";
import { ThinkingPicker } from "./thinking";

type Props = React.ComponentProps<typeof ComposerExample> & Partial<React.ComponentProps<typeof DraftExample>> & {
  panel?: "closed" | "attach" | "settings" | "models" | "harness" | "effort";
};
const meta = {
  title: "Chat/Composer",
  component: ComposerExample,
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: "Open the agent beside Send to choose a model, harness and thinking level. Spring motion signals an active turn. Choose an orbit for ongoing background work, or still for a quiet monitoring surface." } },
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
  render: (args: Props) => <main className="min-h-dvh bg-[var(--chat-panel)] px-4 pt-[18vh] text-[color:var(--chat-ink)]">
    <div className="mx-auto max-w-[760px]" data-draft-state={args.state} data-control-state={args.controlState}>{args.variant ? <DraftExample key={args.variant + args.state} variant={args.variant} state={args.state ?? "empty"} draft={args.draft} /> : <ComposerExample key={`${args.controlState}-${args.initialThinking}-${args.initialHarness}-${args.initialModel}`} {...args} />}</div>
  </main>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = await canvas.findByRole("textbox");
    await expect(field).toBeVisible();
    const body = within(canvasElement.ownerDocument.body);
    if (args.panel === "attach") await userEvent.click(canvas.getByRole("button", { name: "Add to chat" }));
    if (args.panel && !["closed", "attach"].includes(args.panel)) {
      await userEvent.click(canvas.getByRole("button", { name: /^Agent .+, model/ }));
      if (args.panel === "models") {
        await userEvent.click(body.getByRole("button", { name: /^Model / }));
        await expect(await body.findByRole("listbox", { name: "Models" })).toBeVisible();
      }
      if (args.panel === "harness") await userEvent.click(body.getByRole("button", { name: /^Runs on / }));
      if (args.panel === "effort") {
        body.getByRole("button", { name: /^Runs on / }).focus();
        await userEvent.tab();
        await expect(body.getByRole("slider")).toHaveFocus();
      }
    }
    if (args.variant && args.state === "empty") {
      const action = { chat: "Send message", command: "Run", reply: "Reply", post: "Post" }[args.variant];
      await expect(canvas.getByRole("button", { name: action })).toBeDisabled();
    }
  },
  argTypes: {
    state: { control: "select", options: draftStates },
    initialThinking: { control: "select", options: ["none", "minimal", "low", "medium", "high", "xhigh", "ultracode"] },
    panel: { control: "select", options: ["closed", "attach", "settings", "models", "harness", "effort"] },
  },
} satisfies Meta<Props>;
export default meta;
type Story = StoryObj<typeof meta>;
export const DarkDesktop: Story = { globals: { theme: "dark", viewport: { value: "desktop" } } };
export const LightDesktop: Story = { globals: { theme: "light", viewport: { value: "desktop" } } };
export const DarkPhone: Story = { globals: { theme: "dark", viewport: { value: "phone" } } };
export const LightPhone: Story = { globals: { theme: "light", viewport: { value: "phone" } } };

// A resumed turn keeps its attached file available while the next message is drafted.
const resumed = {
  args: { motion: "orbit", layout: "grouped", initialFile: "survey-notes.md", initiallyWorking: true },
  parameters: { docs: { description: { story: "The orbit follows the edge while the agent works. The file stays attached to the next draft." } } },
} as const;
export const ResumedDarkDesktop: Story = { ...DarkDesktop, ...resumed };
export const ResumedLightDesktop: Story = { ...LightDesktop, ...resumed };
export const ResumedDarkPhone: Story = { ...DarkPhone, ...resumed };
export const ResumedLightPhone: Story = { ...LightPhone, ...resumed };

export const ChatDraft: Story = { args: { variant: "chat", state: "empty" } };

// The centre line: a draft that fits on one line shares the row with the buttons and sits on their centre line.
// A wrapped draft or a file takes the full width above them, and the composer grows upward.
export const OneLineDraft: Story = { args: { variant: "chat", state: "typed", draft: "Map the tide pools" } };
export const WrappedDraft: Story = {
  args: { variant: "chat", state: "typed", draft: "Compare this week's shoreline observations with last spring's survey and mark every site where the count moved" },
};
export const DraftWithFile: Story = { args: { variant: "chat", state: "attachment", draft: "Map the tide pools" } };

export const PostDraft: Story = { args: { variant: "post", state: "empty" } };

export const CommandDraft: Story = { args: { variant: "command", state: "empty" } };

export const ReplyDraft: Story = { args: { variant: "reply", state: "empty" } };

export const Settings: Story = { args: { controlState: "default", panel: "closed", initialDraft: "Review the shoreline observations." } };

export const Terminal: Story = {
  render: () => <main className="min-h-dvh bg-[var(--chat-panel)] px-4 pt-[18vh]">
    <div className="mx-auto max-w-[760px]"><TerminalExample /></div>
  </main>,
};

export const Rest: Story = { args: { showcase: true } };
export const FocusedWithText: Story = { args: { showcase: true, focusDraft: true, initialFile: "proof.rs" } };
export const Working: Story = { args: { showcase: true, initiallyWorking: true } };
export const InkOrbit: Story = { args: { ...Working.args, motion: "orbit" } };
export const DeskLight: Story = { args: { ...Working.args, motion: "desk" } };
export const LampLight: Story = { args: { ...FocusedWithText.args, motion: "lamp" } };
export const Still: Story = { args: { ...Working.args, motion: "still" } };
export const AgentSettings: Story = { args: { showcase: true, panel: "effort", initialModel: "moonshot/kimi-k3" } };
// Every face is in view, four to a row. A longer list scrolls in place and ends with New.
export const ManyAgents: Story = { args: { showcase: true, panel: "settings", initialAgents: manyAgents } };
export const Models: Story = { args: { showcase: true, panel: "models" } };
export const RunsOn: Story = { args: { showcase: true, panel: "harness" } };
// One wish across agents. Each pair offers its own levels, by the agent's own names, and says what runs instead.
export const ThinkingFollowsTheModel: Story = {
  args: { showcase: true, initialHarness: "claude-code", initialModel: "anthropic/claude-opus-5-5" },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    const choose = async (menu: RegExp, row: RegExp) => {
      // On a phone the settings come back once the list's sheet has closed.
      await userEvent.click(await body.findByRole("button", { name: menu }));
      await userEvent.click(await body.findByRole("option", { name: row }));
      await body.findByRole("button", { name: menu });
    };
    await userEvent.click(await body.findByRole("button", { name: /^Agent Disco/ }));
    body.getByRole("slider").focus();
    await userEvent.keyboard("{End}");
    await expect(body.getByRole("slider")).toHaveAttribute("aria-valuetext", "Max");
    await choose(/^Runs on /, /Codex/);
    await expect(body.getByRole("slider")).toHaveAttribute("aria-valuetext", "Extra high");
    await expect(body.getByText("Max is not available on GPT-5.2. Using Extra high.")).toBeVisible();
    await choose(/^Runs on /, /Kimi Code/);
    await expect(body.getByRole("slider")).toHaveAttribute("aria-valuetext", "Max");
    await choose(/^Runs on /, /OpenCode/);
    await choose(/^Model /, /Llama 3.3 70B/);
    await expect(body.queryByRole("slider")).toBeNull();
    await expect(body.getByText("Llama 3.3 70B has no thinking levels.")).toBeVisible();
    await choose(/^Runs on /, /Claude Code/);
    await choose(/^Model /, /Claude Opus 5.5/);
    await expect(body.getByRole("slider")).toHaveAttribute("aria-valuetext", "Max");
    await expect(body.queryByText(/is not available|no thinking levels/)).toBeNull();
    body.getByRole("slider").focus();
  },
};

// OpenCode runs this model, and only Codex has its Ultra and Persistent. Choosing one goes to Codex, and the agent's row shows it.
export const AModeOfAnotherAgent: Story = {
  args: { showcase: true, initialModel: "openai/gpt-6.3-astra" },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", { name: /^Agent Disco/ }));
    await expect(body.getByRole("button", { name: "Runs on OpenCode" })).toBeVisible();
    await userEvent.click(body.getByRole("button", { name: "Ultra on Codex" }));
    await expect(body.getByRole("button", { name: "Runs on Codex" })).toBeVisible();
    await expect(body.getByRole("slider")).toHaveAttribute("aria-valuetext", "Ultra");
    await userEvent.click(body.getByRole("switch", { name: "Persistent" }));
    await expect(body.getByText("Set by Persistent")).toBeVisible();
    await expect(body.getByRole("button", { name: /GPT-6.3 Astra, Persistent$/, hidden: true })).toBeInTheDocument();
  },
};
export const AModeStartsANewChat: Story = { args: { showcase: true, started: true, initialModel: "openai/gpt-6.3-astra", panel: "settings" } };

/** Turned on with `twoRows`: the words across the whole box, large controls, and the logos of who answers joined in one button. */
export const TwoRows: Story = { args: { showcase: true, openingWork: false, twoRows: true, initialModel: "deepseek/v4" } };
export const TwoRowsWithText: Story = { args: { ...TwoRows.args, initialDraft: "Compare the three harbour surveys and tell me which depth readings disagree by more than half a metre.\nStart with the 2024 one.",
  initialAgents: [{ value: "disco", label: "Keeper of the quarterly harbour survey notes" }] } };

/** One list for a model or a coding agent, wherever it is chosen. */
export const ChoiceStates: Story = {
  render: () => <main className="grid min-h-dvh content-start gap-6 bg-[var(--chat-panel)] p-4 text-[color:var(--chat-ink)] lg:grid-cols-3">
    <ChoiceListExample /><ChoiceListExample state="loading" /><ChoiceListExample state="failed" /><ChoiceListExample kind="agent" /><ChoiceListExample state="empty" /><ChoiceFieldsExample />
  </main>,
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("alert")).toHaveTextContent("Couldn’t load the models.");
  },
};

/** The same control in a settings form. */
export const ThinkingField: Story = {
  render: () => <main className="min-h-dvh bg-[var(--chat-panel)] px-4 pt-[18vh] text-[color:var(--chat-ink)]">
    <div className="mx-auto grid max-w-[420px] gap-6">
      <ThinkingPicker modelLabel="Claude Opus 5.5" harness="claude-code" harnessLabel="Claude Code" auto value="auto" />
      <ThinkingPicker modelLabel="Kimi K3" harness="kimi-code" harnessLabel="Kimi Code" value="low" />
      <ThinkingPicker modelLabel="GPT-5.6 Luna" harness="codex" harnessLabel="Codex" value="ultracode"
        model={{ id: "openai/gpt-5.6-luna", efforts: ["none", "low", "medium", "high", "xhigh", "max"] }} />
      <ThinkingPicker modelLabel="Llama 3.3 70B" harness="opencode" harnessLabel="OpenCode" model={{ supportsReasoning: false }} />
    </div>
  </main>,
  play: async ({ canvasElement }) => {
    const sliders = within(canvasElement).getAllByRole("slider");
    await expect(sliders).toHaveLength(3);
    await expect(sliders[2]).toHaveAttribute("aria-valuetext", "Ultra");
  },
};
