"use client";

import { ChevronRight, LoaderCircle } from "lucide-react";
import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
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

export interface ChatSidebarRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  status?: ChatSidebarStatus;
}

export function ChatSidebarRow({ label, icon, selected, status, className, ...props }: ChatSidebarRowProps) {
  return (
    <button type="button" aria-current={selected ? "page" : undefined} className={cn("tangle-chat-row", className)} {...props}>
      <span className="tangle-chat-row-icon" aria-hidden="true">{icon}</span>
      <span className="tangle-chat-row-label">{label}</span>
      {status && <span className="tangle-chat-row-status" data-kind={status.kind}><RowStatus status={status} /></span>}
    </button>
  );
}

export interface ChatSidebarSectionProps {
  label: string;
  count: number;
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ChatSidebarSection({ label, count, children, open, defaultOpen = true, onOpenChange }: ChatSidebarSectionProps) {
  const id = useId();
  const [expanded, setExpanded] = useState(defaultOpen);
  const visible = open ?? expanded;
  function toggle() {
    if (open === undefined) setExpanded(!visible);
    onOpenChange?.(!visible);
  }
  return (
    <div className="tangle-chat-section">
      <button type="button" className="tangle-chat-row tangle-chat-section-trigger" aria-expanded={visible} aria-controls={id} onClick={toggle}>
        <span className="tangle-chat-section-title"><span className="tangle-chat-row-label">{label}</span><ChevronRight aria-hidden="true" size={14} /></span>
        <span className="tangle-chat-row-status">{count}</span>
      </button>
      <div id={id} hidden={!visible}>{children}</div>
    </div>
  );
}
