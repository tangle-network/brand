import { expect, userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { ComposerExample, DraftExample, draftStates, TerminalExample } from "./composer.example";

type Props = React.ComponentProps<typeof ComposerExample> & Partial<React.ComponentProps<typeof DraftExample>> & {
  panel?: "closed" | "attach" | "settings" | "models" | "older" | "harness" | "effort";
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
    <div className="mx-auto max-w-[760px]" data-draft-state={args.state} data-control-state={args.controlState}>{args.variant ? <DraftExample key={args.variant + args.state} variant={args.variant} state={args.state ?? "empty"} draft={args.draft} /> : <ComposerExample key={`${args.controlState}-${args.initialEffort}-${args.initialModel}`} {...args} />}</div>
  </main>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = await canvas.findByRole("textbox");
    await expect(field).toBeVisible();
    const body = within(canvasElement.ownerDocument.body);
    if (args.panel === "attach") await userEvent.click(canvas.getByRole("button", { name: "Add to chat" }));
    if (args.panel && !["closed", "attach"].includes(args.panel)) {
      await userEvent.click(canvas.getByRole("button", { name: /^(Agent .+, )?model / }));
      await expect(await body.findByRole("radiogroup", { name: "Model" })).toBeVisible();
      if (args.panel === "older") {
        const older = await body.findByRole("radio", { name: "GPT-4.1 mini" });
        older.scrollIntoView({ block: "center" });
        await expect(older).toBeVisible();
      }
      if (args.panel === "harness") {
        await userEvent.click(body.getByRole("button", { name: /^Runs on / }));
        await expect(await body.findByRole("radiogroup", { name: "Runs on" })).toBeVisible();
      }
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
    initialEffort: { control: "select", options: [0, 1, 2, 3, 4] },
    panel: { control: "select", options: ["closed", "attach", "settings", "models", "older", "harness", "effort"] },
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

export const Settings: Story = { args: { controlState: "default", panel: "closed", initialEffort: 2, initialDraft: "Review the shoreline observations." } };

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
export const Models: Story = { args: { showcase: true, panel: "models" } };
export const OlderModels: Story = { args: { showcase: true, panel: "older" } };
export const RunsOn: Story = { args: { showcase: true, panel: "harness" } };
export const ThinkingFollowsTheModel: Story = {
  args: { showcase: true, initialModel: "anthropic/claude-sonnet-4-5" },
  play: async ({ canvasElement }) => {
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(await body.findByRole("button", { name: /^Agent Disco/ }));
    const slider = body.getByRole("slider");
    slider.focus();
    await userEvent.keyboard("{End}");
    await expect(slider).toHaveAttribute("aria-valuetext", "Ultra");
    for (const [model, stop] of [["GLM 5.3", "Extended"], ["GPT-5.2", "Persistent"], ["Claude Sonnet 4.5", "Ultra"]] as const) {
      await userEvent.click(await body.findByRole("radio", { name: model }));
      await expect(slider).toHaveAttribute("aria-valuetext", stop);
      if (model === "GLM 5.3") await expect(body.getByText("Ultra is not available on GLM 5.3. Using Extended.")).toBeVisible();
    }
    await expect(body.queryByText(/is not available/)).toBeNull();
    slider.focus();
  },
};

// The model control, closed and open, at both widths and in both themes.
// The menu is one surface: agents, a model list grouped by maker with the runner in each row, then Runs on and Thinking.
const open = { args: { panel: "models", initialModel: "anthropic/claude-fable-5-2" } } as const;
export const ModelMenuDarkDesktop: Story = { ...DarkDesktop, ...open };
export const ModelMenuLightDesktop: Story = { ...LightDesktop, ...open };
export const ModelMenuDarkPhone: Story = { ...DarkPhone, ...open };
export const ModelMenuLightPhone: Story = { ...LightPhone, ...open };

// A long agent name and a long model name. The control shows the agent's picture, never its initials.
// On a phone the maker's prefix goes first ("Fable 5.2") and the level becomes a small meter.
const long = { args: { longNames: true, initialModel: "anthropic/claude-fable-5-2", initialEffort: 3 } } as const;
export const LongNamesDarkDesktop: Story = { ...DarkDesktop, ...long };
export const LongNamesLightDesktop: Story = { ...LightDesktop, ...long };
export const LongNamesDarkPhone: Story = { ...DarkPhone, ...long };
export const LongNamesLightPhone: Story = { ...LightPhone, ...long };

// Only a model, no agent: the control stays as wide as its words, its chevron beside the label.
const modelOnly = { args: { agentless: true, initialModel: "anthropic/claude-fable-5-2" } } as const;
export const ModelOnlyDarkDesktop: Story = { ...DarkDesktop, ...modelOnly };
export const ModelOnlyLightPhone: Story = { ...LightPhone, ...modelOnly };

// Twelve runners, each with its own mark, searchable, with the count of those that can run here.
const runners = { args: { allRunnersShown: true, panel: "harness" } } as const;
export const RunnersDarkDesktop: Story = { ...DarkDesktop, ...runners };
export const RunnersLightDesktop: Story = { ...LightDesktop, ...runners };
export const RunnersDarkPhone: Story = { ...DarkPhone, ...runners };
export const RunnersLightPhone: Story = { ...LightPhone, ...runners };
