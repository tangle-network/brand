import { FileFrame, FileLoading } from "./file-card";
import { useState } from "react";
import { Button } from "../primitives/button";
import type { Meta, StoryObj } from "@storybook/react";
import { FileArtifactPane, type FileArtifactPaneProps } from "./file-artifact-pane";

const TS_SOURCE = `interface SandboxConfig {
  model: string
  timeout: number
  env: Record<string, string>
}

// Create a new sandbox and stream its output.
export async function run(config: SandboxConfig) {
  const sandbox = await Sandbox.create(config)
  for await (const chunk of sandbox.stream()) {
    process.stdout.write(chunk)
  }
}`;

const MARKDOWN_SOURCE = `# Run report

The agent finished **3 of 3** tasks.

| Task | Result |
| --- | --- |
| Build | pass |
| Test | 315 / 315 |
| Deploy | staging |

\`\`\`ts
export const ready = true
\`\`\`
`;

// A transparent SVG, larger than the pane, so the checker ground shows through
// and the fit-to-pane / natural-size toggle has a visible effect.
const IMAGE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 640 360">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#8263FF"/>
      <stop offset="1" stop-color="#10b981"/>
    </linearGradient>
  </defs>
  <circle cx="220" cy="180" r="120" fill="url(#g)"/>
  <rect x="360" y="80" width="200" height="200" rx="28" fill="#FFB347" opacity="0.9"/>
  <text x="320" y="330" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#E8E6F6">chart.svg · 1600 × 900</text>
</svg>`;
const IMAGE_URL = `data:image/svg+xml;utf8,${encodeURIComponent(IMAGE_SVG)}`;

const PDF_URL = "/fixtures/interview-notes.pdf";

const CSV_SOURCE = [
  "id,name,role,note,active",
  ...Array.from({ length: 520 }, (_, i) =>
    [
      i + 1,
      `"Lovelace, Ada ${i + 1}"`,
      ["engineer", "maintainer", "architect"][i % 3],
      `"Handles ""quoted"" values, and commas"`,
      i % 4 === 0 ? "false" : "true",
    ].join(","),
  ),
].join("\n");

// Local recordings keep the native-player stories usable offline.
const VIDEO_URL = new URL("../../../../docs/design-examples/design-motion-study.webm", import.meta.url).href;
const AUDIO_URL = "/fixtures/delivery-bell.wav";

function FileExample(props: FileArtifactPaneProps) {
  const [closed, close] = useState(false);
  if (closed) return <Button onClick={() => close(false)}>Open {props.filename}</Button>;
  const canDownload = props.content !== undefined || Boolean(props.blobUrl);
  const download = () => {
    const url = props.blobUrl ?? URL.createObjectURL(new Blob([props.content ?? ""], { type: props.mimeType ?? "text/plain" }));
    const anchor = document.createElement("a");
    anchor.download = props.filename;
    anchor.href = url;
    anchor.click();
    if (!props.blobUrl) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <FileArtifactPane {...props} onDownload={canDownload ? download : undefined} onClose={() => close(true)} />;
}

const meta: Meta<typeof FileArtifactPane> = {
  title: "Files/FileArtifactPane",
  component: FileArtifactPane,
  parameters: { layout: "fullscreen" },
  render: args => <FileExample {...args} />,
  argTypes: {
    onDownload: { action: "download" },
    onClose: { action: "close" },
  },
  decorators: [
    (Story) => (
      <div className="h-[min(35rem,100dvh)] w-full max-w-[47.5rem] overflow-hidden rounded-2xl shadow-[var(--chat-shadow)]">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof FileArtifactPane>;

export const Code: Story = {
  args: { filename: "run.ts", path: "src/run.ts", content: TS_SOURCE },
};

export const Image: Story = {
  args: {
    filename: "chart.svg",
    path: "out/chart.svg",
    blobUrl: IMAGE_URL,
    mimeType: "image/svg+xml",
    size: 1_204,
  },
};

export const Pdf: Story = {
  name: "PDF",
  args: {
    filename: "report.pdf",
    path: "out/report.pdf",
    blobUrl: PDF_URL,
    mimeType: "application/pdf",
    size: 20_649,
  },
};

/** Resize the inspector while keeping a desktop viewport. */
export const FieldList: Story = {
  name: "Delivery list",
  args: {
    filename: "Schedule.csv", path: "site/Schedule.csv",
    content: [
      "Opening,Description,Quantity,Delivery",
      'E-02,"East entrance, upper landing",0,"Hold for stair measurement"',
      "N-16,Bronze handle,4,Awaiting-confirmation-from-the-original-supplier",
      'W-01,Lock set,2,"Keep keys together\nDeliver to site office"',
    ].join("\n"),
  },
};

export const Csv: Story = {
  name: "CSV (520 rows, capped at 500)",
  args: { filename: "people.csv", path: "data/people.csv", content: CSV_SOURCE },
};

export const Video: Story = {
  args: {
    filename: "review.webm",
    path: "media/review.webm",
    blobUrl: VIDEO_URL,
    mimeType: "video/webm",
  },
};

export const Audio: Story = {
  args: {
    filename: "delivery-bell.wav",
    path: "media/delivery-bell.wav",
    blobUrl: AUDIO_URL,
    mimeType: "audio/wav",
  },
};

export const SavedWorksheets: Story = {
  args: {
    filename: "Inventory.xlsx", path: "stock/Inventory.xlsx", blobUrl: "/fixtures/ledger.xlsx",
    worksheets: [
      {
        name: "Available stock",
        columns: ["Part", "Name", "Quantity", "Location"],
        rows: [
          { number: 2, cells: ["018", "Satin brass handle", "6", "Shelf 2B"] },
          { number: 5, cells: ["040", "Steel latch", "0", "Shelf 3A"] },
          { number: 6, cells: ["052", "Shelf support", "18", "Shelf 3C"] },
        ],
      },
      {
        name: "Scheduled deliveries",
        columns: ["Part", "Arrival", "Quantity"],
        rows: [{ number: 9, cells: ["040", "Friday morning", "12"] }],
        clipped: true,
      },
    ],
  },
};

export const Spreadsheet: Story = {
  args: { filename: "ledger.xlsx", path: "finance/ledger.xlsx", blobUrl: "/fixtures/ledger.xlsx" },
};

export const MarkdownProse: Story = {
  name: "Markdown",
  args: { filename: "REPORT.md", path: "out/REPORT.md", content: MARKDOWN_SOURCE },
};

export const BinaryWithoutLink: Story = {
  name: "Binary without a download link",
  args: { filename: "weights.bin", path: "model/weights.bin", size: 402_653_184 },
};

export const EmptyTable: Story = {
  args: { filename: "Orders.csv", path: "data/Orders.csv", content: "" },
};

export const UnreadableImage: Story = {
  args: { filename: "Scan.png", path: "inbox/Scan.png", blobUrl: "data:image/png;base64,AA==" },
};

export const PlainText: Story = {
  args: { filename: "Notes.txt", path: "launch/Notes.txt", content: "Check the interview passage before approving the brief." },
};

export const LoadingImage: Story = {
  // The pending frame shared by the media and PDF viewers.
  render: () => <FileFrame filename="Scan.png" subtitle="inbox/Scan.png">
    <FileLoading filename="Scan.png" />
  </FileFrame>,
};
