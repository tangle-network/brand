"use client";

import { ChevronRight, LoaderCircle } from "lucide-react";
import { cloneElement, useId, useState, type ButtonHTMLAttributes, type ReactElement, type ReactNode } from "react";
import { ProductMark } from "../primitives/product-mark";
import { cn } from "../lib/utils";

export type ChatSidebarStatus =
  | { kind: "running" | "reply" }
  | { kind: "time"; text: string }
  | { kind: "progress"; value: number };

function RowStatus({ status }: { status: ChatSidebarStatus }) {
  switch (status.kind) {
    case "running":
      return <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /><span className="sr-only">Running</span></>;
    case "reply":
      return "Reply";
    case "time":
      return status.text;
    case "progress":
      return <progress aria-label="Progress" max={100} value={status.value} />;
  }
}

export type ChatSidebarRowProps = {
  label: string;
  icon?: ReactNode;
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

export function ChatSidebarRow({ label, icon, agent, selectionTone = "warm", selected, status, className, link, ...props }: ChatSidebarRowProps) {
  const content = (
    <>
      <span className="tangle-chat-row-icon" aria-hidden="true">{icon ?? (agent && <ProductMark name={agent} size={18} />)}</span>
      <span className="tangle-chat-row-label">{label}</span>
      {status && <span className="tangle-chat-row-status" data-kind={status.kind}><RowStatus status={status} /></span>}
    </>
  );
  const rowProps = {
    className: cn("tangle-chat-row", link?.props.className, className),
    "data-selection-tone": selectionTone,
    "aria-current": selected ? "page" as const : undefined,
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
