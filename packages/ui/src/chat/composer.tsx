"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, ComponentProps, MouseEvent, ReactNode } from "react";
import { ArrowUp, Check, ChevronDown, ChevronRight, Clock, FileText, Plus, Search, X } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuDetail, DropdownMenuItem, DropdownMenuPortal,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { ProductMark, modelMaker, productMarkId, productMarkLabel } from "../primitives/product-mark";
import { Textarea } from "../primitives/input";
import { usePhone } from "../hooks/use-phone";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { SegmentedControl } from "../primitives/segmented-control";
import { Switch } from "../primitives/switch";
import { Wire } from "../story/run/wire";
import { inertAttribute } from "./inert-attribute";
import type { HarnessType } from "@tangle-network/agent-interface/harness";
import { type ThinkingModel, ThinkingMeter, ThinkingScale, useThinking } from "./thinking";

// The pointer press is CSS-driven. Start the release at activation, including keyboard activation.
function popControl(event: MouseEvent<HTMLElement>) {
  const button = (event.target as Element).closest<HTMLElement>('button, [role^="menuitem"], [role="slider"]');
  if (!button || !event.currentTarget.contains(button) || !button.animate ||
      button.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const previous = button.getAnimations().find(animation => animation.id === "composer-release");
  previous?.cancel();
  const spring = getComputedStyle(button).getPropertyValue("--composer-spring").trim();
  button.animate([{ scale: ".96", easing: "ease-out" }, { scale: "1.06", offset: 180 / 420, easing: spring }, { scale: "1" }],
    { duration: 420, id: "composer-release" });
}

export interface ComposerAttachAction {
  id: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  shortcut?: string;
  onSelect: () => void;
  disabled?: boolean;
}

/** Use the same application command for a shortcut and its menu item. */
export function ComposerAttachMenu({ actions, recent, label = "Add to chat" }: {
  label?: string;
  actions: readonly ComposerAttachAction[];
  recent?: readonly ComposerAttachAction[];
}) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-plus" aria-label={label}><Plus size={20} /></button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" collisionPadding={8} aria-label={label} className="tc-attach-menu" onClickCapture={popControl}>
      {actions.map(action => <DropdownMenuItem key={action.id} disabled={action.disabled} onSelect={action.onSelect}>
        {action.icon}{action.label}
        {action.description && <DropdownMenuDetail>{action.description}</DropdownMenuDetail>}
        {action.shortcut && <DropdownMenuShortcut>{action.shortcut}</DropdownMenuShortcut>}
      </DropdownMenuItem>)}
      {recent && recent.length > 0 && <div role="group" aria-label="Recent files" className="tc-tickets">
        {recent.map(file => <DropdownMenuItem key={file.id} disabled={file.disabled} onSelect={file.onSelect} className="tc-ticket">
          <b>{file.label}</b>{file.description && <small>{file.description}</small>}
        </DropdownMenuItem>)}
      </div>}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export interface ComposerChoice {
  /** Maker ID for a model whose catalog key or display name is ambiguous. */
  provider?: string;
  /** Catalog product for a separately named agent record. */
  productId?: string;
  makerLabel?: string;
  price?: string;
  /** Host-formatted leaving date, e.g. "23 Dec". */
  leaving?: string;
  value: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  disabled?: boolean;
}

function choiceMark(choice: ComposerChoice, kind: "agent" | "model", size = 18) {
  const name = kind === "agent"
    ? choice.label
    : choice.provider ?? productMarkId(modelMaker(choice.value)) ?? modelMaker(choice.label);
  return <span className="tc-choice-mark" aria-hidden="true">{choice.icon ?? <ProductMark name={name} seed={kind === "agent" ? choice.value : undefined} productId={choice.productId} size={size} decorative />}</span>;
}

export interface ComposerModelPickerProps {
  value: string;
  options: readonly ComposerChoice[];
  olderModels?: readonly ComposerChoice[];
  onChange: (id: string) => void;
  /** Heads the list: what a choice does beyond the change itself, such as "Another agent starts a new chat". */
  note?: string;
}

/** The coding agents that can run this model. */
export interface ComposerHarnessPickerProps extends ComposerModelPickerProps {
  /** Why the agent cannot change here. The row stays, without its menu. */
  lockReason?: string;
}

/** A way of working that one coding agent has beside its thinking levels, such as Codex's Persistent. */
export interface ComposerMode {
  id: string;
  label: string;
  description: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** The agent that has the mode, when it is not the one running: choosing the mode goes there. */
  agent?: ComposerChoice;
  /** The agent sets its own thinking while this is on. */
  setsThinking?: boolean;
}

/** Every mark in the settings and their lists has this size, whichever product it belongs to. */
const MARK = 24;

export function ComposerModelPicker(props: ComposerModelPickerProps) {
  return <ChoiceMenu {...props} kind="model" />;
}

function ChoiceMenu({ value, options, olderModels = [], onChange, kind, note, lockReason }: ComposerHarnessPickerProps & { kind: "model" | "harness" }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  // A choice elsewhere, such as a mode another agent has, can change this row. It lights once, so the change is seen.
  const [shown, setShown] = useState({ value, moves: 0 });
  if (shown.value !== value) setShown({ value, moves: shown.moves + 1 });
  const noteId = useId();
  const olderTrigger = useRef<HTMLDivElement>(null);
  const [olderOffset, setOlderOffset] = useState(0);
  const model = kind === "model";
  const searchable = model || options.length > 8;
  const selected = [...options, ...olderModels].find(option => option.value === value);
  const match = (option: ComposerChoice) => [option.label, option.value, option.provider, option.makerLabel].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const searching = query.trim() !== "";
  // A search answers in one list, with what can run first; only browsing keeps the rest behind a submenu.
  const current = searching
    ? [...options, ...olderModels].filter(match).sort((a, b) => Number(!!a.disabled) - Number(!!b.disabled))
    : options;
  const older = searching ? [] : olderModels;
  const choices = (items: readonly ComposerChoice[]) => <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
    {items.map(option => <DropdownMenuRadioItem key={option.value} className="tc-option" value={option.value} disabled={option.disabled}
      showIndicator={false} textValue={option.label}>
      {choiceMark(option, model ? "model" : "agent", MARK)}
      <span className="tc-option-title">{option.label}{(option.leaving || option.description) &&
        <small>{option.leaving ? `Leaving ${option.leaving}` : option.description}</small>}</span>
      <span className="tc-price">{option.price}</span>
      <span className="tc-check">{value === option.value && <Check size={16} aria-hidden />}</span>
    </DropdownMenuRadioItem>)}
  </DropdownMenuRadioGroup>;
  const row = <>
    {selected && choiceMark(selected, model ? "model" : "agent", MARK)}
    <span className="tc-row-name">{selected?.label ?? (model ? "Choose a model" : "Choose an agent")}</span>
    {model && selected && <small>{productMarkLabel(selected.makerLabel ?? selected.provider ?? modelMaker(selected.value))}</small>}
  </>;
  const name = model ? `Model ${selected?.label ?? "selection"}` : `Runs on ${selected?.label ?? "choose harness"}`;
  if (lockReason !== undefined) return <div className="tc-model" data-locked>{row}<small className="tc-row-note">{lockReason}</small></div>;
  return <DropdownMenu modal={false} dir="rtl" onOpenChange={open => { if (!open) setQuery(""); }}>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-model"
        aria-label={name}>
        {shown.moves > 0 && <i key={shown.moves} className="tc-moved" aria-hidden />}{row}<ChevronRight size={16} aria-hidden />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" aria-label={model ? "Models" : name} aria-describedby={note ? noteId : undefined} collisionPadding={8} className="tc-model-menu" onClickCapture={popControl}
      onFocus={event => { if (searchable && event.target === event.currentTarget) input.current?.focus(); }}>
      {searchable && <label className="tc-model-search"><Search size={16} aria-hidden /><input autoFocus ref={input} aria-label={model ? "Find a model" : "Find an agent"}
        placeholder={model ? "Find a model" : "Find an agent"} value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            event.currentTarget.closest('[role="menu"]')?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')?.focus();
          }
          if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation();
        }} /></label>}
      {note && <div className="tc-menu-note" id={noteId}>{note}</div>}
      {choices(current)}
      {!current.length && !older.length && <div className="tc-no-choices">No matches</div>}
      {older.length > 0 && <DropdownMenuSub onOpenChange={open => {
        const trigger = olderTrigger.current;
        const menu = trigger?.closest<HTMLElement>('[role="menu"]');
        if (open && trigger && menu) setOlderOffset(menu.scrollTop - trigger.offsetTop);
      }}>
        <DropdownMenuSubTrigger ref={olderTrigger} className="tc-older-trigger"><Clock size={16} />More models</DropdownMenuSubTrigger>
        <DropdownMenuPortal><DropdownMenuSubContent collisionPadding={8} sideOffset={8} alignOffset={olderOffset} onClickCapture={popControl} className="tc-model-menu tc-older-menu" aria-label="More models">
          {choices(older)}
        </DropdownMenuSubContent></DropdownMenuPortal>
      </DropdownMenuSub>}
    </DropdownMenuContent>
  </DropdownMenu>;
}

