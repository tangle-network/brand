import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { Compass, Ellipsis, FlaskConical, Folder, Hash, History, Inbox, Layers, Pencil, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { accountActions } from "./chat-account-menu.stories";
import { ChatAccountMenu } from "./chat-account-menu";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../primitives/dropdown-menu";
import { createThemeController } from "../primitives/theme-toggle";
import { ChatSidebar, type ChatSidebarEntry } from "./chat-sidebar";

type Fixture = {
  selectionTone?: "warm" | "neutral";
  look?: "spring" | "ink" | "desk" | "lamp";
  statusStyle?: "spring" | "signal";
  framed?: boolean;
  initialCollapsed?: boolean;
  drawerOpen?: boolean;
  collection?: "standard" | "empty" | "overflow" | "loading" | "error";
  accountOpen?: boolean;
  moreOpen?: boolean;
  balance?: "positive" | "zero" | "omitted";
  disclosure?: boolean;
  singleLine?: boolean;
  /** Each chat gets an actions button and the chat group a link, as products add them. */
  rowActions?: boolean;
  /** How many things wait in the closed drawer. */
  waiting?: number;
  rowState?: "rest" | "hover" | "focus" | "disclosure";
  focusTone?: "brand" | "warm";
  initialTheme?: "dark" | "light";
};
const themes = createThemeController();
function SidebarExample({ selectionTone = "warm", look = "spring", statusStyle = "spring", framed = false, initialCollapsed = false, singleLine = false,
  focusTone = "brand", disclosure = false, rowActions = false, accountOpen = false, moreOpen = false, rowState = "rest", waiting, drawerOpen = true, collection = "standard", balance = "positive", initialTheme = "dark" }: Fixture) {
  const [selected, select] = useState("Field observations");
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [phoneOpen, setPhoneOpen] = useState(drawerOpen);
  const [closed, setClosed] = useState<string[]>(rowState === "disclosure" ? ["Recents"] : []);
  const [theme, setTheme] = useState<"dark" | "light" | "system">(initialTheme);
  function section(label: string, rows: ChatSidebarEntry[], count = rows.length, action?: React.ReactNode) {
    return { id: label, label, presentation: disclosure ? "disclosure" as const : "group" as const, rows: rows.map(row => ({ ...row, selectionTone,
      singleLine: singleLine && recents.includes(row),
      selected: selected === (row.label || "Untitled chat"), onClick: row.menu ? undefined : () => select(row.label || "Untitled chat"),
      action: rowActions && recents.includes(row) ? <DropdownMenu><DropdownMenuTrigger asChild>
        <button type="button" className="tangle-rail-button" aria-label={`Actions for ${row.label || "Untitled chat"}`}><Ellipsis size={16}/></button>
      </DropdownMenuTrigger><DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => select(row.label || "Untitled chat")}><Pencil size={16}/>Rename</DropdownMenuItem>
      </DropdownMenuContent></DropdownMenu> : undefined })),
      count, action, open: !closed.includes(label), onOpenChange: (open: boolean) =>
        setClosed(previous => open ? previous.filter(id => id !== label) : [...previous, label]) };
  }
  const [recovered, recover] = useState(false);
  const recents: ChatSidebarEntry[] = [
    { id: "field", label: "Field observations", detail: "Two stations need another visit", time: "2h", unread: true,
      link: <a href="#field" onClick={() => select("Field observations")}/> },
    { id: "trail", parentId: "field", label: "Trail survey", time: "Now", status: { kind: "running", elapsed: "4 min" } },
    { id: "review", label: "Review samples", time: "1h",
      style: rowState === "hover" ? { backgroundColor: "var(--chat-row-hover)" } : undefined, status: { kind: "reply" } },
    { id: "report", label: "Morning report", status: { kind: "scheduled", text: "9:00" } },
    { id: "archive", label: "Sort the archive", status: { kind: "progress", value: 50 } },
    { id: "plan", label: "Survey the eastern ridge after rainfall and compare all eleven stations", status: { kind: "time", text: "Fri" } },
    { id: "log", label: "Station log", status: { kind: "finished", text: "Finished" } },
    { id: "untitled", label: "", time: "Tue" },
    { id: "flood", label: "Floodplain readings", time: "Mon", detail: "Water levels are falling." },
    { id: "map", label: "Map corrections", pinned: true, time: "Mon" },
    { id: "sync", label: "Sync readings", status: { kind: "failed", text: "Failed" } },
  ];
  if (singleLine) recents.splice(3, 0,
    { id: "east", label: "Review eastern ridge counts after the storm", time: "1m" },
    { id: "west", label: "Review western ridge counts after the storm", time: "28 Sept" });
  if (collection === "overflow") {
    for (let i = 0; i < 189; i++) recents.push({ id: String(i), label: `Station ${i + 1}`, status: { kind: "progress", value: i ? 100 : 0 } });
  }
  return <ChatSidebar look={look} label="Workspace sidebar" collapsed={collapsed} onCollapsedChange={setCollapsed}
    phoneOpen={phoneOpen} onPhoneOpenChange={setPhoneOpen} statusStyle={statusStyle} focusTone={focusTone}
    phoneWaiting={waiting === undefined ? undefined : { count: waiting, words: `Inbox: ${waiting} new` }}
    framed={framed} mark={<TangleKnot size={28} label=""/>}
    header={<span className="flex items-center gap-2 pl-3 text-[length:var(--font-size-lg,18px)] font-[650] tracking-[-.01em]"><TangleKnot size={24} label=""/>Workspace</span>}
    sections={[
      { ...section("Workspace", [{ id: "new", label: "New chat", primary: true, icon: <Pencil/> },
        { id: "fieldbook", label: "Field notebook", icon: <Layers/> },
        { id: "inbox", label: "Inbox", icon: <Inbox/> },
        { id: "explore", label: "Explore", icon: <Compass/> },
        { id: "more", label: "More", icon: <Ellipsis/>, menuDefaultOpen: moreOpen, menu: <>
          {([[History, "Replays"], [Compass, "Explore"], [Inbox, "Inbox"], [Hash, "Topics"], [FlaskConical, "Lab records"], [SlidersHorizontal, "Customize sidebar"]] as const).map(([Icon, name]) =>
            <DropdownMenuItem key={name} className={name === "Customize sidebar" ? "mt-2" : undefined} onSelect={() => select(name)}><Icon size={18}/>{name}</DropdownMenuItem>)}
        </> }]), standalone: true },
      { ...section(disclosure || rowState === "disclosure" ? "Recents" : "Today", collection === "standard" || recovered ? recents.slice(0, 3) : collection === "overflow" ? recents : [],
          undefined, rowActions && <a href="#history" aria-label="All chats"><History size={16}/></a>),
        presentation: disclosure || rowState === "disclosure" ? "disclosure" : "group",
        empty: <div className="px-[15px] py-2 text-sm text-[var(--chat-muted)]">
          {collection === "error" ? <><p>Chats couldn’t load.</p><button className="underline" onClick={() => recover(true)}>Try again</button></>
            : <span role="status">{collection === "loading" ? "Loading chats…" : "No chats yet"}</span>}
        </div> },
      ...(collection === "standard" || recovered ? [{ ...section("Earlier", recents.slice(3)), presentation: "group" as const }] : []),
      { ...section("History", [{ id: "all", kind: "chat", label: "All chats", icon: undefined,
        link: <a href="#history" onClick={() => select("All chats")}/> }]), standalone: true },
      { ...section("Agents", ["Codex", "Claude Code"].map(name => ({ id: name, label: name, agent: name }))), icon: <Layers/> },
      section("Archive", [{ id: "export", label: "Export archive", icon: <Folder/>, disabled: true }]),
    ]}
    account={<ChatAccountMenu defaultOpen={accountOpen} name="Rowan Vale" initials="RV" plan="Pro plan"
      balance={balance === "omitted" ? undefined : { amount: balance === "zero" ? "$0" : "$41.20",
        detail: "left of $50", percent: balance === "zero" ? 0 : 82.4, summary: balance === "zero" ? "$0 left" : "$41.20 left" }}
      appearance={{ value: theme, onChange: value => { setTheme(value); themes.applyTheme(value); } }}
      {...accountActions(select)} />}>
    <main id="history" className={`flex flex-col bg-[var(--chat-panel)] p-6 sm:p-10 ${framed ? "min-h-full" : "m-2 min-h-[calc(100%-1rem)] rounded-2xl"}`}>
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
  args: { disclosure: false, selectionTone: "warm", statusStyle: "spring", initialCollapsed: false, rowState: "rest", focusTone: "brand", drawerOpen: true, accountOpen: false, collection: "standard", balance: "positive", rowActions: false },
  render: (args, context) => <SidebarExample key={JSON.stringify(args)} {...args} initialTheme={context.globals.theme === "light" ? "light" : "dark"}/>,
  parameters: {
    layout: "fullscreen",
    docs: { description: { component: "Chats and section labels share the navigation icon edge. A filled row marks the current chat. The time follows the title or shares the activity line." } },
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

/** A touch phone: the drawer's actions buttons and links are as easy to press as its rows. */
export const PhoneRowActions: Story = { ...DarkPhone, args: { rowActions: true } };
export const SingleLine: Story = { args: { singleLine: true, rowActions: true, disclosure: true } };

/** Disco's sidebar, with the page as one rounded sheet beside it. */
export const Framed: Story = { args: { framed: true } };
export const FramedFolded: Story = { args: { framed: true, initialCollapsed: true } };

export const Signal: Story = { args: { statusStyle: "signal" } };
export const Compact: Story = { args: { initialCollapsed: true } };
export const ClosedDrawer: Story = { args: { drawerOpen: false } };
export const ClosedDrawerWaiting: Story = { ...DarkPhone, args: { drawerOpen: false, waiting: 3 } };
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
export const OpenSection: Story = { args: { disclosure: true } };
export const ClosedSection: Story = { args: { rowState: "disclosure" } };

export const More: Story = { args: { moreOpen: true } };
export const Ink: Story = { args: { look: "ink" } };
export const Desk: Story = { args: { look: "desk" } };
export const Lamp: Story = { args: { look: "lamp" } };

export const Loading: Story = { args: { collection: "loading" } };
export const ErrorState: Story = { name: "Error", args: { collection: "error" } };
