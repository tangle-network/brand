"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, ComponentProps, MouseEvent, ReactNode } from "react";
import { ArrowUp, ChevronDown, FileText, Paperclip, Plus, X } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { ProductMark } from "../primitives/product-mark";
import { Textarea } from "../primitives/input";
import { usePhone } from "../hooks/use-phone";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { SegmentedControl } from "../primitives/segmented-control";
import { Wire } from "../story/run/wire";
import { inertAttribute } from "./inert-attribute";
import type { HarnessType } from "@tangle-network/agent-interface/harness";
import { ChoiceMark, CloseAround, ComposerChoicePicker, type ComposerChoice, type ComposerChoicePickerProps } from "./choice-list";
import { AnswerControl, ModeRow, TwoRows } from "./choice-panel";
import { type ThinkingModel, ThinkingScale, useThinking } from "./thinking";

export {
  ChoiceField, ChoiceList, ComposerChoicePicker, ComposerModelPicker,
  type ChoiceFieldProps, type ChoiceKind, type ChoiceListProps, type ChoicePrice, type ComposerChoice, type ComposerChoiceGroup, type ComposerChoicePickerProps, type ComposerModelPickerProps,
} from "./choice-list";
export { ChoicePanel, type ChoicePanelProps, type PanelChoices } from "./choice-panel";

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

