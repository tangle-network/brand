import type { Meta, StoryObj } from "@storybook/react";
import { Plug } from "lucide-react";
import { IntegrationMark } from "./integration-mark";

const ids = ["slack", "discord", "reddit", "shopify", "pagerduty", "imessage", "email", "google-ads", "microsoft-teams",
  "kafka", "tiktok-ads", "attio", "plaid"];

const meta = {
  title: "Primitives/IntegrationMark",
  component: IntegrationMark,
  args: { id: "slack", className: "size-6", fallback: <Plug className="size-6" /> },
  parameters: { layout: "padded" },
} satisfies Meta<typeof IntegrationMark>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lookup: Story = {};

export const Connectors: Story = {
  render: (args) => <ul className="grid list-none grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-3 p-0">
    {ids.map((id) => <li key={id} className="flex items-center gap-2">
      <IntegrationMark {...args} id={id} imageClassName="size-6 rounded bg-white object-contain p-px" />{id}
    </li>)}
  </ul>,
};
