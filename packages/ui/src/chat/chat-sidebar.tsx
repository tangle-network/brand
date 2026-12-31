"use client";

import { defaultLook } from "@tangle-network/brand";
import { CircleCheck, CircleX, Clock3, Folder, MessageCircle, PanelLeft, Pin, X } from "lucide-react";
import { cloneElement, lazy, Suspense, useRef, useCallback, useSyncExternalStore, useId, useState, useContext, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../primitives/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "../primitives/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../primitives/tooltip";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { ChatAccountCompactContext, ChatSidebarLookContext, type ChatSidebarLook } from "./chat-account-menu";
import { cn } from "../lib/utils";
import { inertAttribute } from "./inert-attribute";

// The catalog holds every product's artwork. Only a row for a coding agent that brings no icon of its own needs it.
const ProductMark = lazy(async () => ({ default: (await import("../primitives/product-mark")).ProductMark }));

export type ChatSidebarStatus =
  | { kind: "running"; elapsed?: string }
  | { kind: "reply" }
  | { kind: "scheduled" | "finished" | "failed"; text: string }
  | { kind: "time"; text: string }
  | { kind: "progress"; value: number };

function WorkingSignal() {
  const look = useContext(ChatSidebarLookContext);
  if (look === "desk") return <span aria-hidden="true" className="tangle-working-bars"><i/><i/><i/></span>;
  if (look === "ink") return <svg aria-hidden="true" className="tangle-working-orbit" width="16" height="16" viewBox="0 0 18 18">
    <circle cx="9" cy="9" r="6.5"/><circle cx="9" cy="9" r="6.5" pathLength="100"/>
  </svg>;
  return <span className="tangle-working-dot" aria-hidden="true"/>;
}

function RowStatus({ status }: { status: Exclude<ChatSidebarStatus, { kind: "progress" }> }) {
  switch (status.kind) {
    case "running":
      return <><WorkingSignal/><span>Running{status.elapsed && ` ${status.elapsed}`}</span></>;
    case "reply":
      return "Needs you";
    case "scheduled":
      return <><Clock3 size={15} aria-hidden="true"/>{status.text}</>;
    case "finished":
      return <><CircleCheck size={16} aria-hidden="true"/><span className="tangle-outcome-label">{status.text}</span></>;
    case "failed":
      return <><CircleX size={16} aria-hidden="true"/>{status.text}</>;
    case "time":
      return status.text;
  }
}

export type ChatSidebarRowProps = {
  label: string;
  icon?: ReactNode;
  compact?: boolean;
  detail?: ReactNode;
  trailing?: ReactNode;
  time?: string;
  pinned?: boolean;
  primary?: boolean;
  /** Agent ID for a destination belonging to a coding agent. */
  agent?: string;
  /** Stable record id when agent is a display name. */
  agentId?: string;
  /** Chat titles start at the text edge. Navigation and agent destinations may lead with a mark. */
  kind?: "chat" | "navigation";
  /** Truncate just the chat title, keeping the date and any status visible. Titles wrap by default. */
  singleLine?: boolean;
  unread?: boolean;
  /** Both legacy tone choices use normal text for the current destination. */
  selectionTone?: "warm" | "neutral";
  selected?: boolean;
  status?: ChatSidebarStatus;
  className?: string;
} & (
  | ({ link?: never; menu?: ReactNode; menuDefaultOpen?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">)
  | { menu?: never; menuDefaultOpen?: never; link: ReactElement<{ className?: string; children?: ReactNode; "aria-current"?: "page" }> }
);

export function ChatSidebarRow({ label, icon, agent, agentId, kind, singleLine = false, unread, detail, trailing, time, pinned, primary, compact: ownCompact, menu, menuDefaultOpen, selectionTone = "warm", selected, status, className, link, ...props }: ChatSidebarRowProps) {
  const name = label.trim() || "Untitled chat";
  // A row beside the account, such as notifications, folds with it.
  const accountCompact = useContext(ChatAccountCompactContext);
  const compact = ownCompact ?? accountCompact;
  const mark = icon ?? (agent && <Suspense fallback={<span className="size-[22px]"/>}><ProductMark name={agent} seed={agentId} size={22} decorative/></Suspense>);
  const showMark = compact || (mark && (kind === "navigation" || (kind !== "chat" && !status)));
  const date = time ?? (status?.kind === "time" ? status.text : undefined);
  const state = status && status.kind !== "progress" && status.kind !== "time" ? status : undefined;
  const progress = status?.kind === "progress" && Number.isFinite(status.value) ? Math.min(100, Math.max(0, status.value)) : undefined;
  const hasMeta = Boolean(detail || state || progress !== undefined);
  const truncate = singleLine && kind !== "navigation";
  // The row is named by its title alone. Pin, state, last words, time and trailing marks describe it.
  const id = useId();
  const ids = { label: `${id}-label`, pin: `${id}-pin`, date: `${id}-date`, state: `${id}-state`, progress: `${id}-progress`, detail: `${id}-detail`, end: `${id}-end` };
  const trailingAlone = Boolean(!hasMeta && trailing && !compact);
  const titleDate = !hasMeta && date && <span className="tangle-chat-row-date" id={ids.date} aria-hidden="true">{date}</span>;
  // Only wrapping titles bind the final word and date together.
  const lastWord = titleDate && !truncate ? name.match(/\S+$/)?.[0] : undefined;
  const described = [pinned && ids.pin, titleDate && ids.date, state && ids.state, progress !== undefined && ids.progress,
    hasMeta && detail && ids.detail, (hasMeta ? date || trailing : trailingAlone) && ids.end].filter(Boolean).join(" ");
  const host = (link?.props ?? props) as { "aria-label"?: string; "aria-labelledby"?: string; "aria-describedby"?: string };
  const content = (
    <>
      {showMark && <span className="tangle-chat-row-icon" aria-hidden="true">{mark || <MessageCircle/>}</span>}
      <span className="tangle-chat-row-copy">
        <span className="tangle-chat-row-label" id={ids.label}>{pinned && <><Pin size={13} aria-hidden="true"/><span id={ids.pin} hidden>Pinned</span></>}{lastWord
          ? <>{name.slice(0, -lastWord.length)}<span className="whitespace-nowrap">{lastWord} {titleDate}</span></>
          : name}</span>{" "}
        {truncate && titleDate}
        {hasMeta && <span className="tangle-chat-row-meta">
          {state && <span className="tangle-chat-row-status" id={ids.state} data-kind={state.kind}><RowStatus status={state}/></span>}
          {progress !== undefined && <span className="tangle-chat-row-progress" id={ids.progress}>
            <progress className="tangle-row-meter" aria-label="Progress" max={100} value={progress}/>
            {progress}%
          </span>}
          {detail && <span className="tangle-chat-row-detail" id={ids.detail}>{detail}</span>}
          {(date || trailing) && <span className="tangle-chat-row-end" id={ids.end}>{date}{trailing}</span>}
        </span>}
      </span>
      {trailingAlone && <span className="tangle-chat-row-end" id={ids.end}>{trailing}</span>}
    </>
  );
  const rowProps = {
    className: cn("tangle-chat-row", link?.props.className, className),
    "data-selection-tone": selectionTone,
    "data-compact-row": compact,
    "data-single-line": truncate || undefined,
    "data-emphasized": unread || status?.kind === "running" || undefined,
    "data-detail": hasMeta || undefined,
    "data-place": kind === "navigation" || Boolean(showMark) || undefined,
    "data-primary": primary || undefined,
    "aria-current": selected ? "page" as const : link?.props["aria-current"],
    "aria-labelledby": host["aria-label"] || host["aria-labelledby"] ? host["aria-labelledby"] : ids.label,
    "aria-describedby": [host["aria-describedby"], described].filter(Boolean).join(" ") || undefined,
  };
  let trigger = link ? cloneElement(link, rowProps, content) : <button type="button" {...rowProps} {...props}
    aria-labelledby={rowProps["aria-labelledby"]} aria-describedby={rowProps["aria-describedby"]}>{content}</button>;
  if (compact) trigger = <TooltipTrigger asChild>{trigger}</TooltipTrigger>;
  if (menu) trigger = <RowMenu label={name} trigger={trigger} defaultOpen={menuDefaultOpen}>{menu}</RowMenu>;
  return compact ? <TooltipProvider><Tooltip>{trigger}<TooltipContent side="right">{name}</TooltipContent></Tooltip></TooltipProvider> : trigger;
}

function RowMenu({ label, trigger, defaultOpen = false, children }: {
  label: string; trigger: ReactElement; defaultOpen?: boolean; children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const look = useContext(ChatSidebarLookContext);
  return <DropdownMenu open={open} onOpenChange={setOpen}>
    {/* On a narrow screen the menu overlaps its trigger. Finish the click before
        opening so its pointer-up cannot select the first item underneath. */}
    <DropdownMenuTrigger asChild
      onPointerDown={event => { if (event.button === 0 && !event.ctrlKey) event.preventDefault(); }}
      onClick={() => setOpen(!open)}>{trigger}</DropdownMenuTrigger>
    <DropdownMenuContent data-chat-look={look} side="right" align="start" alignOffset={-6} sideOffset={4} collisionPadding={8}
      className="tangle-sidebar-menu tangle-more-menu" aria-label={label}>{children}</DropdownMenuContent>
  </DropdownMenu>;
}

export interface ChatSidebarSectionProps {
  label: string;
  count: number;
  workingCount?: number;
  replyCount?: number;
  presentation?: "group" | "disclosure";
  children: ReactNode;
  /** Independent full-history link or action beside the disclosure. */
  action?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ChatSidebarSection({ label, workingCount = 0, replyCount = 0, children, action, presentation = "disclosure", open, defaultOpen = true, onOpenChange }: ChatSidebarSectionProps) {
  const id = useId();
  const [expanded, setExpanded] = useState(defaultOpen);
  const visible = open ?? expanded;
  const summarize = !visible && (replyCount > 0 || workingCount > 0);
  function toggle() {
    if (open === undefined) setExpanded(!visible);
    onOpenChange?.(!visible);
  }
  return (
    <section className="tangle-chat-section" aria-label={label}>
      <div className="tangle-chat-section-header">
        {presentation === "group" ? <h2 className="tangle-chat-group-heading">{label}</h2> : <button type="button" className="tangle-chat-row tangle-chat-section-trigger"
          aria-expanded={visible} aria-controls={id} aria-labelledby={`${id}-label`} aria-describedby={summarize ? `${id}-summary` : undefined} onClick={toggle}>
          <span className="tangle-chat-row-label" id={`${id}-label`}>{label}</span>
          {summarize && <span className="tangle-chat-section-summary" id={`${id}-summary`}>
            {replyCount > 0 && <span className="tangle-chat-row-status" data-kind="reply">{replyCount} {replyCount === 1 ? "needs" : "need"} you</span>}{" "}
            {workingCount > 0 && <span className="tangle-chat-row-status" data-kind="working"><WorkingSignal/>{workingCount} working</span>}
          </span>}
          {!visible && !summarize && <span aria-hidden="true" className="tangle-chat-row-status">Show</span>}
        </button>}
        {action}
      </div>
      <div id={id} hidden={presentation === "disclosure" && !visible}>{children}</div>
    </section>
  );
}

export type ChatSidebarEntry = ChatSidebarRowProps & { id: string; parentId?: string; action?: ReactNode };
export interface ChatSidebarProps {
  label: string;
  look?: ChatSidebarLook;
  header: ReactNode;
  account: ReactNode;
  sections: readonly {
    id: string;
    label: string;
    count: number;
    icon?: ReactNode;
    standalone?: boolean;
    presentation?: "group" | "disclosure";
    empty?: ReactNode;
    rows: readonly ChatSidebarEntry[];
    open: boolean;
    onOpenChange(open: boolean): void;
    action?: ReactNode;
  }[];
  children: ReactNode;
  collapsed: boolean;
  onCollapsedChange(value: boolean): void;
  phoneOpen: boolean;
  onPhoneOpenChange(value: boolean): void;
  phoneQuery?: string;
  phoneActions?: ReactNode;
  /** What waits in the drawer, on the button that opens it on a phone: the number, and in words for a screen reader, such as
   * "Messages: 2 new". Nothing is drawn at 0. */
  phoneWaiting?: { count: number; words: string };
  /** Adapter slot for existing routers with lazy or independently managed sections. */
  navigation?: (compact: boolean) => ReactNode;
  drawerPanel?: ReactNode;
  /** Disco's sidebar: one text size, larger icons, no scrollbar and no edge, with the page as one rounded sheet on the
   * same plane from 64rem up. Off by default while the other apps are compared. */
  framed?: boolean;
  /** The product's mark. A folded, framed sidebar has no header, so the mark stands on the button that opens it. */
  mark?: ReactNode;
  collapsible?: boolean;
  railClassName?: string;
  focusTone?: "brand" | "warm";
  statusStyle?: "spring" | "signal";
}

export function ChatSidebar({ label, header, account, sections, children, collapsed, onCollapsedChange,
  phoneOpen, onPhoneOpenChange, look = defaultLook, focusTone = "brand", statusStyle = "spring", phoneActions, phoneWaiting,
  navigation, drawerPanel, mark, framed = false, collapsible = true, railClassName, phoneQuery = "(max-width: 639px)" }: ChatSidebarProps) {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia?.(phoneQuery);
    media?.addEventListener("change", notify);
    return () => media?.removeEventListener("change", notify);
  }, [phoneQuery]);
  const phone = useSyncExternalStore(subscribe, () => !!window.matchMedia?.(phoneQuery).matches, () => false);
  const compact = !phone && collapsed;
  const standing = framed && compact ? mark : undefined;
  const waitingId = useId();
  const waiting = phoneWaiting && phoneWaiting.count > 0 ? phoneWaiting : undefined;
  const [flyout, setFlyout] = useState<string | null>(null);
  const destination = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const scroll = useRef({ expanded: 0, compact: 0 });
  const scrollMode = compact ? "compact" : "expanded";
  const restoreScroll = useCallback((element: HTMLElement | null) => {
    if (element) element.scrollTop = scroll.current[scrollMode];
  }, [scrollMode]);
  const accountSlot = (avatarOnly: boolean) => <ChatAccountCompactContext.Provider value={avatarOnly}>{account}</ChatAccountCompactContext.Provider>;
  function navigate(event: React.MouseEvent<HTMLElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!(event.target as Element).closest("a[href],.tangle-more-menu [role=menuitem]:not([aria-disabled=true]),button.tangle-chat-row:not(.tangle-chat-section-trigger):not([aria-haspopup]):not(:disabled)")) return;
    setFlyout(null);
    if (phone) {
      navigating.current = true;
      onPhoneOpenChange(false);
    }
  }
  const rail = <aside data-chat-look={look} aria-label={label} className={cn("tangle-chat-rail", railClassName)} data-compact={compact}
    data-framed={framed || undefined} data-focus-tone={focusTone} data-status-style={statusStyle} onClick={navigate}>
    <header>{!compact && header}{phone && <SheetClose asChild>
      <button ref={drawerClose} type="button" className="tangle-rail-button" aria-label="Close"><X size={18}/></button>
    </SheetClose>}{!phone && collapsible && <button type="button" className="tangle-rail-button" data-marked={Boolean(standing) || undefined}
      aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} onClick={() => onCollapsedChange(!collapsed)}>
      {standing && <span className="tangle-rail-mark" aria-hidden="true">{standing}</span>}<PanelLeft size={18}/></button>}</header>
    <nav ref={restoreScroll} onScroll={event => { scroll.current[scrollMode] = event.currentTarget.scrollTop; }} aria-label={label}>
      {navigation?.(compact)}
      {sections.map(({ id, rows, standalone, empty, icon, presentation, ...section }) => {
        const items = rows.map(({ id: rowId, parentId, action, ...row }) => (
          <div key={rowId} className="tangle-sidebar-entry" data-parent={parentId}>
            <ChatSidebarRow kind={standalone || row.agent ? "navigation" : "chat"} compact={standalone && compact} {...row}/>
            {action}
          </div>
        ));
        if (standalone) return <div key={id}>{items}</div>;
        return compact ? <Popover key={id} open={flyout === id} onOpenChange={open => setFlyout(open ? id : null)}>
          <TooltipProvider><Tooltip><TooltipTrigger asChild><PopoverTrigger asChild><button type="button" className="tangle-rail-button" aria-label={section.label}>{icon ?? rows[0]?.icon ?? <Folder size={18}/>}</button></PopoverTrigger></TooltipTrigger><TooltipContent side="right">{section.label}</TooltipContent></Tooltip></TooltipProvider>
          {/* Open clear of the rail's edge, not over it: 12 px of rail beside the button, then an 8 px gap. */}
          <PopoverContent data-chat-look={look} side="right" align="start" sideOffset={20} className="tangle-chat-flyout" data-status-style={statusStyle} data-focus-tone={focusTone}>
            <div className="tangle-chat-section-header"><h2 className="tangle-chat-group-heading">{section.label}</h2>{section.action}</div>{items.length ? items : empty}
          </PopoverContent>
        </Popover> : <ChatSidebarSection key={id} presentation={presentation}
          workingCount={rows.filter(row => row.status?.kind === "running").length}
          replyCount={rows.filter(row => row.status?.kind === "reply").length}
          {...section}>{items.length ? items : empty}</ChatSidebarSection>;
      })}
      {phone && drawerPanel}
    </nav>
    <footer>{accountSlot(compact)}</footer>
  </aside>;
  return <ChatSidebarLookContext.Provider value={look}><div className="tangle-chat-layout" data-phone={phone}
    data-framed={framed || undefined} data-rail={!framed || phone ? undefined : compact ? "folded" : "open"}>
    {phone ? <Sheet open={phoneOpen} onOpenChange={onPhoneOpenChange}>
      <div className="tangle-phone-rail-header" {...inertAttribute(phoneOpen)}><SheetTrigger asChild><button type="button" className="tangle-rail-button" aria-label="Open sidebar" aria-describedby={waiting && waitingId}><PanelLeft size={20}/>{waiting &&
        <b className="tangle-rail-count" aria-hidden="true">{waiting.count > 99 ? "99+" : waiting.count}</b>}</button></SheetTrigger>
        {/* There before the first thing waits, so a screen reader says the first one too. */}
        {phoneWaiting && <span id={waitingId} className="sr-only" aria-live="polite">{waiting?.words}</span>}{!phoneOpen && <>{header}{phoneActions}{accountSlot(true)}</>}</div>
      <SheetContent side="left" className="tangle-sidebar-drawer" aria-describedby={undefined} hideCloseButton
        onOpenAutoFocus={event => {
          if (!drawerClose.current) return;
          event.preventDefault();
          drawerClose.current.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={event => {
          if (!navigating.current) return;
          navigating.current = false;
          event.preventDefault();
          const target = destination.current?.querySelector<HTMLElement>("h1,h2,[role=heading]") ?? destination.current;
          if (target) { target.tabIndex = -1; target.focus(); }
        }}>
        <SheetTitle className="sr-only">{label}</SheetTitle>{rail}
      </SheetContent>
    </Sheet> : rail}
    <div className="tangle-sidebar-destination" ref={destination} {...inertAttribute(phone && phoneOpen)}>{children}</div>
  </div></ChatSidebarLookContext.Provider>;
}
