import type { Meta, StoryObj } from "@storybook/react";
import { BookOpen, CircleHelp, KeyRound, LogOut, Settings, UserRound } from "lucide-react";
import { useState } from "react";
import { createThemeController } from "../primitives/theme-toggle";
import { ChatAccountMenu } from "./chat-account-menu";

const previewTheme = createThemeController();
export function accountActions(go: (label: string) => void) {
  return {
    items: [
      { label: "Profile", icon: <UserRound size={18}/>, onSelect: () => go("Profile") },
      { label: "Models and keys", icon: <KeyRound size={18}/>, onSelect: () => go("Models and keys") },
      { label: "Settings", icon: <Settings size={18}/>, href: "#settings", onSelect: () => go("Settings") },
    ],
    footerItems: [
      { label: "Help", icon: <CircleHelp size={18}/>, items: [
        { label: "Guide", detail: "Workspace", icon: <BookOpen size={18}/>, onSelect: () => go("Workspace guide") },
      ] },
      { label: "Sign out", icon: <LogOut size={18}/>, onSelect: () => go("Signed out") },
    ],
  };
}

function AccountExample({ initialTheme, personal = false }: { initialTheme: "dark" | "light"; personal?: boolean }) {
  const [theme, setTheme] = useState<"dark" | "light" | "system">(initialTheme);
  const [destination, setDestination] = useState("");
  const actions = accountActions(setDestination);
  if (personal) {
    actions.items = actions.items.filter(item => item.label !== "Models and keys");
    actions.footerItems = actions.footerItems.filter(item => item.label !== "Help");
  }
  return (
    <div className="flex min-h-dvh flex-col justify-end bg-[var(--chat-rail)] p-2 text-[color:var(--chat-ink)]">
      {destination && <p role="status" className="mx-3 mb-4">{destination}</p>}
      <ChatAccountMenu defaultOpen className="max-w-[272px]" name="Rowan Vale" initials="RV" plan="Pro plan"
        balance={{ amount: "$41.20", detail: "left of $50", summary: "$41.20 left", percent: 82.4 }}
        appearance={{ value: theme, onChange: value => { setTheme(value); previewTheme.applyTheme(value); } }}
        {...actions} />
    </div>
  );
}

const meta = {
  title: "Chat/Account menu",
  excludeStories: ["accountActions"],
  parameters: {
    layout: "fullscreen",
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
  args: { personal: false },
  render: (args, context) => <AccountExample {...args} initialTheme={context.globals.theme === "light" ? "light" : "dark"} />,
} satisfies Meta<{ personal: boolean }>;
export default meta;
type Story = StoryObj<typeof meta>;
export const DarkDesktop: Story = { globals: { theme: "dark", viewport: { value: "desktop" } } };
export const LightDesktop: Story = { globals: { theme: "light", viewport: { value: "desktop" } } };
export const DarkPhone: Story = { globals: { theme: "dark", viewport: { value: "phone" } } };
export const LightPhone: Story = { globals: { theme: "light", viewport: { value: "phone" } } };

export const PersonalAccount: Story = { args: { personal: true } };
