import { useCallback, useRef, type ReactNode, type Ref } from "react";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { Button } from "../primitives/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "../primitives/sheet";

export interface WorkReaderProps {
  title: string;
  kind?: "conversation" | "document" | "source" | "figure";
  /** A workspace has one line of controls and gives the full scroll surface to its child.
   * Use responsive actions and let the child supply its own padding and text measure. */
  layout?: "reading" | "workspace";
  /** Switch among related items without replacing the modal or its return target. */
  navigation?: {
    label: string;
    value: string;
    onValueChange: (value: string) => void;
    items: readonly { value: string; label: string; icon?: ReactNode; detail?: ReactNode }[];
  };
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scrollRef?: Ref<HTMLDivElement>;
}

function ReaderTitle({ title, navigation }: Pick<WorkReaderProps, "title" | "navigation">) {
  const current = navigation?.items.find(item => item.value === navigation.value);
  if (!navigation || !current || navigation.items.length < 2) {
    return <SheetTitle data-reader-title title={title} className="truncate text-sm">{title}</SheetTitle>;
  }
  // Keep the sheet title independent of the button's accessible action name.
  // Using the same modal stack makes Escape dismiss just the innermost layer.
  return <>
    <SheetTitle data-reader-title className="sr-only">{title}</SheetTitle>
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" aria-label={navigation.label} title={title}
          data-reader-switcher className="group -ml-2 max-w-full">
          {current.icon && <span data-reader-icon className="inline-flex shrink-0">{current.icon}</span>}
          <span className="truncate text-lg font-semibold tracking-tight">{title}</span>
          <ChevronDown aria-hidden className="shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" collisionPadding={12} aria-label={navigation.label}
        className="max-h-[min(26rem,var(--radix-dropdown-menu-content-available-height))] w-[min(23rem,var(--radix-dropdown-menu-content-available-width))] overflow-y-auto overscroll-contain">
        <DropdownMenuRadioGroup value={navigation.value} onValueChange={navigation.onValueChange}>
          {navigation.items.map(item => (
            <DropdownMenuRadioItem key={item.value} value={item.value} textValue={item.label} className="gap-2">
              {item.icon}
              <span className="min-w-0 flex-1">{item.label}</span>
              {item.detail != null && <span className="shrink-0 text-muted-foreground">{item.detail}</span>}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  </>;
}

/** One reading plane for a selected conversation or artifact. The originating workspace stays mounted. */
export function WorkReader({ title, kind = "conversation", layout = "reading", navigation, meta, actions, children, open, onOpenChange, scrollRef }: WorkReaderProps) {
  const opener = useRef<HTMLElement | null>(null);
  const scroll = useRef<HTMLDivElement | null>(null);
  // Keep the caller's scroll ref and the reader's own on the same element.
  const scrollTarget = useCallback((node: HTMLDivElement | null) => {
    scroll.current = node;
    if (typeof scrollRef === "function") scrollRef(node);
    else if (scrollRef) (scrollRef as { current: HTMLDivElement | null }).current = node;
  }, [scrollRef]);
  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent hideCloseButton aria-describedby={undefined} data-work-reader={kind} data-reader-layout={layout}
      className="w-full gap-0 border-l-0 bg-card sm:w-[min(76vw,56rem)] sm:max-w-none sm:border-l"
      onOpenAutoFocus={event => {
        event.preventDefault();
        opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        // Focus the reading surface, not Back: a programmatic focus on Back drew a ring on every deep-link open.
        // Chromium matches :focus-visible for a script focus before any input, so the open itself is marked quiet
        // until the region first loses focus; reaching it again by keyboard shows the ring.
        if (scroll.current) {
          scroll.current.dataset.readerQuiet = "";
          scroll.current.focus({ preventScroll: true });
        }
      }}
      onCloseAutoFocus={event => {
        if (opener.current?.isConnected) {
          event.preventDefault();
          opener.current.focus({ preventScroll: true });
        }
      }}>
      <header data-reader-header className="flex min-w-0 shrink-0 items-center gap-3 border-b border-border bg-card px-3 sm:px-5">
        <SheetClose asChild>
          <Button data-reader-back type="button" variant="ghost" size="sm" aria-label="Back">
            <ArrowLeft aria-hidden="true" className="size-4" /><span>Back</span>
          </Button>
        </SheetClose>
        <div data-reader-identity className="min-w-0 flex-1 border-l border-border pl-3">
          <ReaderTitle title={title} navigation={navigation} />
          {meta && <div data-reader-meta className="truncate text-sm text-muted-foreground">{meta}</div>}
        </div>
        {actions}
      </header>
      {/* A keyboard-reachable scroll region (tabIndex 0) and the last tabbable in the dialog, so Tab wraps to Back. */}
      <div ref={scrollTarget} data-reader-scroll tabIndex={0} role="region" aria-label={title}
        onBlur={event => { delete event.currentTarget.dataset.readerQuiet; }} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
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
