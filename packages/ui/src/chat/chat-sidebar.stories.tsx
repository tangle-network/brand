import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { Calendar, Check, Folder, Layers, MessageCircle, Orbit, Pencil } from "lucide-react";
import { useState } from "react";
import { ChatAccountMenu } from "./chat-account-menu";
import { DropdownMenuItem } from "../primitives/dropdown-menu";
import { createThemeController } from "../primitives/theme-toggle";
import { ChatSidebar, type ChatSidebarEntry } from "./chat-sidebar";

type Fixture = {
  selectionTone?: "warm" | "neutral";
  statusStyle?: "spring" | "signal";
  initialCollapsed?: boolean;
  drawerOpen?: boolean;
  collection?: "standard" | "empty" | "overflow";
  accountOpen?: boolean;
  balance?: "positive" | "zero" | "omitted";
  rowState?: "rest" | "hover" | "focus" | "disclosure";
  focusTone?: "brand" | "warm";
  initialTheme?: "dark" | "light";
};
const themes = createThemeController();
function SidebarExample({ selectionTone = "warm", statusStyle = "spring", initialCollapsed = false,
  focusTone = "brand", accountOpen = false, rowState = "rest", drawerOpen = true, collection = "standard", balance = "positive", initialTheme = "dark" }: Fixture) {
  const [selected, select] = useState("Field observations");
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [phoneOpen, setPhoneOpen] = useState(drawerOpen);
  const [closed, setClosed] = useState<string[]>(rowState === "disclosure" ? ["Recents"] : []);
  const [theme, setTheme] = useState<"dark" | "light" | "system">(initialTheme);
  function section(label: string, rows: ChatSidebarEntry[], count = rows.length, action?: React.ReactNode) {
    return { id: label, label, rows: rows.map(row => ({ ...row, selectionTone,
      selected: selected === row.label, onClick: () => select(row.label) })),
      count, action, open: !closed.includes(label), onOpenChange: (open: boolean) =>
        setClosed(previous => open ? previous.filter(id => id !== label) : [...previous, label]) };
  }
  const recents: ChatSidebarEntry[] = [
    { id: "field", label: "Field observations", icon: <Folder/>,
      link: <a href="#field" onClick={() => select("Field observations")}/> },
    { id: "trail", parentId: "field", label: "Trail survey", icon: <Layers/>, status: { kind: "running" } },
    { id: "review", label: "Review samples", icon: <MessageCircle/>,
      style: rowState === "hover" ? { backgroundColor: "var(--chat-row-hover)" } : undefined, status: { kind: "reply" } },
    { id: "report", label: "Morning report", icon: <Calendar/>, status: { kind: "time", text: "9:00" } },
    { id: "archive", label: "Sort the archive", icon: <Folder/>, status: { kind: "progress", value: 50 } },
    { id: "plan", label: "Survey the eastern ridge after rainfall", icon: <Calendar/>, status: { kind: "scheduled", text: "Scheduled" } },
    { id: "log", label: "Station log", icon: <Check/>, status: { kind: "finished", text: "Finished" } },
    { id: "sync", label: "Sync readings", icon: <Orbit/>, status: { kind: "failed", text: "Failed" } },
  ];
  if (collection === "overflow") {
    for (let i = 0; i < 32; i++) recents.push({ id: String(i), label: `Station ${i + 1}`, status: { kind: "progress", value: i ? 100 : 0 } });
  }
  return <ChatSidebar label="Workspace sidebar" collapsed={collapsed} onCollapsedChange={setCollapsed}
    phoneOpen={phoneOpen} onPhoneOpenChange={setPhoneOpen} statusStyle={statusStyle} focusTone={focusTone}
    header={<span className="flex items-center gap-2 pl-3 font-semibold"><TangleKnot size={24} label=""/>Workspace</span>}
    sections={[
      section("Workspace", [{ id: "new", label: "New chat", icon: <Pencil/> },
        { id: "all", label: "All chats", icon: <Layers/>, link: <a href="#history" onClick={() => select("All chats")}/> }]),
      section("Recents", collection === "empty" ? [] : recents, collection === "empty" ? 0 : 1,
        <a className="px-2 text-sm text-[var(--chat-muted)]" href="#history" onClick={() => select("History")}>History</a>),
      section("Agents", ["Codex", "Claude Code"].map(name => ({ id: name, label: name, agent: name }))),
      section("Archive", [{ id: "export", label: "Export archive", icon: <Folder/>, disabled: true }]),
    ]}
    account={<ChatAccountMenu defaultOpen={accountOpen} name="Rowan Vale" initials="RV" plan="Pro plan"
      balance={balance === "omitted" ? undefined : { amount: balance === "zero" ? "$0" : "$41.20",
        detail: "left of $50", summary: balance === "zero" ? "$0 left" : "$41.20 left" }}
      appearance={{ value: theme, onChange: value => { setTheme(value); themes.applyTheme(value); } }}>
      <DropdownMenuItem asChild><a href="#settings" onClick={() => select("Settings")}>Settings</a></DropdownMenuItem>
    </ChatAccountMenu>}>
    <main id="history" className="m-2 flex min-h-[calc(100%-1rem)] flex-col rounded-2xl bg-[var(--chat-panel)] p-6 sm:p-10">
      <div className="m-auto w-full max-w-xl">
        <p className="mb-3 text-sm text-[var(--chat-muted)]">Field notebook / April survey</p>
        <h1 className="text-3xl font-semibold tracking-tight">{selected}</h1>
        <p className="mt-3 text-[var(--chat-secondary)]">Two stations need another visit before the habitat counts are final.</p>
        <div className="mt-6 divide-y divide-[var(--chat-chip)] rounded-xl border border-[var(--chat-chip)] px-4">
          {[["East ridge", "Verify count"], ["Marsh trail", "Awaiting sample"], ["Pine hollow", "Reviewed"]].map(([name, state]) =>
            <div className="flex justify-between gap-3 py-3" key={name}><span>{name}</span><small className="text-[var(--chat-muted)]">{state}</small></div>)}
        </div>
      </div>
      <textarea aria-label="Draft note" placeholder="Add a field note…" className="mx-auto mt-8 w-full max-w-xl resize-none rounded-xl bg-[var(--chat-chip)] p-4" />
    </main>
  </ChatSidebar>;
}

