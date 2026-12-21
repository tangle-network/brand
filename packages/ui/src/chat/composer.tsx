"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { ButtonHTMLAttributes, ComponentProps, CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { ArrowLeft, ArrowUp, Check, ChevronRight, ChevronsUpDown, Clock, FileText, Plus, Search, X } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuDetail, DropdownMenuItem, DropdownMenuPortal,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { ProductMark, modelMaker, productMarkId } from "../primitives/product-mark";
import { Textarea } from "../primitives/input";
import { usePhone } from "../hooks/use-phone";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { SegmentedControl } from "../primitives/segmented-control";
import { Slider } from "../primitives/slider";
import { Wire } from "../story/run/wire";
import { inertAttribute } from "./inert-attribute";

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
  /** The runner this model runs on when chosen, such as "Claude Code". Shown in the model's row. */
  runner?: string;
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
}

// Inside ComposerControls the model list is part of the one settings menu rather than a second menu.
const InlineMenu = createContext<{ runner?: string; autoFocus: boolean } | null>(null);

export function ComposerModelPicker(props: ComposerModelPickerProps) {
  const inline = useContext(InlineMenu);
  return inline ? <ModelList {...props} {...inline} /> : <ChoiceMenu {...props} kind="model" />;
}

const makerOf = (option: ComposerChoice) => option.makerLabel ?? option.provider ?? modelMaker(option.value);

/** Arrow keys move between a list's enabled rows; ArrowUp from the first row returns to its search field. */
function moveInList(event: KeyboardEvent<HTMLElement>, search?: HTMLInputElement | null) {
  const { key } = event;
  if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(key)) return;
  const rows = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:enabled'));
  if (!rows.length) return;
  event.preventDefault();
  const index = rows.indexOf(event.target as HTMLButtonElement);
  if (key === "ArrowUp" && index <= 0 && search) { search.focus(); return; }
  const next = key === "Home" ? 0 : key === "End" ? rows.length - 1 : key === "ArrowDown" ? Math.min(rows.length - 1, index + 1) : index - 1;
  rows[next]?.focus();
}

function enterList(event: KeyboardEvent<HTMLInputElement>, list: HTMLElement | null) {
  if (event.key === "ArrowDown") {
    event.preventDefault();
    const rows = Array.from(list?.querySelectorAll<HTMLButtonElement>('[role="radio"]:enabled') ?? []);
    (rows.find(row => row.getAttribute("aria-checked") === "true") ?? rows[0])?.focus();
  }
  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
    const rows = list?.querySelectorAll<HTMLButtonElement>('[role="radio"]:enabled');
    if (rows?.length === 1) { event.preventDefault(); rows[0]!.click(); }
  }
}

function ChoiceRow({ option, checked, tabbable, kind, detail, onChoose }: {
  option: ComposerChoice; checked: boolean; tabbable: boolean; kind: "model" | "agent"; detail?: ReactNode; onChoose: () => void;
}) {
  const id = useId();
  return <button type="button" role="radio" aria-checked={checked} disabled={option.disabled} className="tc-option"
    tabIndex={tabbable ? 0 : -1} aria-label={option.label} aria-describedby={detail || option.price ? id : undefined}
    title={option.description} onClick={onChoose}>
    {choiceMark(option, kind, 20)}
    <span className="tc-option-title" aria-hidden>{option.label}{detail && <small>{detail}</small>}</span>
    <span className="tc-price" aria-hidden>{option.price}</span>
    <span className="tc-check">{checked && <Check size={16} aria-hidden />}</span>
    <span id={id} className="sr-only">{[typeof detail === "string" ? detail : option.runner && `Runs on ${option.runner}`, option.price].filter(Boolean).join(", ")}</span>
  </button>;
}

