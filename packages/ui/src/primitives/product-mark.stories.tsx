import type { Meta, StoryObj } from "@storybook/react";
import { ProductMark } from "./product-mark";
import { productArtwork } from "../product-marks/registry";

const meta = {
  title: "Primitives/ProductMark",
  component: ProductMark,
  args: { name: "Claude Code", size: 24 },
  parameters: { layout: "padded" },
} satisfies Meta<typeof ProductMark>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Lookup: Story = {};

export const Catalog: Story = {
  render: () => <div style={{ display: "grid", gap: 24 }}>
    {(["agent", "maker", "app"] as const).map(category => <section key={category}>
      <h2>{{ agent: "Coding agents", maker: "Model makers and providers", app: "Connected apps" }[category]}</h2>
      <ul style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(9rem, 1fr))", gap: 12, padding: 0 }}>
        {productArtwork.filter(art => art.category === category).map(art =>
          <li key={art.id} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ProductMark name={art.id} size={24} decorative />{art.label}
          </li>)}
      </ul>
    </section>)}
  </div>,
};
