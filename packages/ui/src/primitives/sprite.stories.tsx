import type { Meta, StoryObj } from "@storybook/react";
import { Sprite, type SpriteName, type SpriteProps } from "./sprite";

export default { title: "Primitives/Sprite", component: Sprite, parameters: { layout: "fullscreen" } } satisfies Meta<typeof Sprite>;

const names = {
  printer: "Printer", keyboard: "Adding machine", terminal: "Terminal", patchbay: "Patch panel",
  lamp: "Desk lamp", clock: "Clock", portal: "Paper plane", cabin: "Workroom", cabinet: "Cabinet",
  stack: "Server stack", toast: "Toaster", tv: "Oven",
} satisfies Record<SpriteName, string>;

export const Workbench: StoryObj<typeof Sprite> = {
  args: { size: 96, idle: false, plate: false },
  argTypes: {
    size: { control: "inline-radio", options: [24, 40, 64, 96] },
    name: { table: { disable: true } }, label: { table: { disable: true } },
  },
  render: ({ size, idle, plate }: SpriteProps) => (
    <ul data-gallery className="mx-auto grid max-w-3xl grid-cols-3 gap-x-2 gap-y-7 p-4 text-foreground sm:grid-cols-6 sm:gap-y-10 sm:p-8">
      {Object.entries(names).map(([name, label]) => <li key={name} className="grid justify-items-center gap-2 text-center">
        <Sprite name={name as SpriteName} size={size} idle={idle} plate={plate} />
        <span className="text-sm">{label}</span>
      </li>)}
    </ul>
  ),
};

export const IdleLight: StoryObj<typeof Sprite> = {
  args: { name: "clock", size: 96, idle: true, label: "Clock" },
  parameters: { layout: "centered" },
};

const examples = {
  file: "files-filelist--card", artifact: "chat-agenttimeline--with-artifact",
  empty: "primitives-emptystate--no-sessions", work: "chat-opening-work--conversation-and-artifact",
} as const;

export const BeforeAndAfter: StoryObj<{ piece: keyof typeof examples; version: "Before" | "After" }> = {
  args: { piece: "work", version: "After" },
  argTypes: {
    piece: { control: "select", options: Object.keys(examples) },
    version: { control: "inline-radio", options: ["Before", "After"] },
  },
  render: ({ piece, version }, { globals }) => {
    const theme = globals.theme ?? "dark";
    if (version === "After") return <iframe title="Work example" className="block h-dvh w-full border-0"
      src={`./iframe.html?id=${examples[piece]}&viewMode=story&globals=theme:${encodeURIComponent(theme)}`} />;
    const mode = theme.includes("light") ? "light" : "dark";
    return <picture>
      <source media="(max-width: 600px)" srcSet={`./fixtures/work-before/${mode}-390-${piece}.webp`} />
      <img className="block h-auto w-full" src={`./fixtures/work-before/${mode}-1440-${piece}.webp`}
        alt={`Previous ${piece} example in ${mode} mode`} />
    </picture>;
  },
};