/** Use the same application command for a shortcut and its menu item. A single action is the button itself. */
export function ComposerAttachMenu({ actions, recent, label = "Add to chat" }: {
  label?: string;
  actions: readonly ComposerAttachAction[];
  recent?: readonly ComposerAttachAction[];
}) {
  const [only] = actions;
  if (only && actions.length === 1 && !recent?.length) return <button type="button" className="tc-plus" aria-label={only.label}
    title={only.label} disabled={only.disabled} onClick={only.onSelect}>{only.icon ?? <Paperclip size={20} />}</button>;
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-plus" aria-label={label}><Plus size={20} /></button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" collisionPadding={8} aria-label={label} className="tc-attach-menu" onClickCapture={popControl}>
      {actions.map(action => <DropdownMenuItem key={action.id} disabled={action.disabled} onSelect={action.onSelect}>
        {action.icon}
        <span className="tc-option-title">{action.label}{action.description && <small>{action.description}</small>}</span>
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

/** The coding agents that can run this model. */
export type ComposerHarnessPickerProps = Omit<ComposerChoicePickerProps, "kind">;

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
  /** The host's own logo for the model's maker. */
  modelIcon?: ReactNode;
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

/** @deprecated Use {@link ChoicePanel}. */
export function ComposerAgentTiles({ agents, value, onChange, onNew }: {
  agents: readonly Omit<ComposerChoice, "disabled">[];
  value: string;
  onChange: (value: string) => void;
  onNew?: () => void;
}) {
  return <div className="tc-tile-row"><SegmentedControl aria-label="Agent" size="lg" className="tc-agents" value={value} onValueChange={onChange}
    options={agents.map(agent => ({ value: agent.value, label: <span className="tc-tile" title={agent.label}><ChoiceMark choice={agent} kind="agent" /><span className="tc-tile-name">{agent.label}</span></span> }))} />
    {onNew && <button type="button" className="tc-tile tc-new" onClick={onNew}><span><Plus size={18} aria-hidden /></span>New</button>}
  </div>;
}

/** @deprecated Use {@link ChoicePanel}. */
export function ComposerControls({
  agent, modelLabel, modelProvider, modelIcon, settingsSummary, effortPicker, effortLabel, effort, thinking,
  agentPicker, modelPicker, harness, runsOnPicker, modes = [], estimate, onEffortChange,
}: ComposerControlsProps) {
  const phone = usePhone("(max-width: 560px)");
  const state = useThinking(thinking ?? (effort === undefined ? undefined : {
    stops: legacyStops, wish: legacyStops[effort], onWishChange: id => onEffortChange?.(legacyStops.findIndex(stop => stop === id) as ComposerEffort),
  }), modelLabel);
  const [open, setOpen] = useState(false);
  const own = effortPicker !== undefined;
  const running = modes.filter(mode => mode.on && !mode.agent);
  const setsThinking = running.find(mode => mode.setsThinking);
  const currentEffort = effortPicker === null ? undefined : effortLabel ?? (own ? undefined : state.label);
  const panelLabel = agent && currentEffort ? "Agent, model and thinking" : "Session settings";
  const trigger = <AnswerControl agent={agent} modelLabel={modelLabel} modelProvider={modelProvider} modelIcon={modelIcon}
    runsOn={harness?.options?.find(option => option.value === harness.value)} summary={settingsSummary} meter={own ? undefined : state}
    level={setsThinking ? undefined : currentEffort} running={running} />;
  const reasoning = own ? effortPicker : (thinking || effort !== undefined) &&
    <ThinkingScale {...state} estimate={estimate} disabled={!thinking && !onEffortChange} setBy={setsThinking?.label} />;
  const content = <CloseAround.Provider value={() => setOpen(false)}>{agentPicker}{modelPicker}{runsOnPicker ?? (harness && <ComposerChoicePicker {...harness} kind="agent" />)}{reasoning}
    {modes.length > 0 && <div className="tc-modes">{modes.map(mode => <ModeRow key={mode.id} {...mode} />)}</div>}</CloseAround.Provider>;
  if (phone) return <Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild>{trigger}</SheetTrigger>
    <SheetContent side="bottom" aria-describedby={undefined} className="tc-settings tc-settings-sheet" onClickCapture={popControl}>
      <SheetTitle className="sr-only">{panelLabel}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={setOpen}><PopoverTrigger asChild>{trigger}</PopoverTrigger>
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

const OPEN = '[data-state="open"], [aria-expanded="true"]';
const PRESSED = "a, button, input, select, textarea, label, [contenteditable]";

/** Whether a box that rests in one row is in use: the cursor came into its words, and is still in the box or in a menu it opened.
 *  Only the words wake it. A button does not, so nothing moves under a press on one. The focus a press leaves on Send does not
 *  hold it either: with the words gone, that button is Stop. It rests again a moment after the finger
 *  is off the screen, because a box that shrinks moves the page, and the press that ended its use still has to land. */
function useBoxInUse(root: () => HTMLElement | null | undefined, on: boolean) {
  const [inUse, setInUse] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const node = root(), page = node?.ownerDocument;
    if (!on || !node || !page) return setInUse(false);
    let pressed = false, later: ReturnType<typeof setTimeout> | undefined;
    const holds = () => {
      const at = page.activeElement;
      return Boolean(node.querySelector(OPEN)) || (node !== at && node.contains(at) && !at?.matches(".tc-send, :disabled"));
    };
    const settle = () => {
      clearTimeout(later);
      later = setTimeout(() => { if (!pressed && !holds()) setInUse(false); }, 120);
    };
    const wake = (field: EventTarget | null) => {
      if (field instanceof Element && field.matches("textarea") && field.parentElement === node) setInUse(true);
    };
    const came = (event: FocusEvent) => wake(event.target);
    // Android's Back puts the keyboard away and leaves the cursor in the words. The window is then taller and as wide as before.
    const view = page.defaultView?.visualViewport;
    let wide = view?.width ?? 0, tall = view?.height ?? 0;
    const sized = () => {
      if (!view) return;
      const field = page.activeElement;
      const away = view.width === wide && view.height - tall > 120;
      wide = view.width; tall = view.height;
      if (away && field instanceof HTMLTextAreaElement && field.parentElement === node && !field.value) field.blur();
    };
    view?.addEventListener("resize", sized);
    const down = () => { pressed = true; };
    const up = () => { pressed = false; settle(); };
    // A field with autofocus has the cursor before anything listens.
    wake(page.activeElement);
    const menus = new MutationObserver(settle);
    menus.observe(node, { attributes: true, childList: true, subtree: true, attributeFilter: ["data-state", "aria-expanded", "disabled"] });
    node.addEventListener("focusin", came);
    page.addEventListener("focusout", settle);
    page.addEventListener("pointerdown", down, true);
    page.addEventListener("pointerup", up, true);
    page.addEventListener("pointercancel", up, true);
    return () => {
      clearTimeout(later);
      menus.disconnect();
      view?.removeEventListener("resize", sized);
      node.removeEventListener("focusin", came);
      page.removeEventListener("focusout", settle);
      page.removeEventListener("pointerdown", down, true);
      page.removeEventListener("pointerup", up, true);
      page.removeEventListener("pointercancel", up, true);
    };
  }, [on]);
  return inUse;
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
  /** The words take the whole width on a row of their own, with larger controls under them, and the button for who
   *  answers shows the logos of the agent, the model's maker and the coding agent. */
  twoRows?: boolean;
  /** With `twoRows`: one row while the box is empty and nobody uses it, so what stands above it has the room. A press on
   *  the words opens it. Words, a file, an error or an open menu keep it open. For a phone. It does not change an `editor`. */
  oneRowWhileEmpty?: boolean;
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
  /** Override Send and Stop for an application with steering, dictation or queued sends. `resting` is true while the box is in
   *  its one row: leave out what only acts on words. */
  actions?: ReactNode | ((primary: ReactNode, state: { resting: boolean }) => ReactNode);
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
  twoRows = false, oneRowWhileEmpty = false, variant = "chat", context, disabled = false, error, actionLabel, stopLabel = "Stop", showActionLabel = variant !== "chat", actionTone, value, onValueChange,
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
    if (node && field && !twoRows) setOneRow(fitsOneRow(node, field));
  };
  useIsomorphicLayoutEffect(measureRow, [value, shownPlaceholder, Boolean(editor), variant, twoRows]);
  useEffect(() => {
    const node = toolbar.current?.parentElement;
    if (!node || twoRows) return;
    let live = true;
    void node.ownerDocument.fonts?.ready.then(() => { if (live) measureRow(); });
    if (typeof ResizeObserver === "undefined") return () => { live = false; };
    const observer = new ResizeObserver(measureRow);
    observer.observe(node);
    if (toolbar.current) observer.observe(toolbar.current);
    return () => { live = false; observer.disconnect(); };
  }, [twoRows]);
  const rests = twoRows && oneRowWhileEmpty && !editor;
  const inUse = useBoxInUse(() => toolbar.current?.parentElement, rests);
  const resting = rests && !inUse && !value && !showTickets && !context && !error;
  // Stop goes from a box at rest once the answer is written. If it had the focus, a keyboard's goes back to the words. A finger's
  // goes to the box, so that no keyboard comes up on a phone.
  const sendHeld = useRef<"words" | "box" | undefined>(undefined);
  const buttonLabel = running ? stopLabel : actionLabel ?? labels.action;
  // With no words there is nothing to send, so a resting box has no Send. Stop stays.
  const primary = resting && !running && !ready ? null : <button type="button" className="tc-send" data-send-tone={actionTone}
    onPointerDown={() => { sendHeld.current = "box"; }} onFocus={() => { sendHeld.current ??= "words"; }} onBlur={() => { sendHeld.current = undefined; }}
    disabled={running ? disabled : !ready} aria-label={buttonLabel} title={buttonLabel} onClick={running?.onStop ?? onSend}>
    {running ? <><span className="tc-stop-square" /><WorkOrbit stop /></> : <ArrowUp size={20} strokeWidth={2.2} />}
    {showActionLabel && <span>{buttonLabel}</span>}
  </button>;
  useIsomorphicLayoutEffect(() => {
    if (primary) return;
    const to = sendHeld.current, node = toolbar.current?.parentElement;
    sendHeld.current = undefined;
    // Somebody who went on to something else stays there.
    if (!to || !node || node.ownerDocument.activeElement !== node.ownerDocument.body) return;
    const field = to === "words" ? node.querySelector<HTMLTextAreaElement>(":scope > textarea:enabled") : null;
    (field ?? node).focus({ preventScroll: true });
  }, [!primary]);
  return <div {...(rests && { role: "group", "aria-label": labels.editor, tabIndex: -1 })} {...rootProps} onClick={event => {
    rootProps?.onClick?.(event);
    // At rest a press beside the words, such as on what the agent is doing, is a press on the words.
    if (!resting || event.defaultPrevented || !(event.target instanceof Element) || !event.currentTarget.contains(event.target) || event.target.closest(PRESSED)) return;
    event.currentTarget.querySelector<HTMLTextAreaElement>(":scope > textarea")?.focus({ preventScroll: true });
  }} onClickCapture={event => {
    rootProps?.onClickCapture?.(event);
    if (!event.defaultPrevented) popControl(event);
  }} className={["tc-composer", rootProps?.className].filter(Boolean).join(" ")}
    data-variant={variant} data-rows={twoRows ? "two" : undefined} data-expanded={resting ? false : twoRows ? true : editor ? Boolean(value || showTickets) : showTickets || !oneRow} data-motion={motion} data-working={Boolean(running)}>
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
    <div ref={toolbar} className="tc-toolbar" {...inertAttribute(disabled)}><TwoRows.Provider value={twoRows}>{controls}</TwoRows.Provider>
      {typeof actions === "function" ? actions(primary, { resting }) : actions ?? primary}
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
