import type { Meta, StoryObj } from "@storybook/react";
import { useState } from "react";
import { Button } from "./button";
import { Input } from "./input";
import { SettingsList, SettingsListItem, SettingsNote, SettingsRow, SettingsSection } from "./settings";
import { SettingsLink, SettingsPage, SettingsPanel } from "./settings-page";
import { Switch } from "./switch";

/** Example data only. The first page holds what people change most, and a link to everything else. */
function IndexExample() {
  return (
    <SettingsPage title="Settings">
      <SettingsSection id="account" title="Account" actions={<Button asChild variant="outline"><a href="#manage">Manage</a></Button>}>
        <SettingsRow label="Name" value="Priya Raman" />
        <SettingsRow label="Email" value="priya@fieldnote.example" />
      </SettingsSection>
      <SettingsPanel title="Your work">
        <SettingsLink link={<a href="#plans" />} label="Coding plans" detail="Claude, connected as priya@fieldnote.example" />
        <SettingsLink link={<a href="#defaults" />} label="New projects" detail="Region, size and how long an idle project stays on." />
      </SettingsPanel>
      <SettingsPanel title="Sign-in and email">
        <SettingsLink link={<a href="#security" />} label="Security" detail="Two-step sign-in and the devices you’re signed in on." />
        <SettingsLink link={<a href="#notifications" />} label="Notifications" />
      </SettingsPanel>
    </SettingsPage>
  );
}

function DetailExample() {
  const [digest, setDigest] = useState(true);
  return (
    <SettingsPage title="Notifications" back={<a href="#settings" />}>
      <SettingsSection id="email" title="Email" description="Sent to priya@fieldnote.example.">
        <SettingsRow label="Weekly summary" htmlFor="digest" description="Every Monday at 08:00." layout="compact">
          <Switch id="digest" checked={digest} onCheckedChange={setDigest} />
        </SettingsRow>
        <SettingsRow label="Reply address" htmlFor="reply"><Input id="reply" defaultValue="priya@fieldnote.example" /></SettingsRow>
      </SettingsSection>
      <SettingsSection id="devices" title="Devices">
        <SettingsList aria-label="Devices" columns={{ status: "8rem", action: "7rem" }}>
          <SettingsListItem title="Firefox on Linux" meta="Berlin · now" status="This device" />
          <SettingsListItem title="Safari on iPhone" meta="Hamburg · yesterday" status="Signed in" action={{ label: "Sign out", onSelect: () => undefined }} />
        </SettingsList>
      </SettingsSection>
      <SettingsSection id="hooks" title="Webhooks"><SettingsNote tone="muted">No webhooks yet.</SettingsNote></SettingsSection>
      <SettingsSection id="leave" tone="danger" title="Delete account" description="Deletes every project and chat."
        actions={<Button type="button" variant="destructive-outline">Delete account…</Button>} />
    </SettingsPage>
  );
}

const meta = {
  title: "Primitives/Settings page",
  component: SettingsPage,
  args: { title: "Settings" },
  parameters: { layout: "fullscreen" },
} satisfies Meta<typeof SettingsPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Index: Story = { render: () => <IndexExample /> };
export const Detail: Story = { render: () => <DetailExample /> };
