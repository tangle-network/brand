import { expect, userEvent, within } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react";
import { ComposerExample, DraftExample, draftStates, TerminalExample } from "./composer.example";

type Props = React.ComponentProps<typeof ComposerExample> & Partial<React.ComponentProps<typeof DraftExample>> & {
  panel?: "closed" | "attach" | "settings" | "older" | "effort";
};
const meta = {
  title: "Chat/Composer",
  component: ComposerExample,
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: "Use the strip for direct access to agent, model and effort on a wide canvas. Spring motion signals an active turn. Choose an orbit for ongoing background work, or still for a quiet monitoring surface." } },
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
  render: (args: Props) => <main className="min-h-dvh bg-[var(--chat-panel)] px-4 pt-[18vh] text-[color:var(--chat-ink)]">
    <div className="mx-auto max-w-[760px]" data-draft-state={args.state} data-control-state={args.controlState}>{args.variant ? <DraftExample key={args.variant + args.state} variant={args.variant} state={args.state ?? "empty"} /> : <ComposerExample key={`${args.controlState}-${args.initialEffort}`} {...args} />}</div>
  </main>,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = await canvas.findByRole("textbox");
    await expect(field).toBeVisible();
    const body = within(canvasElement.ownerDocument.body);
    if (args.panel === "attach") await userEvent.click(canvas.getByRole("button", { name: "Add to chat" }));
    if (args.panel && ["settings", "older", "effort"].includes(args.panel)) {
      const grouped = canvas.queryByRole("button", { name: /^Agent OpenCode, model/ });
      if (grouped) await userEvent.click(grouped);
      if (args.panel === "settings" && !grouped) await userEvent.click(canvas.getByRole("button", { name: "Agent OpenCode" }));
      if (args.panel === "older") {
        await userEvent.click(body.getByRole("button", { name: /^Model GLM/ }));
        (await body.findByRole("menuitem", { name: "Older models" })).focus();
        await userEvent.keyboard("{ArrowRight}");
        await expect(await body.findByRole("menuitemradio", { name: /GPT-4.1 mini/ })).toBeVisible();
      }
      if (args.panel === "effort" && !grouped) await userEvent.click(canvas.getByRole("button", { name: /^Thinking / }));
    }
    if (args.variant && args.state === "empty") {
      const action = { chat: "Send message", command: "Run", reply: "Reply", post: "Post" }[args.variant];
      await expect(canvas.getByRole("button", { name: action })).toBeDisabled();
    }
  },
  argTypes: {
    state: { control: "select", options: draftStates },
    initialEffort: { control: "select", options: [0, 1, 2, 3, 4] },
    panel: { control: "select", options: ["closed", "attach", "settings", "older", "effort"] },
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
  parameters: { docs: { description: { story: "Choose grouped settings for a compact toolbar. The orbit identifies background work while the file ticket keeps the draft attachment within reach." } } },
} as const;
export const ResumedDarkDesktop: Story = { ...DarkDesktop, ...resumed };
export const ResumedLightDesktop: Story = { ...LightDesktop, ...resumed };
export const ResumedDarkPhone: Story = { ...DarkPhone, ...resumed };
export const ResumedLightPhone: Story = { ...LightPhone, ...resumed };

export const ChatDraft: Story = { args: { variant: "chat", state: "empty" } };

export const PostDraft: Story = { args: { variant: "post", state: "empty" } };

export const CommandDraft: Story = { args: { variant: "command", state: "empty" } };

export const ReplyDraft: Story = { args: { variant: "reply", state: "empty" } };

export const Settings: Story = { args: { controlState: "default", panel: "closed", initialEffort: 2, initialDraft: "Review the shoreline observations." } };

export const Terminal: Story = {
  render: () => <main className="min-h-dvh bg-[var(--chat-panel)] px-4 pt-[18vh]">
    <div className="mx-auto max-w-[760px]"><TerminalExample /></div>
  </main>,
};
