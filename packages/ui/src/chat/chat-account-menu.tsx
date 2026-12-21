"use client";

import { defaultLook, workspaceLooks, type WorkspaceLook } from "@tangle-network/brand";
import type { AccountAppearance } from "../primitives/theme-toggle";
import { ChevronsUpDown, Monitor, Moon, Palette, Sun, Wallet } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "../primitives/avatar";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuTrigger, DropdownMenuItem, DropdownMenuSub,
  DropdownMenuSubTrigger, DropdownMenuPortal, DropdownMenuSubContent,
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

type AccountAction = {
  label: string;
  icon?: React.ReactNode;
  detail?: React.ReactNode;
  href?: string;
  onSelect?: () => void;
};

type AccountItem = AccountAction & { items?: readonly AccountAction[] };

function accountAction({ label, icon, detail, href, onSelect }: AccountAction) {
  const content = <>{icon}{label}{detail && <span className="truncate text-[color:var(--chat-muted)]">{detail}</span>}</>;
  return <DropdownMenuItem key={label} asChild={!!href} onSelect={onSelect}>
    {href ? <a href={href}>{content}</a> : content}
  </DropdownMenuItem>;
}

function accountItem(item: AccountItem, look: ChatSidebarLook) {
  if (!item.items) return accountAction(item);
  if (!item.items.length) return null;
  return <DropdownMenuSub key={item.label}>
    <DropdownMenuSubTrigger>{item.icon}{item.label}</DropdownMenuSubTrigger>
    <DropdownMenuPortal><DropdownMenuSubContent data-chat-look={look} className="tangle-sidebar-menu" collisionPadding={8}>
      {item.items.map(accountAction)}
    </DropdownMenuSubContent></DropdownMenuPortal>
  </DropdownMenuSub>;
}

export type ChatSidebarLook = WorkspaceLook;
export const ChatSidebarLookContext = React.createContext<ChatSidebarLook>(defaultLook);

export interface ChatAccountMenuProps {
  look?: ChatSidebarLook;
  name: string;
  initials: string;
  imageSrc?: string;
  plan?: string;
  /** App-formatted currency keeps the amount meaningful to the signed-in account. */
  balance?: { amount: string; detail: string; summary: string; percent?: number };
  appearance?: AccountAppearance | { value: Appearance; modes?: readonly Appearance[]; onChange: (value: Appearance) => void };
  /** Profile, settings, and other product-owned menu items. */
  items?: readonly AccountItem[];
  children?: React.ReactNode;
  /** Help and session actions following the theme choices. */
  footerItems?: readonly AccountItem[];
  footer?: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
  /** Avatar-only trigger for a phone header or collapsed rail. */
  compact?: boolean;
}