const legacyStops = ["off", "low", "medium", "high", "xhigh"] as const;
/** @deprecated Pass `thinking`, which names the levels the agent and model take. */
export const composerEffortLabels = ["Off", "Low", "Medium", "High", "Extra high"] as const;
/** @deprecated Pass `thinking`. */
export type ComposerEffort = 0 | 1 | 2 | 3 | 4;

export interface ComposerThinking {
  /** The levels to offer, in order: `thinkingStops({ harness, model })`, with "auto" first if the host can send no level. */
  stops: readonly string[];
  /** The agent that runs the turn and its model. They name the levels and say why a wish does not run. */
  harness?: HarnessType;
  harnessLabel?: string;
  model?: ThinkingModel | null;
  order?: readonly string[];
  /** The level the host sends now. A saved level that arrives later becomes the wish. */
  value?: string;
  wish?: string;
  defaultWish?: string;
  onWishChange?: (wish: string) => void;
  /** Reports the effective ID, including automatic changes and a model without thinking. */
  onChange?: (stop: string | undefined) => void;
}

export interface ComposerControlsProps {
  agent?: ComposerChoice | null;
  modelLabel: string;
  modelProvider?: string;
  /** Retained for existing callers. Both layouts use the shared settings control. */
  layout?: "strip" | "grouped";
  settingsSummary?: ReactNode;
  /** @deprecated A host's own control in the place of `thinking`, or null for none. */
  effortPicker?: ReactNode;
  /** @deprecated The name shown beside `effortPicker`. */
  effortLabel?: string;
  /** @deprecated Pass `thinking`. */
  effort?: ComposerEffort;
  /** @deprecated Pass `thinking`. */
  onEffortChange?: (value: ComposerEffort) => void;
  /** The levels this agent and model take. The control says what runs when a wish is not one of them. */
  thinking?: ComposerThinking;
  agentPicker?: ReactNode;
  modelPicker: ReactNode;
  harness?: ComposerHarnessPickerProps;
  /** @deprecated Pass `harness`, which draws the agent in the same row as the model. */
  runsOnPicker?: ReactNode;
  /** Ways of working beside the thinking levels. One that another agent has names that agent. */
  modes?: readonly ComposerMode[];
  estimate?: ReactNode;
}