/** The model list of the settings menu: one search field, models grouped by maker in the host's order (newest first), older models last. */
function ModelList({ value, options, olderModels = [], onChange, runner, autoFocus }: ComposerModelPickerProps & { runner?: string; autoFocus: boolean }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const needle = query.trim().toLowerCase();
  const match = (option: ComposerChoice) => !needle ||
    [option.label, option.provider, option.makerLabel, option.runner].join(" ").toLowerCase().includes(needle);
  const groups: [string, ComposerChoice[]][] = [];
  for (const option of options.filter(match)) {
    const name = makerOf(option);
    const group = groups.find(([key]) => key === name);
    if (group) group[1].push(option); else groups.push([name, [option]]);
  }
  const older = olderModels.filter(match);
  if (older.length) groups.push(["Older models", older]);
  // One row takes Tab: the chosen model, or the first one that can be chosen.
  const shown = groups.flatMap(([, items]) => items).filter(option => !option.disabled);
  const tabStop = (shown.find(option => option.value === value) ?? shown[0])?.value;
  const detail = (option: ComposerChoice) => {
    const on = option.runner ?? (option.value === value ? runner : undefined);
    const note = option.leaving ? `Leaving ${option.leaving}` : option.description;
    if (!on && !note) return undefined;
    return <>{on && <span className="tc-runner">{<ProductMark name={on} size={14} decorative />}{on}</span>}{on && note && " · "}{note}</>;
  };
  return <div className="tc-model-picker">
    <label className="tc-model-search"><Search size={16} aria-hidden /><input ref={search} autoFocus={autoFocus} aria-label="Find a model"
      placeholder="Find a model" value={query} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => enterList(event, list.current)} /></label>
    <div ref={list} className="tc-model-list" role="radiogroup" aria-label="Model" onKeyDown={event => moveInList(event, search.current)}>
      {groups.map(([name, items]) => <div key={name} role="group" aria-label={name} className="tc-model-group">
        <div className="tc-group-label" aria-hidden>{name}</div>
        {items.map(option => <ChoiceRow key={option.value} option={option} kind="model" detail={detail(option)}
          checked={option.value === value} tabbable={option.value === tabStop} onChoose={() => onChange(option.value)} />)}
      </div>)}
      {!groups.length && <div className="tc-no-choices" role="status">No matches</div>}
    </div>
  </div>;
}

function RunnerList({ value, options, onChange, onBack, autoFocus }: ComposerModelPickerProps & { onBack: () => void; autoFocus: boolean }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const needle = query.trim().toLowerCase();
  const shown = options.filter(option => !needle || [option.label, option.description].join(" ").toLowerCase().includes(needle));
  const available = options.filter(option => !option.disabled).length;
  const enabled = shown.filter(option => !option.disabled);
  const tabStop = (enabled.find(option => option.value === value) ?? enabled[0])?.value;
  // A phone keeps its keyboard down until the search field is pressed.
  useEffect(() => { ((autoFocus && search.current) || back.current)?.focus({ preventScroll: true }); }, [autoFocus]);
  return <div className="tc-runner-view">
    <div className="tc-view-head">
      <button ref={back} type="button" className="tc-back" aria-label="Back to models" onClick={onBack}><ArrowLeft size={18} aria-hidden /></button>
      <strong>Runs on</strong>
      <small>{available === options.length ? `${available} runners` : `${available} of ${options.length} available`}</small>
    </div>
    {options.length > 6 && <label className="tc-model-search"><Search size={16} aria-hidden /><input ref={search} aria-label="Find a runner"
      placeholder="Find a runner" value={query} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => enterList(event, list.current)} /></label>}
    <div ref={list} className="tc-model-list" role="radiogroup" aria-label="Runs on" onKeyDown={event => moveInList(event, search.current)}>
      {shown.map(option => <ChoiceRow key={option.value} option={option} kind="agent" detail={option.description}
        checked={option.value === value} tabbable={option.value === tabStop} onChoose={() => { onChange(option.value); onBack(); }} />)}
      {!shown.length && <div className="tc-no-choices" role="status">No matches</div>}
    </div>
  </div>;
}

/** The model's name without its maker's prefix, such as "Fable 5.2" for "Claude Fable 5.2", when the rest is still a name. */
export function shortModelName(label: string, maker?: string) {
  const [first = "", ...rest] = label.trim().split(/\s+/);
  const prefix = first.toLowerCase();
  const family = prefix === "claude" || (maker && [maker.toLowerCase(), productMarkId(maker)].includes(prefix));
  return family && rest.length && /^\p{L}{3}/u.test(rest[0]!) ? rest.join(" ") : label;
}

