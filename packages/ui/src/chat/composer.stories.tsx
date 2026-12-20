import type { Meta, StoryObj } from "@storybook/react";
import { ComposerExample } from "./composer.example";

const meta = {
  title: "Chat/Composer",
  component: ComposerExample,
  parameters: {
    layout: "fullscreen",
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
export const Stacked: Story = { args: { layout: "stacked" } };