export function ComposerAgentTiles({ agents, value, onChange, onNew }: {
  agents: readonly Omit<ComposerChoice, "disabled">[];
  value: string;
  onChange: (value: string) => void;
  onNew?: () => void;
}) {
  return <div className="tc-tile-row"><SegmentedControl aria-label="Agent" size="lg" className="tc-agents" value={value} onValueChange={onChange}
    options={agents.map(agent => ({ value: agent.value, label: <span className="tc-tile" title={agent.label}>{choiceMark(agent, "agent", 36)}<span className="tc-tile-name">{agent.label}</span></span> }))} />
    {onNew && <button type="button" className="tc-tile tc-new" onClick={onNew}><span><Plus size={18} aria-hidden /></span>New</button>}
  </div>;
}

function ModeRow({ label, description, on, onChange, agent }: ComposerMode) {
  const id = useId();
  const text = <span className="tc-option-title"><span id={id}>{label}</span><small id={`${id}-does`}>{description}</small></span>;
  if (agent) return <button type="button" className="tc-model tc-mode" aria-label={`${label} on ${agent.label}`} aria-describedby={`${id}-does`}
    onClick={() => onChange(true)}>
    {text}<span className="tc-mode-agent">{choiceMark(agent, "agent", MARK)}{agent.label}</span>
  </button>;
  return <label className="tc-model tc-mode">
    {text}<Switch checked={on} onCheckedChange={onChange} aria-labelledby={id} aria-describedby={`${id}-does`} />
  </label>;
}