const meta = {
  title: "Chat/Sidebar",
  component: SidebarExample,
  args: { selectionTone: "warm", statusStyle: "spring", initialCollapsed: false, rowState: "rest", focusTone: "brand", drawerOpen: true, accountOpen: false, collection: "standard", balance: "positive" },
  render: (args, context) => <SidebarExample key={JSON.stringify(args)} {...args} initialTheme={context.globals.theme === "light" ? "light" : "dark"}/>,
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: "Warm selection helps the current destination stand out in a busy sidebar. Choose neutral selection when another status already carries the accent." } },
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
} satisfies Meta<typeof SidebarExample>;
export default meta;
type Story = StoryObj<typeof meta>;

export const DarkDesktop: Story = { globals: { theme: "dark", viewport: { value: "desktop" } } };
export const LightDesktop: Story = { globals: { theme: "light", viewport: { value: "desktop" } } };
export const DarkPhone: Story = { globals: { theme: "dark", viewport: { value: "phone" } } };
export const LightPhone: Story = { globals: { theme: "light", viewport: { value: "phone" } } };

export const NeutralDarkDesktop: Story = { ...DarkDesktop, args: { selectionTone: "neutral" } };
export const NeutralLightDesktop: Story = { ...LightDesktop, args: { selectionTone: "neutral" } };
export const NeutralDarkPhone: Story = { ...DarkPhone, args: { selectionTone: "neutral" } };
export const NeutralLightPhone: Story = { ...LightPhone, args: { selectionTone: "neutral" } };

export const Signal: Story = { args: { statusStyle: "signal" } };
export const Compact: Story = { args: { initialCollapsed: true } };
export const ClosedDrawer: Story = { args: { drawerOpen: false } };
export const Empty: Story = { args: { collection: "empty" } };
export const Overflow: Story = { args: { collection: "overflow" } };
export const WithoutBalance: Story = { args: { accountOpen: true, balance: "omitted" } };
export const ZeroBalance: Story = { args: { accountOpen: true, balance: "zero" } };
export const Account: Story = { args: { accountOpen: true } };
export const CompactAccount: Story = { args: { accountOpen: true, initialCollapsed: true, drawerOpen: false } };

export const HoveredRow: Story = { args: { rowState: "hover" } };
export const FocusedRow: Story = {
  args: { rowState: "focus" },
  play: async ({ canvasElement }) => {
    const row = Array.from(canvasElement.ownerDocument.querySelectorAll<HTMLButtonElement>(".tangle-chat-row"))
      .find(button => button.textContent?.includes("Review samples"));
    if (!row) throw new Error("Missing review destination");
    row.focus();
    if (canvasElement.ownerDocument.activeElement !== row) throw new Error("Review destination did not receive focus");
  },
};
export const WarmFocus: Story = { ...FocusedRow, args: { rowState: "focus", focusTone: "warm" } };
export const ClosedSection: Story = { args: { rowState: "disclosure" } };
