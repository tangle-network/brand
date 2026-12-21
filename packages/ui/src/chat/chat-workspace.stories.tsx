import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { BookOpen, Calendar, Layers, Menu, Pencil, Pin } from "lucide-react";
import { useEffect, useState } from "react";
import { DropdownMenuItem } from "../primitives/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { ChatAccountMenu } from "./chat-account-menu";
import { ChatSidebarRow, ChatSidebarSection } from "./chat-sidebar";
import { ChatContainer } from "./chat-container";
import { dashboard, research } from "../openui/artifact-fixtures";
import { ComposerExample } from "./composer.example";

function PressLog({ live }: { live: boolean }) {
  const [count, setCount] = useState(1);
  useEffect(() => {
    if (!live || count === 3) return;
    const timer = window.setTimeout(() => setCount(value => value + 1), 2400);
    return () => clearTimeout(timer);
  }, [live, count]);
  const running = live && count < 3;
  return <ChatContainer presentation="runs" className="min-h-0 flex-1" isStreaming={running}
    messages={[{ id: "request", role: "user" }, { id: "reading", role: "assistant" }]}
    partMap={{
      request: [{ type: "text", text: "Check the roller temperature on Press 04." }],
      reading: [{ type: "tool", id: "press-log", tool: "render_ui", state: {
        status: running ? "running" : "completed", output: { schema: live ? dashboard(count) : research },
      } }],
    }} />;
}