export function ComposerControls({
  agent, modelLabel, modelProvider, settingsSummary, effortPicker, effortLabel, effort, thinking,
  agentPicker, modelPicker, harness, runsOnPicker, modes = [], estimate, onEffortChange,
}: ComposerControlsProps) {
  const phone = usePhone("(max-width: 560px)");
  const state = useThinking(thinking ?? (effort === undefined ? undefined : {
    stops: legacyStops, wish: legacyStops[effort], onWishChange: id => onEffortChange?.(legacyStops.findIndex(stop => stop === id) as ComposerEffort),
  }), modelLabel);
  const own = effortPicker !== undefined;
  const running = modes.filter(mode => mode.on && !mode.agent);
  const setsThinking = running.find(mode => mode.setsThinking);
  const currentEffort = effortPicker === null ? undefined : effortLabel ?? (own ? undefined : state.label);
  const panelLabel = agent && currentEffort ? "Agent, model and thinking" : "Session settings";
  const summaryId = useId();
  const effortId = useId();
  const triggerName = [agent && `Agent ${agent.label}`, `model ${modelLabel}`, currentEffort && !setsThinking && `thinking ${currentEffort}`,
    ...running.map(mode => mode.label)].filter(Boolean).join(", ");
  const trigger = <button type="button" className="tc-control" aria-label={settingsSummary == null ? triggerName : undefined}
    aria-labelledby={settingsSummary != null ? [summaryId, currentEffort && effortId].filter(Boolean).join(" ") : undefined}>
    {settingsSummary != null ? <span id={summaryId}>{settingsSummary}</span> : <>
      {agent && <span className="tc-agent-name">{choiceMark(agent, "agent", MARK)}<strong>{agent.label}</strong></span>}
      {!agent && <ProductMark name={modelProvider ?? modelMaker(modelLabel)} size={MARK} decorative />}
      <span className="tc-model-name">{modelLabel}</span>
    </>}
    {setsThinking ? null : !own && state.label ? <><ThinkingMeter {...state} />
      <span className="sr-only" id={effortId}>{currentEffort}</span></> : currentEffort && <span id={effortId}>{currentEffort}</span>}
    {running.map(mode => <span key={mode.id} className="tc-running-mode">{mode.label}</span>)}
    <ChevronDown size={16} aria-hidden />
  </button>;
  const reasoning = own ? effortPicker : (thinking || effort !== undefined) &&
    <ThinkingScale {...state} estimate={estimate} disabled={!thinking && !onEffortChange} setBy={setsThinking?.label} />;
  const content = <>{agentPicker}{modelPicker}{runsOnPicker ?? (harness && <ChoiceMenu {...harness} kind="harness" />)}{reasoning}
    {modes.length > 0 && <div className="tc-modes">{modes.map(mode => <ModeRow key={mode.id} {...mode} />)}</div>}</>;
  if (phone) return <Sheet><SheetTrigger asChild>{trigger}</SheetTrigger>
    <SheetContent side="bottom" aria-describedby={undefined} className="tc-settings tc-settings-sheet" onClickCapture={popControl}>
      <SheetTitle className="sr-only">{panelLabel}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover><PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent align="end" sideOffset={8} collisionPadding={8} className="tc-settings" onClickCapture={popControl} aria-label={panelLabel}>{content}</PopoverContent>
  </Popover>;
}

