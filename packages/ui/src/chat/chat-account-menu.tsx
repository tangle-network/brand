"use client";

import { ChevronsUpDown, Monitor, Moon, Sun, Wallet } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "../primitives/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { Progress } from "../primitives/progress";

const appearances = [
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "light", label: "Light", Icon: Sun },
  { value: "system", label: "Match system", Icon: Monitor },
] as const;
type Appearance = (typeof appearances)[number]["value"];

/** Responsive hosts supply a default for nested account adapters. */
export const ChatAccountCompactContext = React.createContext(false);

export interface ChatAccountMenuProps {
  name: string;
  initials: string;
  imageSrc?: string;
  plan?: string;
  /** App-formatted currency keeps the amount meaningful to the signed-in account. */
  balance?: { amount: string; detail: string; summary: string; percent?: number };
  appearance?: { value: Appearance; modes?: readonly Appearance[]; onChange: (value: Appearance) => void };
  /** Profile, settings, and other product-owned menu items. */
  children?: React.ReactNode;
  /** Help and session actions following the theme choices. */
  footer?: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
  /** Avatar-only trigger for a phone header or collapsed rail. */
  compact?: boolean;
}

export function ChatAccountMenu({
  name, initials, imageSrc, plan, balance, appearance, children, footer, className, defaultOpen, compact: compactProp,
}: ChatAccountMenuProps) {
  const compactLayout = React.useContext(ChatAccountCompactContext);
  const compact = compactProp ?? compactLayout;
  const summaryId = React.useId();
  const modes = appearances.filter(({ value }) => appearance?.modes?.includes(value) ?? true);
  const avatar = (
    <Avatar aria-hidden="true" className="size-7 rounded-[9px]">
      {imageSrc && <AvatarImage src={imageSrc} alt="" />}
      <AvatarFallback className="rounded-[9px] bg-[image:var(--accent-gradient-strong)] text-xs font-semibold text-white">{initials}</AvatarFallback>
    </Avatar>
  );
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Account for ${name}`} aria-describedby={balance ? summaryId : undefined} className={cn(
          "flex h-14 w-full items-center gap-1.5 rounded-xl pr-3 pl-2.5 text-start text-[color:var(--chat-ink)]",
          "hover:bg-[var(--chat-row-hover)] data-[state=open]:bg-[var(--chat-row-selected)]",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-focus)]",
          compact && "size-10 justify-center p-0",
          className,
        )}>
          {avatar}
          {compact && balance && <span id={summaryId} className="sr-only">{balance.summary}</span>}
          {!compact && <>
            <span className="flex min-w-0 flex-col leading-[18px]">
              <span className="truncate text-[15px] font-semibold">{name}</span>
              {balance && <span id={summaryId} className="truncate font-mono text-[13px] text-[color:var(--chat-muted)]">{balance.summary}</span>}
            </span>
            <ChevronsUpDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-[color:var(--chat-muted)]" />
          </>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={`Account for ${name}`} side="top" align="start" sideOffset={8} collisionPadding={8} className="w-[300px]">
        <DropdownMenuLabel className="flex items-center gap-3 py-2.5">
          {avatar}
          <span className="flex min-w-0 flex-col leading-5">
            <span className="truncate text-base font-semibold">{name}</span>
            {plan && <span className="truncate text-sm font-normal text-[color:var(--chat-muted)]">{plan}</span>}
          </span>
        </DropdownMenuLabel>
        {balance && (
          <div className="mb-1.5 flex items-start gap-3 rounded-xl bg-[var(--chat-menu-nested)] px-3 pt-3 pb-3.5">
            <Wallet aria-hidden="true" className="mt-1.5 size-[18px] shrink-0 text-[color:var(--chat-secondary)]" />
            <div className="min-w-0 flex-1">
              <span className="text-[28px] leading-8 font-bold tracking-tight tabular-nums">{balance.amount}</span>
              <span className="ml-1.5 text-sm text-[color:var(--chat-secondary)]">{balance.detail}</span>
              {balance.percent !== undefined && (
                <Progress value={balance.percent} aria-label="Remaining balance" className="mt-2.5 h-1.5 max-w-[200px] bg-[var(--chat-chip)] [&>div]:bg-[var(--chat-gold)]" />
              )}
            </div>
          </div>
        )}
        {children}
        {appearance && modes.length > 0 && (
          <div className="flex items-center gap-3 px-3 py-0.5 text-[15px]">
            <Sun aria-hidden="true" className="size-[18px]" />Theme
            <DropdownMenuRadioGroup aria-label="Theme" className="ml-auto flex gap-0.5 rounded-xl bg-[var(--chat-menu-nested)] p-0.5" value={appearance.value}>
              {modes.map(({ value, label, Icon }) => (
                <DropdownMenuRadioItem key={value} value={value} textValue={label} aria-label={label} title={label} showIndicator={false}
                  onSelect={event => { event.preventDefault(); appearance.onChange(value); }}
                  className="size-10 justify-center p-0 data-[state=checked]:bg-[var(--chat-chip)]">
                  <Icon aria-hidden="true" className="size-4" />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </div>
        )}
        {footer && <div className="mt-2">{footer}</div>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
