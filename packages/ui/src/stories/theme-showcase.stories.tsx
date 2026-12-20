import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { Pin } from "lucide-react";
import { useMemo, useState } from "react";
import painting from "../../fixtures/story/money/paintings/company-switchyard.webp";
import { ChatAccountMenu, type ChatSidebarLook } from "../chat/chat-account-menu";
import { ChatSidebar } from "../chat/chat-sidebar";
import { ComposerExample } from "../chat/composer.example";
import { WorkHandoff } from "../chat/work-handoff";
import { FileArtifactPane } from "../files/file-artifact-pane";
import { InlineThinkingItem } from "../run/inline-thinking-item";
import { InlineToolItem } from "../run/inline-tool-item";

import { CodeBlock } from "../markdown/code-block";
import { createAccountAppearance, type AccountAppearance } from "../primitives/theme-toggle";

function Workspace({ look: preset, mode = "system" }: { look: ChatSidebarLook; mode?: "light" | "dark" | "system" }) {
  const controller = useMemo(() => createAccountAppearance("rowan-vale", mode, preset), [mode, preset]);
  const appearance = controller.useAppearance();
  return <WorkspaceView look={appearance.look} appearance={appearance}/>;
}

export function WorkspaceView({ look, appearance, bench = false }: { look: ChatSidebarLook; appearance?: AccountAppearance; bench?: boolean }) {
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [file, setFile] = useState(() => window.innerWidth >= 1024);
  const filename = "cover-notes.md";
  const notes = `# Switchyard cover

![Purple cables leading into the lit switchyard](${painting})

The cable and its destination should both stay visible in the cover crop.

## Crop notes

- **Wide cover** — Keep the full sweep of cable across the foreground.
- **Phone cover** — Centre the lit doorway where the cables enter the hall.
`;
  return <ChatSidebar look={look} collapsed={collapsed} onCollapsedChange={setCollapsed}
    phoneOpen={drawer} onPhoneOpenChange={setDrawer} label="Workspace sidebar"
    header={<span className="flex items-center gap-2 pl-3 text-lg font-semibold"><TangleKnot size={24} label=""/>Studio</span>}
    account={<ChatAccountMenu name="Rowan Vale" initials="RV" plan="Studio" appearance={appearance}/>}
    sections={[{ id: "pinned", label: "Pinned", count: 1, open: expanded, onOpenChange: setExpanded,
      rows: [{ id: "art", label: "Switchyard cover", icon: <Pin/>, selected: true, onClick: () => setDrawer(false),
        status: { kind: "running" } }] }]}>
    <div className="flex min-h-full gap-2 bg-background p-2 text-foreground">
      <main className="flex min-w-0 flex-1 flex-col rounded-2xl bg-card px-4 py-5 shadow-[var(--shadow-card)] md:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-[760px] flex-1 flex-col">
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Switchyard cover</h1>
          <div className="mt-8 space-y-5 md:mt-12">
            <p className="ml-auto w-fit max-w-[90%] rounded-2xl bg-secondary px-4 py-3">Save crop notes for the switchyard cover.</p>
            <InlineThinkingItem part={{ type: "reasoning", text: "Check the wide crop and keep the cable in view.", time: { start: 0, end: 2000 } }}/>
            <InlineToolItem title="Checking the cover crop" description={filename} part={{ type: "tool", id: "cover", tool: "read",
              state: { status: "running", input: { file_path: filename } } }}/>
            <p>I saved the crop notes with the painting. Keep the cable entrance and the lit doorway together in the phone crop.</p>
            {bench && <CodeBlock filename="cover.css" language="css" code={".phone-cover {\n  object-position: 64% 40%;\n}"} showCopy={false}/>}
            <WorkHandoff title={filename} description="Cover artwork and crop notes" icon={<img src={painting} alt="" className="size-9 rounded-lg object-cover"/>}
              onOpen={() => setFile(true)}/>
          </div>
          <div className="mt-auto pt-8"><ComposerExample openingWork={false} initialDraft="Keep the cable in the crop." initiallyWorking motion={look === "ink" ? "orbit" : look}/></div>
        </div>
      </main>
      {file && <aside aria-label="Cover artwork" className="fixed inset-2 z-10 overflow-hidden rounded-2xl bg-card shadow-[var(--shadow-overlay)] lg:static lg:z-auto lg:w-[32%]">
        <FileArtifactPane filename={filename} content={notes} eyebrow={null} onClose={() => setFile(false)} className="h-full"/>
      </aside>}
    </div>
  </ChatSidebar>;
}

const meta = {
  title: "Foundations/Theme Showcase",
  component: Workspace,
  excludeStories: ["WorkspaceView"],
  parameters: { layout: "fullscreen" },
  args: { look: "spring" },
  render: (args, context) => <Workspace {...args} mode={context.globals.theme === "light" ? "light" : "dark"}/>,
} satisfies Meta<typeof Workspace>;
export default meta;
type Story = StoryObj<typeof meta>;
export const AllThemes: Story = { name: "Spring" };
export const Ink: Story = { args: { look: "ink" } };
export const Desk: Story = { args: { look: "desk" } };
export const Lamp: Story = { args: { look: "lamp" } };