/** Spring, Desk and Lamp light the edge. Orbit traces the Ink arc. Still keeps both rings stationary. */
export type ChatWorkMotion = "spring" | "orbit" | "desk" | "lamp" | "still";

function WorkOrbit({ stop = false }: { stop?: boolean }) {
  const gradient = useId();
  return <svg aria-hidden className={stop ? "tc-stop-orbit" : "tc-orbit"}>
    <defs><linearGradient id={gradient} x2="1" y2="1"><stop stopColor="var(--composer-ring-a)" />
      <stop offset="1" stopColor="var(--composer-ring-b)" /></linearGradient></defs>
    <rect pathLength={stop ? 176 : 100} stroke={`url(#${gradient})`} />
  </svg>;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
let ruler: CanvasRenderingContext2D | null | undefined;

/** Whether the draft, or the placeholder while the draft is empty, fits on the row beside the buttons.
 *  The composer is laid out as one row for the reading and put back before anything paints. */
function fitsOneRow(root: HTMLElement, field: HTMLTextAreaElement) {
  const text = field.value || field.placeholder;
  if (field.rows > 1 || text.includes("\n")) return false;
  const shown = root.dataset.expanded;
  root.dataset.expanded = "false";
  const room = field.clientWidth;
  // A field with no width has no layout yet (hidden, or a document without layout): keep one row.
  let fits = !room || field.scrollWidth <= room;
  if (fits && room && !field.value) {
    const style = getComputedStyle(field);
    ruler ??= field.ownerDocument.createElement("canvas").getContext("2d");
    if (ruler) {
      ruler.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const width = ruler.measureText(text).width + (parseFloat(style.letterSpacing) || 0) * text.length;
      fits = width <= room - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    }
  }
  if (shown === undefined) delete root.dataset.expanded;
  else root.dataset.expanded = shown;
  return fits;
}

export interface ComposerFile {
  id: string;
  name: string;
  onRemove: () => void;
}

const composerLabels = {
  chat: { editor: "Message", action: "Send message", placeholder: "Ask a question or describe a project…" },
  post: { editor: "Post content", action: "Post", placeholder: "Write a post…" },
  command: { editor: "Command", action: "Run", placeholder: "Enter a command…" },
  reply: { editor: "Reply text", action: "Reply", placeholder: "Write a reply…" },
} as const;

export interface ChatComposerProps {
  variant?: keyof typeof composerLabels;
  context?: ReactNode;
  disabled?: boolean;
  error?: string;
  actionLabel?: string;
  stopLabel?: string;
  showActionLabel?: boolean;
  actionTone?: "contrast" | "primary";
  value: string;
  onValueChange: (value: string) => void;
  onSend: () => void;
  /** Keep application-owned rich editing, mention handling and paste behavior inside this field. */
  editor?: ReactNode;
  /** Override Send and Stop for an application with steering, dictation or queued sends. */
  actions?: ReactNode | ((primary: ReactNode) => ReactNode);
  rootProps?: Omit<ComponentProps<"div">, "children">;
  attachMenu?: ReactNode;
  controls?: ReactNode;
  attachments?: ReactNode;
  /** Draft files shown as removable tickets; the application keeps ownership of each file. */
  files?: readonly ComposerFile[];
  motion?: ChatWorkMotion;
  /** Also enables send for an attachment-only message. */
  canSend?: boolean;
  /** A running turn accepts a draft while its send button becomes Stop. */
  running?: { status: ReactNode; onStop: () => void };
  placeholder?: string;
  inputProps?: Omit<ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "placeholder" | "children">;
}

export function ChatComposer({
  variant = "chat", context, disabled = false, error, actionLabel, stopLabel = "Stop", showActionLabel = variant !== "chat", actionTone, value, onValueChange,
  onSend, editor, actions, rootProps, attachMenu, controls, files, motion = "spring",
  canSend, attachments, running, placeholder, inputProps,
}: ChatComposerProps) {
  const errorId = useId();
  const labels = composerLabels[variant];
  const locked = disabled || inputProps?.disabled;
  const ready = !locked && (canSend ?? Boolean(value.trim())) && Boolean(value.trim() || files?.length || attachments || editor);
  const description = [inputProps?.["aria-describedby"], error && errorId].filter(Boolean).join(" ") || undefined;
  const tickets = attachments ?? files?.map(file => <span className="tc-file" key={file.id}>
    <FileText size={16} aria-hidden /><span title={file.name}>{file.name}</span>
    <button disabled={disabled} type="button" aria-label={`Remove ${file.name}`} onClick={file.onRemove}><X aria-hidden size={14} /></button>
  </span>);
  const showTickets = attachments != null ? Boolean(attachments) : Boolean(files?.length);
  const shownPlaceholder = placeholder ?? (running && variant === "chat" ? "Draft your next message…" : labels.placeholder);
  // While the draft fits on one line, the text shares one row with the buttons and sits on their centre line.
  // A wrapped draft, a line break or a file takes the full width above them.
  const [oneRow, setOneRow] = useState(true);
  // The root's ref belongs to the host, so the composer finds its root from its own toolbar.
  const toolbar = useRef<HTMLDivElement | null>(null);
  const measureRow = () => {
    const node = toolbar.current?.parentElement;
    const field = node?.querySelector<HTMLTextAreaElement>(":scope > textarea");
    if (node && field) setOneRow(fitsOneRow(node, field));
  };
  useIsomorphicLayoutEffect(measureRow, [value, shownPlaceholder, Boolean(editor), variant]);
  useEffect(() => {
    const node = toolbar.current?.parentElement;
    if (!node) return;
    let live = true;
    void node.ownerDocument.fonts?.ready.then(() => { if (live) measureRow(); });
    if (typeof ResizeObserver === "undefined") return () => { live = false; };
    const observer = new ResizeObserver(measureRow);
    observer.observe(node);
    if (toolbar.current) observer.observe(toolbar.current);
    return () => { live = false; observer.disconnect(); };
  }, []);
  const buttonLabel = running ? stopLabel : actionLabel ?? labels.action;
  const primary = <button type="button" className="tc-send" data-send-tone={actionTone}
    disabled={running ? disabled : !ready} aria-label={buttonLabel} title={buttonLabel} onClick={running?.onStop ?? onSend}>
    {running ? <><span className="tc-stop-square" /><WorkOrbit stop /></> : <ArrowUp size={20} strokeWidth={2.2} />}
    {showActionLabel && <span>{buttonLabel}</span>}
  </button>;
  return <div {...rootProps} onClickCapture={event => {
    rootProps?.onClickCapture?.(event);
    if (!event.defaultPrevented) popControl(event);
  }} className={["tc-composer", rootProps?.className].filter(Boolean).join(" ")}
    data-variant={variant} data-expanded={editor ? Boolean(value || showTickets) : showTickets || !oneRow} data-motion={motion} data-working={Boolean(running)}>
    {running && motion === "orbit" && <WorkOrbit />}
    {context && <div className="tc-context">{context}</div>}
    {running && <div className="tc-status" role="status">{running.status}</div>}
    {error && <div className="tc-error" id={errorId} role="alert">{error}</div>}
    {showTickets && <div className="tc-attachments">{tickets}</div>}
    {editor ? <div className="tc-editor" {...inertAttribute(disabled)}>{editor}</div> : <Textarea rows={1} aria-label={labels.editor} {...inputProps}
      disabled={locked} aria-invalid={error ? true : inputProps?.["aria-invalid"]} aria-describedby={description}
      placeholder={shownPlaceholder}
      value={value} onChange={event => onValueChange(event.currentTarget.value)}
      onKeyDown={event => {
        inputProps?.onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.key !== "Enter" || event.shiftKey) return;
        if (variant === "post" && !event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        if (ready && !running && !event.repeat) onSend();
      }} />}
    {attachMenu && <div className="tc-attach" {...inertAttribute(disabled)}>{attachMenu}</div>}
    <div ref={toolbar} className="tc-toolbar" {...inertAttribute(disabled)}>{controls}
      {typeof actions === "function" ? actions(primary) : actions ?? primary}
    </div>
  </div>;
}

export interface ChatSuggestionRowProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Connected application this suggestion concerns. */
  app?: string;
  icon?: ReactNode;
  time: string;
  cost: string;
}