/** Shared account-menu choices. A controlled mode-only adapter remains supported. */
export function AccountThemeSwitcher({ appearance }: { appearance: NonNullable<ChatAccountMenuProps["appearance"]> }) {
  const personal = "look" in appearance;
  const value = personal ? appearance.mode : appearance.value;
  const onChange = personal ? appearance.setMode : appearance.onChange;
  const modes = appearances.filter(({ value }) => personal || (appearance.modes?.includes(value) ?? true));
  return <>
    {personal && <DropdownMenuSub>
      <DropdownMenuSubTrigger><Palette aria-hidden="true" className="size-[18px]" />Look<span className="ml-auto capitalize text-[color:var(--chat-muted)]">{appearance.look}</span></DropdownMenuSubTrigger>
      <DropdownMenuPortal><DropdownMenuSubContent data-chat-look={appearance.look} aria-label="Look" className="tangle-sidebar-menu" collisionPadding={8}>
        <DropdownMenuRadioGroup value={appearance.look}>
          {workspaceLooks.map(look => <DropdownMenuRadioItem key={look} value={look}
            onSelect={event => { event.preventDefault(); appearance.setLook(look); }}>
            {look[0]!.toUpperCase() + look.slice(1)}
          </DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent></DropdownMenuPortal>
    </DropdownMenuSub>}
    {modes.length > 0 && <div className="flex min-h-12 items-center gap-3 px-3 py-0.5 text-[length:var(--type-secondary,15px)]">
      <Sun aria-hidden="true" className="size-[18px]" />{personal ? "Mode" : "Theme"}
      <DropdownMenuRadioGroup aria-label={personal ? "Mode" : "Theme"} className="ml-auto flex gap-0.5 rounded-xl bg-[var(--chat-menu-nested)] p-0.5" value={value}>
        {modes.map(({ value, label, Icon }) => (
          <DropdownMenuRadioItem key={value} value={value} textValue={label} aria-label={label} title={label} showIndicator={false}
            onSelect={event => { event.preventDefault(); onChange(value); }}
            className="size-10 justify-center p-0 text-[color:var(--chat-muted)]">
            <Icon aria-hidden="true" className="size-4" />
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </div>}
  </>;
}

export function ChatAccountMenu({
  name, initials, imageSrc, plan, balance, appearance, look: ownLook, items, children, footerItems, footer, className, defaultOpen, compact: compactProp,
}: ChatAccountMenuProps) {
  const sidebarLook = React.useContext(ChatSidebarLookContext);
  const look = ownLook ?? (appearance && "look" in appearance ? appearance.look : sidebarLook);
  const compactLayout = React.useContext(ChatAccountCompactContext);
  const compact = compactProp ?? compactLayout;
  const summaryId = React.useId();
  const avatar = (
    <Avatar aria-hidden="true" className="size-7 rounded-[9px]">
      {imageSrc && <AvatarImage src={imageSrc} alt="" />}
      <AvatarFallback className="rounded-[9px] bg-[image:var(--chat-avatar-fill)] text-xs font-[650] text-[color:var(--on-media)]">{initials}</AvatarFallback>
    </Avatar>
  );
  return (
    <DropdownMenu defaultOpen={defaultOpen}>
      <DropdownMenuTrigger asChild>
        <button type="button" data-chat-look={look} aria-label={`Account for ${name}`} aria-describedby={balance ? summaryId : undefined} className={cn(
          "tangle-account-trigger flex h-14 w-full items-center gap-1.5 rounded-xl pr-3 pl-2.5 text-start text-[color:var(--chat-ink)]",
          "hover:bg-[var(--chat-row-hover)] data-[state=open]:bg-[var(--chat-row-selected)]",
          "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[var(--chat-focus)]",
          compact && "size-10 justify-center p-0",
          className,
        )}>
          {avatar}
          {compact && balance && <span id={summaryId} className="sr-only">{balance.summary}</span>}
          {!compact && <>
            <span className="flex min-w-0 flex-col leading-[calc(18px*var(--sheet-type,1))]">
              <span className="truncate text-[length:var(--type-secondary,15px)] font-[550]">{name}</span>
              {balance && <span id={summaryId} className="truncate font-mono text-[length:calc(13px*var(--sheet-type,1))] text-[color:var(--chat-muted)]">{balance.summary}</span>}
            </span>
            <ChevronsUpDown aria-hidden="true" className="ml-auto size-4 shrink-0 text-[color:var(--chat-muted)]" />
          </>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent data-chat-look={look} aria-label={`Account for ${name}`} side="top" align="start" sideOffset={8} collisionPadding={8} className="tangle-sidebar-menu w-[300px]">
        <DropdownMenuLabel className="flex items-center gap-3 py-2.5 pl-3.5">
          {avatar}
          <span className="flex min-w-0 flex-col leading-5">
            <span className="truncate text-base font-[650]">{name}</span>
            {plan && <span className="truncate text-sm font-normal text-[color:var(--chat-muted)]">{plan}</span>}
          </span>
        </DropdownMenuLabel>
        {balance && (
          <div className="tangle-account-balance mt-0.5 mb-1.5 flex items-start gap-3 rounded-xl bg-[var(--chat-menu-nested)] pt-3 pr-3.5 pb-3.5 pl-3">
            <Wallet aria-hidden="true" className="mt-1.5 size-[18px] shrink-0 text-[color:var(--chat-secondary)]" />
            <div className="min-w-0 flex-1">
              <span className="text-[length:calc(28px*var(--sheet-type,1))] leading-8 font-bold tracking-[-.02em] tabular-nums">{balance.amount}</span>
              <span className="ml-1.5 text-sm font-medium text-[color:var(--chat-secondary)]">{balance.detail}</span>
              {balance.percent !== undefined && (
                <Progress value={balance.percent} aria-label="Remaining balance" className="mt-2.5 h-1.5 max-w-[200px] bg-[var(--chat-chip)] [&>div]:rounded-full [&>div]:bg-[var(--chat-activity)]" />
              )}
            </div>
          </div>
        )}
        {items?.map(item => accountItem(item, look))}
        {children}
        {appearance && <AccountThemeSwitcher appearance={appearance}/>}
        {(!!footerItems?.length || footer) && <div className="mt-2">{footerItems?.map(item => accountItem(item, look))}{footer}</div>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
