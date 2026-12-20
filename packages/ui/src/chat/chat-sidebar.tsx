"use client";

import { ChevronRight, Folder, LoaderCircle, PanelLeft, X } from "lucide-react";
import { cloneElement, useRef, useCallback, useSyncExternalStore, useId, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { Popover, PopoverTrigger, PopoverContent } from "../primitives/popover";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { ChatAccountCompactContext } from "./chat-account-menu";
import { ProductMark } from "../primitives/product-mark";
import { inertAttribute } from "../lib/inert-attribute";
import { cn } from "../lib/utils";

export type ChatSidebarStatus =
  | { kind: "running" | "reply" }
  | { kind: "scheduled" | "finished" | "failed"; text: string }
  | { kind: "time"; text: string }
  | { kind: "progress"; value: number };

function RowStatus({ status }: { status: ChatSidebarStatus }) {
  switch (status.kind) {
    case "running":
      return <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /><span className="tangle-running-label sr-only">Running</span></>;
    case "reply":
      return "Reply";
    case "scheduled":
    case "finished":
    case "failed":
    case "time":
      return status.text;
    case "progress":
      return <progress aria-label="Progress" max={100} value={status.value} />;
  }
}

export type ChatSidebarRowProps = {
  label: string;
  icon?: ReactNode;
  compact?: boolean;
  detail?: ReactNode;
  trailing?: ReactNode;
  /** Agent ID for a destination belonging to a coding agent. */
  agent?: string;
  /** Warm selection is the shell default; neutral suits dense navigation. */
  selectionTone?: "warm" | "neutral";
  selected?: boolean;
  status?: ChatSidebarStatus;
  className?: string;
} & (
  | ({ link?: never } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">)
  | { link: ReactElement<{ className?: string; children?: ReactNode; "aria-current"?: "page" }> }
);

export function ChatSidebarRow({ label, icon, agent, detail, trailing, compact, selectionTone = "warm", selected, status, className, link, ...props }: ChatSidebarRowProps) {
  const content = (
    <>
      <span className="tangle-chat-row-icon" aria-hidden="true">{icon ?? (agent && <ProductMark name={agent} size={18} />)}</span>
      <span className="tangle-chat-row-label">{label}{detail && <small className="tangle-chat-row-detail">{detail}</small>}</span>
      {trailing && <span className="tangle-chat-row-status">{trailing}</span>}
      {status && <span className="tangle-chat-row-status" data-kind={status.kind}><RowStatus status={status} /></span>}
    </>
  );
  const rowProps = {
    className: cn("tangle-chat-row", link?.props.className, className),
    "data-selection-tone": selectionTone,
    "data-compact-row": compact,
    "data-detail": detail ? true : undefined,
    "aria-current": selected ? "page" as const : link?.props["aria-current"],
  };
  return link
    ? cloneElement(link, rowProps, content)
    : <button type="button" {...rowProps} {...props}>{content}</button>;
}

export interface ChatSidebarSectionProps {
  label: string;
  count: number;
  children: ReactNode;
  /** Independent full-history link or action beside the disclosure. */
  action?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ChatSidebarSection({ label, count, children, action, open, defaultOpen = true, onOpenChange }: ChatSidebarSectionProps) {
  const id = useId();
  const [expanded, setExpanded] = useState(defaultOpen);
  const visible = open ?? expanded;
  function toggle() {
    if (open === undefined) setExpanded(!visible);
    onOpenChange?.(!visible);
  }
  return (
    <div className="tangle-chat-section">
      <div className="tangle-chat-section-header">
        <button type="button" className="tangle-chat-row tangle-chat-section-trigger" aria-expanded={visible} aria-controls={id} onClick={toggle}>
          <span className="tangle-chat-section-title"><span className="tangle-chat-row-label">{label}</span><ChevronRight aria-hidden="true" size={14} /></span>
          <span className="tangle-chat-row-status">{count}</span>
        </button>
        {action}
      </div>
      <div id={id} hidden={!visible}>{children}</div>
    </div>
  );
}

export type ChatSidebarEntry = ChatSidebarRowProps & { id: string; parentId?: string; action?: ReactNode };
export interface ChatSidebarProps {
  label: string;
  header: ReactNode;
  account: ReactNode;
  sections: readonly {
    id: string;
    label: string;
    count: number;
    icon?: ReactNode;
    standalone?: boolean;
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
  /** Adapter slot for existing routers with lazy or independently managed sections. */
  navigation?: (compact: boolean) => ReactNode;
  drawerPanel?: ReactNode;
  collapsible?: boolean;
  railClassName?: string;
  focusTone?: "brand" | "warm";
  statusStyle?: "spring" | "signal";
}

export function ChatSidebar({ label, header, account, sections, children, collapsed, onCollapsedChange,
  phoneOpen, onPhoneOpenChange, focusTone = "brand", statusStyle = "spring", phoneActions,
  navigation, drawerPanel, collapsible = true, railClassName, phoneQuery = "(max-width: 639px)" }: ChatSidebarProps) {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia?.(phoneQuery);
    media?.addEventListener("change", notify);
    return () => media?.removeEventListener("change", notify);
  }, [phoneQuery]);
  const phone = useSyncExternalStore(subscribe, () => !!window.matchMedia?.(phoneQuery).matches, () => false);
  const compact = !phone && collapsed;
  const [flyout, setFlyout] = useState<string | null>(null);
  const destination = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const drawerClose = useRef<HTMLButtonElement>(null);
  const scroll = useRef({ expanded: 0, compact: 0 });
  const scrollMode = compact ? "compact" : "expanded";
  const restoreScroll = useCallback((element: HTMLElement | null) => {
    if (element) element.scrollTop = scroll.current[scrollMode];
  }, [scrollMode]);
  const accountSlot = <ChatAccountCompactContext.Provider value={compact || phone}>{account}</ChatAccountCompactContext.Provider>;
  function navigate(event: React.MouseEvent<HTMLElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (!(event.target as Element).closest("a[href],button.tangle-chat-row:not(.tangle-chat-section-trigger):not(:disabled)")) return;
    setFlyout(null);
    if (phone) {
      navigating.current = true;
      onPhoneOpenChange(false);
    }
  }
  const rail = <aside aria-label={label} className={cn("tangle-chat-rail", railClassName)} data-compact={compact}
    data-focus-tone={focusTone} data-status-style={statusStyle} onClick={navigate}>
    <header>{!compact && header}{phone && <SheetClose asChild>
      <button ref={drawerClose} type="button" className="tangle-rail-button" aria-label="Close"><X size={18}/></button>
    </SheetClose>}{!phone && collapsible && <button type="button" className="tangle-rail-button"
      aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} onClick={() => onCollapsedChange(!collapsed)}><PanelLeft size={18}/></button>}</header>
    <nav ref={restoreScroll} onScroll={event => { scroll.current[scrollMode] = event.currentTarget.scrollTop; }} aria-label={label}>
      {navigation?.(compact)}
      {sections.map(({ id, rows, standalone, empty, icon, ...section }) => {
        const items = rows.map(({ id: rowId, parentId, action, ...row }) => <div key={rowId} className="tangle-sidebar-entry" data-child={parentId ? true : undefined}><ChatSidebarRow {...row}/>{action}</div>);
        if (standalone) return <div key={id} data-icon-rows={compact}>{items}</div>;
        return compact ? <Popover key={id} open={flyout === id} onOpenChange={open => setFlyout(open ? id : null)}>
          <PopoverTrigger asChild><button type="button" className="tangle-rail-button" aria-label={section.label} title={section.label}>{icon ?? rows[0]?.icon ?? <Folder size={18}/>}</button></PopoverTrigger>
          <PopoverContent side="right" align="start" data-status-style={statusStyle} data-focus-tone={focusTone}>
            <div className="tangle-chat-section-header"><strong>{section.label}</strong>{section.action}</div>{items.length ? items : empty}
          </PopoverContent>
        </Popover> : <ChatSidebarSection key={id} {...section}>{items.length ? items : empty}</ChatSidebarSection>;
      })}
      {phone && drawerPanel}
    </nav>
    <footer>{accountSlot}</footer>
  </aside>;
  return <div className="tangle-chat-layout" data-phone={phone}>
    {phone ? <Sheet open={phoneOpen} onOpenChange={onPhoneOpenChange}>
      <div className="tangle-phone-rail-header" {...inertAttribute(phoneOpen)}><SheetTrigger asChild><button type="button" className="tangle-rail-button" aria-label="Open sidebar"><PanelLeft size={20}/></button></SheetTrigger>{!phoneOpen && <>{header}{phoneActions}{accountSlot}</>}</div>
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
  </div>;
}