function WorkspaceExample({ saved = false, failFirstUpload = false, log }: { log?: "saved" | "live"; saved?: boolean; failFirstUpload?: boolean }) {
  const [selection, setSelection] = useState(log ? "Press 04" : "New chat");
  const [visited, setVisited] = useState([selection]);
  const [drawer, setDrawer] = useState(false);
  const select = (name: string) => {
    setVisited(chats => chats.includes(name) ? chats : [...chats, name]);
    setSelection(name);
    setDrawer(false);
  };
  const row = (label: string) => ({ label, selected: selection === label, onClick: () => select(label) });
  const sidebar = (
    <div className="flex h-full flex-col bg-[var(--chat-rail)] px-2 pb-2">
      <header className="flex h-14 shrink-0 items-center gap-2 pl-3 text-lg font-semibold"><TangleKnot size={24} label="" />Disco</header>
      <nav className="flex min-h-0 grow flex-col gap-0.5 overflow-y-auto" aria-label="Chats and plays">
        <ChatSidebarRow {...row("New chat")} primary icon={<Pencil />} />
        <ChatSidebarRow {...row("Plays")} icon={<Layers />} />
        <ChatSidebarSection presentation="group" label="Agents" count={2}>
          <ChatSidebarRow {...row("OpenCode")} agent="opencode" />
          <ChatSidebarRow {...row("Claude Code")} agent="claude-code" />
        </ChatSidebarSection>
        <div className="mt-[18px]">
          <ChatSidebarSection presentation="group" label="Pinned" count={2}>
            <ChatSidebarRow {...row("Field report")} icon={<Pin />} />
            <ChatSidebarRow {...row("Weekly reading")} />
          </ChatSidebarSection>
        </div>
        <div className="mt-[18px]">
          <ChatSidebarSection presentation="group" label="Recents" count={log ? 5 : 4}>
            {log && <ChatSidebarRow {...row("Press 04")} />}
            <ChatSidebarRow {...row("Field sample comparison")} status={{ kind: "running" }} />
            <ChatSidebarRow {...row("Habitat survey")} status={{ kind: "progress", value: 65 }} />
            <ChatSidebarRow {...row("Review findings")} status={{ kind: "reply" }} />
            <ChatSidebarRow {...row("Morning report")} icon={<Calendar />} status={{ kind: "time", text: "9:00" }} />
          </ChatSidebarSection>
        </div>
      </nav>
      <ChatAccountMenu name="Rowan Vale" initials="RV" plan="Pro plan"
        balance={{ amount: "$41.20", detail: "left of $50", summary: "$41.20 left", percent: 82.4 }}>
        <DropdownMenuItem onSelect={() => select("Account profile")}><BookOpen />Profile</DropdownMenuItem>
      </ChatAccountMenu>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-[var(--chat-page)] text-[color:var(--chat-ink)]">
      <aside aria-label="Sidebar" className="sticky top-0 hidden h-dvh w-72 shrink-0 md:block">{sidebar}</aside>
      <main className="flex min-h-dvh min-w-0 flex-1 flex-col bg-[var(--chat-panel)] md:m-2 md:ml-0 md:min-h-[calc(100dvh-16px)] md:justify-center md:rounded-2xl">
        <header className="grid h-14 shrink-0 grid-cols-[48px_1fr_48px] items-center px-2 md:hidden">
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetTrigger asChild><button type="button" className="grid size-11 place-items-center" aria-label="Open sidebar"><Menu size={20} /></button></SheetTrigger>
            <SheetContent side="left" className="w-[min(320px,90vw)] border-0 bg-[var(--chat-rail)] p-0">
              <SheetTitle className="sr-only">Workspace sidebar</SheetTitle>{sidebar}
            </SheetContent>
          </Sheet>
          <span className="flex items-center justify-center gap-2 font-semibold"><TangleKnot size={22} label="" />Disco</span>
          <button type="button" className="grid size-11 place-items-center" aria-label="New chat" onClick={() => select("New chat")}><Pencil size={20} /></button>
        </header>
        {log && selection === "Press 04" ? <div className="mx-auto flex h-[calc(100dvh-56px)] w-full max-w-[824px] flex-col gap-3 px-4 py-4 md:h-[calc(100dvh-16px)] md:px-8">
          <h1 className="text-xl font-semibold">Press 04</h1>
          <PressLog live={log === "live"} />
          <ComposerExample showcase />
        </div> : <div className="mx-auto flex w-full max-w-[824px] grow flex-col px-4 pt-12 pb-[max(16px,env(safe-area-inset-bottom))] md:block md:grow-0 md:px-8 md:py-8">
          <h1 className="mb-7 text-balance text-[length:calc(32px*var(--sheet-type,1))] leading-tight font-semibold tracking-tight md:text-center md:text-[length:calc(38px*var(--sheet-type,1))]">
            {selection === "New chat" ? "What should we figure out today?" : selection}
          </h1>
          <div className="flex flex-1 flex-col max-md:[&_.tc-example]:flex max-md:[&_.tc-example]:grow max-md:[&_.tc-example]:flex-col max-md:[&_.tc-composer]:order-last max-md:[&_.tc-composer]:mt-auto">
            {visited.map(chat => <div key={chat} hidden={chat !== selection} className={chat === selection ? "contents" : undefined}>
              <ComposerExample failFirstUpload={failFirstUpload} initialDraft={saved && chat === "New chat" ? "Resume the habitat survey." : ""}
                initialFile={saved && chat === "New chat" ? "survey.csv" : ""} />
            </div>)}
          </div>
        </div>}
      </main>
    </div>
  );
}

const meta = {
  title: "Chat/Workspace",
  component: WorkspaceExample,
  parameters: {
    layout: "fullscreen",
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
} satisfies Meta<typeof WorkspaceExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const DarkDesktop: Story = { globals: { theme: "dark", viewport: { value: "desktop" } } };
export const LightDesktop: Story = { globals: { theme: "light", viewport: { value: "desktop" } } };
export const DarkPhone: Story = { globals: { theme: "dark", viewport: { value: "phone" } } };
export const LightPhone: Story = { globals: { theme: "light", viewport: { value: "phone" } } };

export const SavedDraft: Story = { args: { saved: true, failFirstUpload: false } };

export const PressLogSaved: Story = { args: { log: "saved" } };
export const PressLogArriving: Story = { args: { log: "live" } };