function ChoiceMenu({ value, options, olderModels = [], onChange, kind }: ComposerModelPickerProps & { kind: "model" | "harness" }) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const olderTrigger = useRef<HTMLDivElement>(null);
  const [olderOffset, setOlderOffset] = useState(0);
  const model = kind === "model";
  const selected = [...options, ...olderModels].find(option => option.value === value);
  const match = (option: ComposerChoice) => [option.label, option.provider, option.makerLabel].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const current = options.filter(match);
  const older = olderModels.filter(match);
  const choices = (items: readonly ComposerChoice[]) => <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
    {items.map(option => <DropdownMenuRadioItem key={option.value} className="tc-option" value={option.value} disabled={option.disabled}
      showIndicator={false} textValue={option.label}>
      {choiceMark(option, model ? "model" : "agent", 20)}
      <span className="tc-option-title">{option.label}{(option.leaving || option.description) &&
        <small>{option.leaving ? `Leaving ${option.leaving}` : option.description}</small>}</span>
      <span className="tc-price">{option.price}</span>
      <span className="tc-check">{value === option.value && <Check size={16} aria-hidden />}</span>
    </DropdownMenuRadioItem>)}
  </DropdownMenuRadioGroup>;
  return <DropdownMenu modal={false} dir="rtl" onOpenChange={open => { if (!open) setQuery(""); }}>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-model" aria-label={model ? `Model ${selected?.label ?? "selection"}` : `Runs on ${selected?.label ?? "choose harness"}`}>
        {selected && choiceMark(selected, model ? "model" : "agent", 20)}
        <span>{model ? selected?.label ?? "Choose a model" : "Runs on"}</span>
        <small>{model ? selected?.makerLabel ?? selected?.provider : selected?.label}</small><ChevronRight size={16} aria-hidden />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" aria-label={model ? "Models" : "Harnesses"} collisionPadding={8} className="tc-model-menu" onClickCapture={popControl}
      onFocus={event => { if (model && event.target === event.currentTarget) input.current?.focus(); }}>
      {model && <label className="tc-model-search"><Search size={16} aria-hidden /><input autoFocus ref={input} aria-label="Find a model"
        placeholder="Find a model" value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            event.currentTarget.closest('[role="menu"]')?.querySelector<HTMLElement>('[role^="menuitem"]:not([data-disabled])')?.focus();
          }
          if (event.key !== "Escape" && event.key !== "Tab") event.stopPropagation();
        }} /></label>}
      {choices(current)}
      {!current.length && !older.length && <div className="tc-no-choices">No matches</div>}
      {older.length > 0 && <DropdownMenuSub onOpenChange={open => {
        const trigger = olderTrigger.current;
        const menu = trigger?.closest<HTMLElement>('[role="menu"]');
        if (open && trigger && menu) setOlderOffset(menu.scrollTop - trigger.offsetTop);
      }}>
        <DropdownMenuSubTrigger ref={olderTrigger} className="tc-older-trigger"><Clock size={16} />Older models</DropdownMenuSubTrigger>
        <DropdownMenuPortal><DropdownMenuSubContent collisionPadding={8} sideOffset={8} alignOffset={olderOffset} onClickCapture={popControl} className="tc-model-menu tc-older-menu" aria-label="Older models">
          {choices(older)}
        </DropdownMenuSubContent></DropdownMenuPortal>
      </DropdownMenuSub>}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export const composerEffortLabels = ["Off", "Quick", "Standard", "Extended", "Extra"] as const;
export type ComposerEffort = 0 | 1 | 2 | 3 | 4;
const legacyStops = ["off", "low", "medium", "high", "xhigh"] as const;
const thinkingNames = new Map<string, string>([...legacyStops.map((id, i) => [id, composerEffortLabels[i]!] as const), ["ultracode", "Ultra"]]);
const defaultOrder = [...legacyStops, "max", "persistent", "ultra", "ultracode"];

export function thinkingStopLabel(id: string) {
  return thinkingNames.get(id) ?? id.replace(/[-_]+/g, " ").replace(/^./u, letter => letter.toUpperCase());
}

/** Stops are in the host's display order. Supply a shared order when ranking additional IDs across models. */
export function resolveThinkingStop(wish: string, stops: readonly string[], order: readonly string[] = defaultOrder): string | undefined {
  if (stops.includes(wish)) return wish;
  for (let i = order.indexOf(wish) - 1; i >= 0; i--) {
    if (stops.includes(order[i]!)) return order[i];
  }
  return stops[0];
}

