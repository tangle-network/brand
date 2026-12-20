import type { Meta, StoryObj } from "@storybook/react";
import { ComposerExample } from "./composer.example";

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
  render: args => <main className="min-h-dvh bg-[var(--chat-panel)] px-3 pt-[18vh] text-[color:var(--chat-ink)]">
    <div className="mx-auto max-w-[760px]"><ComposerExample {...args} /></div>
  </main>,
} satisfies Meta<typeof ComposerExample>;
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