export function ChatSuggestionRow({ app, icon, time, cost, children, className = "", ...props }: ChatSuggestionRowProps) {
  return <button type="button" className={`tc-suggestion ${className}`} {...props}>
    {(icon || app) && <span aria-hidden>{icon ?? (app && <ProductMark name={app} size={20} />)}</span>}<span>{children}</span>
    <small>{time} · {cost}</small>
  </button>;
}

export interface RunningWorkStripProps {
  title: ReactNode;
  detail: ReactNode;
  /** Short elapsed time and spend for a phone; the complete detail remains available to assistive technology. */
  compactDetail?: ReactNode;
  team?: ReactNode;
  agents?: readonly (string | { id: string; name: string; productId?: string })[];
  motion?: ChatWorkMotion;
  state?: ReactNode;
  action: ReactNode;
}

export function RunningWorkStrip({ title, detail, compactDetail, team, agents, motion = "spring", state = "Working", action }: RunningWorkStripProps) {
  const teamAgents = agents?.map(agent => typeof agent === "string" ? { id: agent, name: agent } : agent);
  const visibleAgents = teamAgents?.slice(0, 3);
  return <div className="tc-running" data-motion={motion}>
    {(team || Boolean(visibleAgents?.length)) && <div className="tc-team">{team ?? <>
      {visibleAgents?.map((agent, index) => <ProductMark key={`${agent.id}-${index}`} name={agent.name} seed={agent.id} productId={agent.productId} size={20} />)}
      {teamAgents && teamAgents.length > 3 && <small aria-label={teamAgents.slice(3).map(agent => agent.name).join(", ")}>+{teamAgents.length - 3}</small>}
    </>}</div>}
    <div className="tc-work-info">
      <strong title={typeof title === "string" ? title : undefined}>{title}</strong>
      <small title={typeof detail === "string" ? detail : undefined}>
        {compactDetail != null ? <><span className="tc-full-detail">{detail}</span><span className="tc-compact-detail" aria-hidden>{compactDetail}</span></> : detail}
      </small>
    </div>
    <span className="tc-work-state">{state}</span><div className="tc-work-action">{action}</div>
    {motion === "orbit" ? <WorkOrbit /> : <svg className="tc-wire" aria-hidden viewBox="0 0 760 4" preserveAspectRatio="none">
      <Wire d="M0 2H760" still={motion === "still"} />
    </svg>}
  </div>;
}