export interface ComposerThinking {
  /** Accepted IDs for the selected (model, harness) pair, in display order. */
  stops: readonly string[];
  order?: readonly string[];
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
  effortPicker?: ReactNode;
  effortLabel?: string;
  effort?: ComposerEffort;
  onEffortChange?: (value: ComposerEffort) => void;
  thinking?: ComposerThinking;
  agentPicker?: ReactNode;
  modelPicker: ReactNode;
  harness?: ComposerModelPickerProps;
  runsOnPicker?: ReactNode;
  estimate?: ReactNode;
}

export function ComposerAgentTiles({ agents, value, onChange, onNew }: {
  agents: readonly Omit<ComposerChoice, "disabled">[];
  value: string;
  onChange: (value: string) => void;
  onNew?: () => void;
}) {
  return <div className="tc-tile-row"><SegmentedControl aria-label="Agent" size="lg" className="tc-agents" value={value} onValueChange={onChange}
    options={agents.map(agent => ({ value: agent.value, label: <span className="tc-tile">{choiceMark(agent, "agent", 28)}{agent.label}</span> }))} />
    {onNew && <button type="button" className="tc-tile tc-new" onClick={onNew}><span><Plus size={18} aria-hidden /></span>New</button>}
  </div>;
}

export function ComposerControls({
  agent, modelLabel, modelProvider, settingsSummary, effortPicker, effortLabel, effort, thinking,
  agentPicker, modelPicker, harness, runsOnPicker, estimate, onEffortChange,
}: ComposerControlsProps) {
  const phone = usePhone("(max-width: 560px)");
  const [open, setOpen] = useState(false);
  // The runner list replaces the menu's body in place; it is never a second menu.
  const [view, setView] = useState<"main" | "runner">("main");
  const runsOnRow = useRef<HTMLButtonElement>(null);
  const [savedWish, setSavedWish] = useState(thinking?.defaultWish ?? "medium");
  const wish = thinking?.wish ?? savedWish;
  const stops = thinking?.stops ?? legacyStops;
  const effective = thinking ? resolveThinkingStop(wish, stops, thinking.order) : effort === undefined ? undefined : legacyStops[effort];
  const report = thinking?.onChange;
  const lastReport = useRef<{ stop?: string } | null>(null);
  useEffect(() => {
    if (!report) { lastReport.current = null; return; }
    if (lastReport.current && lastReport.current.stop === effective) return;
    lastReport.current = { stop: effective };
    report(effective);
  }, [effective, report]);
  const useSlider = effortPicker === undefined && effective !== undefined;
  const level = effective === undefined ? 0 : stops.indexOf(effective);
  const currentEffort = effortPicker === null ? undefined : effortLabel ?? (useSlider ? thinkingStopLabel(effective) : undefined);
  const panelLabel = agent ? "Agent, model and thinking" : currentEffort ? "Model and thinking" : "Session settings";
  const summaryId = useId();
  const effortId = useId();
  const triggerName = [agent && `Agent ${agent.label}`, `model ${modelLabel}`, currentEffort && `thinking ${currentEffort}`].filter(Boolean).join(", ");
  const short = shortModelName(modelLabel, modelProvider);
  const meter = useSlider && <span className="tc-meter" aria-hidden>{stops.map((id, index) =>
    <i key={id} data-lit={index <= level} style={{ height: 6 + 8 * index / Math.max(1, stops.length - 1) }} />)}</span>;
  // The closed control: the agent's picture, the model's name, the thinking level in a quiet colour and one chevron.
  // A narrow composer drops the maker's prefix and draws the level as a small meter instead of cutting the name.
  const trigger = <button type="button" className="tc-control" title={settingsSummary == null ? triggerName : undefined}
    aria-label={settingsSummary == null ? triggerName : undefined}
    aria-labelledby={settingsSummary != null ? [summaryId, currentEffort && effortId].filter(Boolean).join(" ") : undefined}>
    {settingsSummary != null ? <span id={summaryId} className="tc-model-name">{settingsSummary}</span> : <>
      {agent ? <span className="tc-agent-pic">{choiceMark(agent, "agent", 24)}</span>
        : <ProductMark name={modelProvider ?? modelMaker(modelLabel)} size={20} decorative />}
      <span className="tc-model-name">{short !== modelLabel && <span className="tc-maker">{modelLabel.slice(0, modelLabel.length - short.length)}</span>}{short}</span>
    </>}
    {currentEffort && <span className="tc-level" id={effortId}>{currentEffort}</span>}
    {meter}
    <ChevronsUpDown size={16} aria-hidden />
  </button>;
  const choose = (index: number) => {
    const next = stops[index];
    if (next === undefined) return;
    if (thinking) { setSavedWish(next); thinking.onWishChange?.(next); }
    else onEffortChange?.(index as ComposerEffort);
  };
  const position = (index: number) => `calc(22px + (100% - 44px) * ${index / Math.max(1, stops.length - 1)})`;
  const reasoning = useSlider ? <div className="tc-fader">
    <div className="tc-fader-title">Thinking<strong>{currentEffort}</strong></div>
    <div className="tc-fader-scale" data-many={stops.length > 5} style={{ "--tc-fill": position(level) } as CSSProperties}>
      {stops.length === 1 ? <div className="tc-single-stop"><span data-slot="slider-track" />
        <span role="slider" aria-label="Thinking" aria-disabled="true" tabIndex={0} aria-valuemin={0} aria-valuemax={0}
          aria-valuenow={0} aria-valuetext={currentEffort} /></div> : <Slider aria-label="Thinking" min={0} max={stops.length - 1} step={1} value={[level]}
        formatValue={index => thinkingStopLabel(stops[index]!)} disabled={!thinking && !onEffortChange}
        onValueChange={([next]) => choose(next!)} />}
      <div className="tc-stops" aria-hidden>{stops.map((id, i) =>
        <span key={id} style={{ left: position(i) }} data-filled={i < level} />)}</div>
      <div className="tc-stop-labels" aria-hidden>{stops.map((id, i) =>
        <button key={id} type="button" tabIndex={-1} style={{ left: position(i) }} disabled={stops.length === 1 || (!thinking && !onEffortChange)}
          data-chosen={i === level} onClick={() => choose(i)}>{thinkingStopLabel(id)}</button>)}</div>
    </div>
    {estimate && <small>{estimate}</small>}
    {thinking && <small role="status">{wish !== effective && `${thinkingStopLabel(wish)} is not available on ${modelLabel}. Using ${currentEffort}.`}</small>}
  </div> : effortPicker;
  const runner = harness?.options.find(option => option.value === harness.value);
  const available = harness?.options.filter(option => !option.disabled).length ?? 0;
  const runsOn = runsOnPicker ?? (harness && <button ref={runsOnRow} type="button" className="tc-row" aria-label={`Runs on ${runner?.label ?? "choose a runner"}`}
    onClick={() => setView("runner")}>
    <span>Runs on</span>
    <span className="tc-row-value">{runner && choiceMark(runner, "agent", 20)}{runner?.label ?? "Choose"}</span>
    {harness.options.length > 1 && <small>{available === harness.options.length ? `${available} runners` : `${available} of ${harness.options.length}`}</small>}
  </button>);
  const back = () => { setView("main"); requestAnimationFrame(() => runsOnRow.current?.focus({ preventScroll: true })); };
  const content = view === "runner" && harness ? <RunnerList {...harness} onBack={back} autoFocus={!phone} /> : <InlineMenu.Provider value={{ runner: runner?.label, autoFocus: !phone }}>
    {agentPicker}{modelPicker}{(runsOn || reasoning) && <div className="tc-menu-foot">{runsOn}{reasoning}</div>}
  </InlineMenu.Provider>;
  const changeOpen = (next: boolean) => { setOpen(next); if (!next) setView("main"); };
  if (phone) return <Sheet open={open} onOpenChange={changeOpen}><SheetTrigger asChild>{trigger}</SheetTrigger>
    <SheetContent side="bottom" hideCloseButton aria-describedby={undefined} className="tc-settings tc-settings-sheet" onClickCapture={popControl}>
      <div className="tc-sheet-head"><SheetTitle className="tc-sheet-title">{panelLabel}</SheetTitle>
        <SheetClose asChild><button type="button" className="tc-back" aria-label="Close"><X size={18} aria-hidden /></button></SheetClose></div>{content}
    </SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={changeOpen}><PopoverTrigger asChild>{trigger}</PopoverTrigger>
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
