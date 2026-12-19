import { ArrowUp, ChevronDown, Copy, Pencil, Plus, Share2, Trash2 } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import type { SessionMessage } from "../types/message";
import type { SessionPart } from "../types/parts";
import { ChatContainer } from "../chat/chat-container";
import { focusFieldWithin } from "../lib/focus";
import { Button } from "../primitives/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../primitives/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../primitives/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { Input, Textarea } from "../primitives/input";

/**
 * The surface ladder in use: a conversation with its composer, a card of
 * fields under an open menu, a dialog of fields, and reading text with its
 * metadata. Switch the toolbar theme to compare light and dark. In dark the
 * page is darkest, a card lighter, a field lighter again and a popover the
 * lightest plane (docs/surfaces-and-states.md).
 */
const meta: Meta = {
  title: "Foundations/Surface ladder",
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

const messages: SessionMessage[] = [
  { id: "user", role: "user" },
  { id: "assistant", role: "assistant" },
];
const partMap: Record<string, SessionPart[]> = {
  user: [{ type: "text", text: "Which of last week's trial accounts asked about pricing more than once?" }],
  assistant: [
    {
      type: "text",
      text: "Three accounts asked twice or more. Northwind asked about seat pricing on Monday and again on Thursday, after their second team joined. Lumen and Harbor both asked whether the trial converts to monthly billing. None of them has a call booked yet.",
    },
  ],
};

/** The shape of the shared chat composer: a well with a bare textarea and a round send button. */
function Composer() {
  return (
    <div className={`flex flex-col gap-1.5 rounded-2xl border bg-[var(--well)] px-3 py-2.5 ${focusFieldWithin}`}>
      <textarea
        aria-label="Message"
        rows={2}
        placeholder="Ask a follow-up question"
        className="w-full resize-none bg-transparent px-1.5 py-1 text-base leading-6 text-foreground outline-none placeholder:text-[var(--text-dim)]"
      />
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Attach a file" className="rounded-lg p-2 text-muted-foreground hover:bg-[var(--state-hover)] hover:text-foreground">
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          disabled
          aria-label="Send"
          className="inline-flex size-8 items-center justify-center rounded-full bg-foreground text-background disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export const Conversation: Story = {
  render: () => (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-border px-4 py-3">
        <p className="text-sm font-semibold text-foreground">Trial accounts</p>
        <p className="text-xs text-muted-foreground">Updated 4 minutes ago</p>
      </header>
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between gap-6 px-4 py-6">
        <ChatContainer messages={messages} partMap={partMap} isStreaming={false} />
        <Composer />
      </div>
    </div>
  ),
};

function FieldsCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>Shown on invoices and in every invitation.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Input label="Workspace name" defaultValue="Northwind research" />
        <Input label="Billing email" placeholder="billing@example.com" hint="Receipts go here." />
        <Textarea label="Notes for the team" placeholder="What should new members know?" />
      </CardContent>
    </Card>
  );
}

export const Menu: Story = {
  render: () => (
    <div className="mx-auto grid w-full max-w-3xl gap-4 p-4 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <Input aria-label="Search workspaces" placeholder="Search workspaces" className="max-w-xs" />
        <DropdownMenu defaultOpen modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              Actions
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem>
              <Pencil className="mr-2 h-4 w-4" />
              Rename
              <DropdownMenuShortcut>R</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Copy className="mr-2 h-4 w-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Share2 className="mr-2 h-4 w-4" />
              Share
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive">
              <Trash2 className="mr-2 h-4 w-4" />
              Delete workspace
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <FieldsCard />
    </div>
  ),
};

export const DialogFields: Story = {
  name: "Dialog",
  render: () => (
    <div className="min-h-screen p-8">
      <FieldsCard />
      <Dialog open>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite a teammate</DialogTitle>
            <DialogDescription>They join with view access; you can change it later.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <Input label="Email" placeholder="name@example.com" />
            <Input label="Name" defaultValue="Ada Park" />
          </div>
          <DialogFooter>
            <Button variant="outline">Cancel</Button>
            <Button>Send invite</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  ),
};

export const Reading: Story = {
  render: () => (
    <div className="mx-auto grid w-full max-w-3xl gap-6 p-4 sm:p-8">
      <article className="grid gap-2">
        <p className="text-xs text-muted-foreground">Research note · 19 December</p>
        <h2 className="text-xl font-semibold text-foreground">Why trial accounts stall in week two</h2>
        <p className="text-base leading-7 text-foreground">
          Most trial accounts that stall do so after the second teammate joins. The first person sets up a workspace alone;
          the second arrives to an empty project and no one to ask. Accounts that booked a short call in the first week
          converted at twice the rate of the rest.
        </p>
        <p className="text-base leading-7 text-[var(--text-secondary)]">
          Secondary text carries the supporting detail: the sample is 214 trials from October and November, and accounts
          with a single member are left out.
        </p>
        <p className="text-sm text-muted-foreground">Muted text is metadata only: 214 trials · 6 minute read · edited by Ada Park</p>
      </article>
      <Card>
        <CardHeader>
          <CardTitle>On a card</CardTitle>
          <CardDescription>Muted ink on the card plane, under the title in primary ink.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2">
          <p className="text-base leading-7 text-foreground">Body text reads in the primary ink on every plane.</p>
          <p className="text-sm text-muted-foreground">Updated 4 minutes ago by Lumen</p>
          <p className="text-sm text-[var(--text-dim)]">Dim ink is for placeholders and disabled text.</p>
        </CardContent>
      </Card>
    </div>
  ),
};
