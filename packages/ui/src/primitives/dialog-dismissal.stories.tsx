import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "./alert-dialog";
import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "./dialog";
import { bindDialog, buttonVariants, dialogPresentation } from "../presentation";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "./sheet";

const meta = {
  title: "Primitives/Dialog/Dismissal",
  component: DialogContent,
  parameters: { layout: "centered" },
} satisfies Meta<typeof DialogContent>;
export default meta;
type Story = StoryObj<typeof meta>;

function ExplicitChoiceExample() {
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState("No choice recorded.");
  const finish = (value: string) => {
    setChoice(value);
    setOpen(false);
  };
  return (
    <div className="space-y-4">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild><Button>Review operation</Button></DialogTrigger>
        <DialogContent
          hideCloseButton
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Continue this operation?</DialogTitle>
            <DialogDescription>
              This example requires an explicit choice. Hiding the close button
              alone does not block Escape or outside dismissal; these handlers do.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => finish("Cancelled in this example.")}>Cancel</Button>
            <Button onClick={() => finish("Confirmed in this example.")}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <output className="block text-sm text-muted-foreground" aria-live="polite">{choice}</output>
    </div>
  );
}

export const ExplicitChoice: Story = { render: () => <ExplicitChoiceExample /> };

function OpenedByParentExample() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Show output</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Command output</DialogTitle>
            <DialogDescription>Closing returns focus to the button that opened it.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </>
  );
}

export const OpenedByParent: Story = { render: () => <OpenedByParentExample /> };

const PARAGRAPH = "The route was measured again on a weekday morning, with the same stops and the same drivers. Two of the changes held, and the third made the evening line slower than before. ";
const longText = Array.from({ length: 36 }, (_, index) => <p key={index}>{index + 1}. {PARAGRAPH}{index === 11 && <a href="#measurements" className="inline-block underline">Read the measurements</a>}</p>);

/** The same dialog without React, as a server-rendered page writes it. */
function NativeDialog() {
  const dialog = useRef<HTMLDialogElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => bindDialog(dialog.current!, trigger.current!), []);
  return <>
    <button ref={trigger} type="button" className={buttonVariants({ variant: "outline" })}>Browse the sections</button>
    <dialog ref={dialog} id="sections" className="tangle-native-dialog" aria-labelledby="sections-title">
      <div className={dialogPresentation.header}><h2 id="sections-title" className={dialogPresentation.title}>All sections</h2></div>
      <div className="space-y-3 py-4 text-sm">{longText}</div>
      <div className={dialogPresentation.footer}><button type="button" data-dialog-close className={buttonVariants({ variant: "secondary" })}>Close sections</button></div>
    </dialog>
  </>;
}

/** Every surface with more text than any window has room for. The title and the buttons stay in sight. */
export const LongText: Story = {
  render: () => (
    <div className="flex h-[200vh] flex-wrap content-start gap-2">
      <Dialog>
        <DialogTrigger asChild><Button>Edit the post</Button></DialogTrigger>
        <DialogContent>
          <form className="grid gap-4" onSubmit={event => event.preventDefault()}>
            <DialogHeader>
              <DialogTitle>Edit the post</DialogTitle>
              <DialogDescription>Everyone who follows this play sees the new text.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 text-sm">{longText}</div>
            <label className="grid gap-1.5 text-sm">Why it changed<input name="reason" className="h-10 rounded-md border border-border bg-background px-3" /></label>
            <DialogFooter>
              <Button type="button" variant="outline">Keep the old text</Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog>
        <AlertDialogTrigger asChild><Button variant="destructive">Withdraw the post</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Withdraw this post?</AlertDialogTitle>
            <AlertDialogDescription asChild><div className="space-y-3">{longText}</div></AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction tone="destructive">Withdraw</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog>
        <DialogTrigger asChild><Button variant="outline">Read the notes</Button></DialogTrigger>
        <DialogContent aria-label="Notes" aria-describedby={undefined}>
          <div className="space-y-3 text-sm">{longText}</div>
          <div><Button variant="outline">Copy the notes</Button></div>
        </DialogContent>
      </Dialog>
      <Sheet>
        <SheetTrigger asChild><Button variant="outline">Open the sheet</Button></SheetTrigger>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>Weekday measurements</SheetTitle>
            <SheetDescription>Taken on the same stops.</SheetDescription>
          </SheetHeader>
          <div className="space-y-3 px-4 text-sm">{longText}</div>
          <SheetFooter><Button>Use these</Button></SheetFooter>
        </SheetContent>
      </Sheet>
      <NativeDialog />
      <AlertDialog>
        <AlertDialogTrigger asChild><Button variant="destructive">Delete the project</Button></AlertDialogTrigger>
        <AlertDialogContent aria-describedby={undefined}>
          <AlertDialogHeader><AlertDialogTitle>Delete {PARAGRAPH.repeat(6)}?</AlertDialogTitle></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep the project</AlertDialogCancel>
            <AlertDialogAction tone="destructive">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Popover>
        <PopoverTrigger asChild><Button variant="outline">Show the summary</Button></PopoverTrigger>
        <PopoverContent aria-label="Summary"><div className="space-y-3 text-sm">{longText}</div></PopoverContent>
      </Popover>
    </div>
  ),
};
