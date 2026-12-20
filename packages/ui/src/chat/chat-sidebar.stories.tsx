import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { Calendar, Check, Folder, Layers, MessageCircle, Orbit, Pencil } from "lucide-react";
import { useState } from "react";
import { ChatSidebarRow, ChatSidebarSection } from "./chat-sidebar";

function SidebarExample({ selectionTone = "warm" }: { selectionTone?: "warm" | "neutral" }) {
  const [selected, select] = useState("Field observations");
  const entries = [
    { label: "Field observations", text: "Group the observations by habitat and flag any records that need another visit.", icon: <Folder /> },
    { label: "Trail survey", text: "Compare this week's survey with the spring counts.", icon: <Check />, status: { kind: "running" } },
    { label: "Review samples", text: "Which samples should we send to the lab?", icon: <MessageCircle />, status: { kind: "reply" } },
    { label: "Morning report", text: "Gather the overnight readings for the morning report.", icon: <Calendar />, status: { kind: "time", text: "9:00" } },
    { label: "Sort the archive", text: "Sort the photographs into location folders.", status: { kind: "progress", value: 65 } },
  ] as const;
  const current = entries.find((entry) => entry.label === selected);
  return (
    <div className="flex min-h-dvh bg-[var(--chat-page)] text-[var(--chat-ink)]">
      <aside aria-label="Workspace sidebar" className="w-72 max-w-full shrink-0 bg-[var(--chat-rail)] px-2 pb-4">
        <header className="flex h-14 items-center gap-2 pl-3 text-lg font-semibold">
          <TangleKnot size={24} label="" />Disco
        </header>
        <nav aria-label="Workspace">
          {([["New chat", Pencil], ["Universe", Orbit], ["Plays", Layers]] as const).map(([label, Icon]) => {
            return <ChatSidebarRow key={label} label={label} icon={<Icon />} selectionTone={selectionTone} selected={selected === label} onClick={() => select(label)} />;
          })}
        </nav>
        <ChatSidebarSection label="Recents" count={entries.length} defaultOpen action={
          <a className="px-2 text-sm" href="#history">History</a>
        }>
          {entries.map(({ text, ...entry }) => (
            <ChatSidebarRow key={entry.label} {...entry} selectionTone={selectionTone} selected={selected === entry.label} onClick={() => select(entry.label)} />
          ))}
        </ChatSidebarSection>
        <ChatSidebarSection label="Agents" count={2}>
          {["Codex", "Claude Code"].map(name => <ChatSidebarRow key={name} label={name} agent={name} selectionTone={selectionTone}
            selected={selected === name} onClick={() => select(name)} />)}
        </ChatSidebarSection>
        <ChatSidebarRow label="All chats" link={<a href="#history" />} />
      </aside>
      <main id="history" className="m-2 ml-0 hidden min-w-0 flex-1 items-center justify-center rounded-2xl bg-[var(--chat-panel)] p-8 sm:flex">
        <div className="max-w-md">
          <h1 className="text-3xl font-medium tracking-tight">{selected}</h1>
          {current && <p className="mt-3 leading-relaxed text-[var(--chat-secondary)]">{current.text}</p>}
        </div>
      </main>
    </div>
  );
}

const meta = {
  title: "Chat/Sidebar",
  component: SidebarExample,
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
