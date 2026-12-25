import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";
import { IntegrationMark } from "./integration-mark";
import { NeedsYou } from "./needs-you";

const meta = {
  title: "Primitives/NeedsYou",
  component: NeedsYou,
  parameters: { layout: "padded" },
} satisfies Meta<typeof NeedsYou>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Mark: Story = {};

const waiting = [
  ["google-sheets", "Weekly river levels summary", "“Level (m)” became “River level” in the sheet.", "Use it"],
  ["gmail", "Send this reply?", "To a landowner at Weir Farm. Nothing is sent without your answer.", "Read it"],
  ["github", "GitHub won't let Tangle write", "3 workflows stopped at their last step.", "Reconnect"],
] as const;

/** Once beside the heading and once on each row. The words say what is wanted. */
export const BesideWork: Story = {
  render: () => (
    <section className="max-w-2xl text-foreground">
      <h2 className="flex items-center gap-2.5 text-xl font-semibold"><NeedsYou size={26} />3 need you</h2>
      <ul className="mt-3 divide-y divide-border">
        {waiting.map(([app, title, detail, action], index) => (
          <li key={app} className="flex items-center gap-4 py-3">
            <span className="relative">
              <IntegrationMark id={app} className="size-9" fallback={null} />
              <NeedsYou className="absolute -right-2 -bottom-2 ring-2 ring-background" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-base font-semibold">{title}</b>
              <span className="text-[length:var(--type-secondary)] text-muted-foreground">{detail}</span>
            </span>
            <Button variant={index === 0 ? "default" : "outline"}>{action}</Button>
          </li>
        ))}
      </ul>
    </section>
  ),
};
