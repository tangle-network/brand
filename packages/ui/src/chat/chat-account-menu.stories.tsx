import type { Meta, StoryObj } from "@storybook/react";
import { BookOpen, CircleHelp, KeyRound, LogOut, Settings, UserRound } from "lucide-react";
import { useState } from "react";
import {
  DropdownMenuDetail, DropdownMenuItem, DropdownMenuPortal, DropdownMenuShortcut,
  DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger,
} from "../primitives/dropdown-menu";
import { createThemeController } from "../primitives/theme-toggle";
import { ChatAccountMenu } from "./chat-account-menu";

const previewTheme = createThemeController();
function AccountExample({ initialTheme }: { initialTheme: "dark" | "light" }) {
  const [theme, setTheme] = useState<"dark" | "light" | "system">(initialTheme);
  const [destination, setDestination] = useState("");
  return (
    <div className="flex min-h-dvh flex-col justify-end bg-[var(--chat-rail)] p-2 text-[color:var(--chat-ink)]">
      {destination && <p role="status" className="mx-3 mb-4">{destination}</p>}
      <ChatAccountMenu defaultOpen className="max-w-[272px]" name="Rowan Vale" initials="RV" plan="Pro plan"
        balance={{ amount: "$41.20", detail: "left of $50", summary: "$41.20 left", percent: 82.4 }}
        appearance={{ value: theme, onChange: value => { setTheme(value); previewTheme.applyTheme(value); } }}
        footer={<>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger><CircleHelp size={18} />Help</DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent collisionPadding={8}>
                <DropdownMenuItem onSelect={() => setDestination("Workspace guide")}><BookOpen size={18} />Guide<DropdownMenuDetail>Workspace</DropdownMenuDetail></DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => setDestination("Signed out")}><LogOut size={18} />Sign out</DropdownMenuItem>
        </>}
      >
        <DropdownMenuItem onSelect={() => setDestination("Profile")}><UserRound size={18} />Profile</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setDestination("Models and keys")}><KeyRound size={18} />Models and keys</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => setDestination("Settings")}><Settings size={18} />Settings<DropdownMenuShortcut>⌘ ,</DropdownMenuShortcut></DropdownMenuItem>
      </ChatAccountMenu>
    </div>
  );
}

const meta = {
  title: "Chat/Account menu",
  parameters: {
    layout: "fullscreen",
    viewport: { options: {
      desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
      phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
    } },
  },
  render: (_, context) => <AccountExample initialTheme={context.globals.theme === "light" ? "light" : "dark"} />,
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const DarkDesktop: Story = { globals: { theme: "dark", viewport: { value: "desktop" } } };
export const LightDesktop: Story = { globals: { theme: "light", viewport: { value: "desktop" } } };
export const DarkPhone: Story = { globals: { theme: "dark", viewport: { value: "phone" } } };
export const LightPhone: Story = { globals: { theme: "light", viewport: { value: "phone" } } };
