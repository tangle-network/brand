import { useRef, type ReactNode, type Ref } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "../primitives/button";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "../primitives/sheet";

export interface WorkReaderProps {
  title: string;
  kind?: "conversation" | "document" | "source" | "figure";
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scrollRef?: Ref<HTMLDivElement>;
}

/** One reading plane for a selected conversation or artifact. The originating workspace stays mounted. */
export function WorkReader({ title, kind = "conversation", meta, actions, children, open, onOpenChange, scrollRef }: WorkReaderProps) {
  const opener = useRef<HTMLElement | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent hideCloseButton aria-describedby={undefined} data-work-reader={kind}
      className="w-full gap-0 bg-card sm:w-[min(76vw,56rem)] sm:max-w-none"
      onOpenAutoFocus={event => {
        event.preventDefault();
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        back.current?.focus({ preventScroll: true });
      }}
      onCloseAutoFocus={event => {
        if (opener.current?.isConnected) {
          event.preventDefault();
          opener.current.focus({ preventScroll: true });
        }
      }}>
      <header data-reader-header className="flex min-w-0 shrink-0 items-center gap-3 border-b border-border bg-background px-3 py-2 sm:px-5">
        <SheetClose asChild><Button ref={back} type="button" variant="ghost" size="sm"><ArrowLeft aria-hidden="true" className="size-4" />Back</Button></SheetClose>
        <div className="min-w-0 flex-1 border-l border-border pl-3">
          <SheetTitle data-reader-title className="break-words text-sm [overflow-wrap:anywhere]">{title}</SheetTitle>
          {meta && <div data-reader-meta className="mt-0.5 break-words text-xs text-muted-foreground">{meta}</div>}
        </div>
        {actions}
      </header>
      <div ref={scrollRef} data-reader-scroll className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div data-reader-page data-kind={kind} className="mx-auto w-full max-w-[72ch] px-5 py-6 sm:px-8 sm:py-9
          data-[kind=document]:font-reading data-[kind=document]:text-lg data-[kind=document]:leading-relaxed
          data-[kind=document]:[&_h1]:mb-6 data-[kind=document]:[&_h1]:text-3xl data-[kind=document]:[&_h1]:leading-tight
          data-[kind=document]:[&_h2]:mb-2 data-[kind=document]:[&_h2]:mt-6 data-[kind=document]:[&_h2]:text-xl">
          {children}
        </div>
      </div>
    </SheetContent>
  </Sheet>;
}
