"use client";

import { useId } from "react";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { ArrowUp, ChevronDown, Clock, FileText, Plus, Square, X } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuDetail, DropdownMenuItem, DropdownMenuPortal,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { ProductMark, modelMaker, productMarkId } from "../primitives/product-mark";
import { Textarea } from "../primitives/input";
import { usePhone } from "../hooks/use-phone";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { SegmentedControl } from "../primitives/segmented-control";
import { Slider } from "../primitives/slider";
import { Wire } from "../story/run/wire";
import { inertAttribute } from "../lib/inert-attribute";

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
    <DropdownMenuContent align="start" collisionPadding={8} aria-label={label} className="tc-attach-menu">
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
  value: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  disabled?: boolean;
}

function choiceMark(choice: ComposerChoice, kind: "agent" | "model", size = 18) {
  const name = kind === "agent"
    ? productMarkId(choice.value) ?? choice.label
    : choice.provider ?? productMarkId(modelMaker(choice.value)) ?? modelMaker(choice.label);
  return <span className="tc-choice-mark" aria-hidden="true">{choice.icon ?? <ProductMark name={name} size={size} />}</span>;
}

export interface ComposerModelPickerProps {
  value: string;
  options: readonly ComposerChoice[];
  olderModels?: readonly ComposerChoice[];
  onChange: (id: string) => void;
}

export function ComposerModelPicker({ value, options, olderModels, onChange }: ComposerModelPickerProps) {
  const selected = [...options, ...(olderModels ?? [])].find(option => option.value === value);
  const choices = (items: readonly ComposerChoice[]) => <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
    {items.map(option => <DropdownMenuRadioItem key={option.value} value={option.value} disabled={option.disabled} textValue={option.label}>
      {choiceMark(option, "model")}{option.label}{option.description && <DropdownMenuDetail>{option.description}</DropdownMenuDetail>}
    </DropdownMenuRadioItem>)}
  </DropdownMenuRadioGroup>;
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-model" aria-label={`Model ${selected?.label ?? "selection"}`}>
        {selected && choiceMark(selected, "model")}<span>{selected?.label ?? "Choose a model"}</span><ChevronDown size={14} aria-hidden />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent aria-label="Models" collisionPadding={8} className="tc-model-menu">
      {choices(options)}
      {olderModels && olderModels.length > 0 && <DropdownMenuSub>
        <DropdownMenuSubTrigger><Clock size={16} />Older models</DropdownMenuSubTrigger>
        <DropdownMenuPortal><DropdownMenuSubContent collisionPadding={8} className="tc-model-menu" aria-label="Older models">
          {choices(olderModels)}
        </DropdownMenuSubContent></DropdownMenuPortal>
      </DropdownMenuSub>}
    </DropdownMenuContent>
  </DropdownMenu>;
}

export const composerEffortLabels = ["Off", "Quick", "Standard", "Extended", "Extra"] as const;
export type ComposerEffort = 0 | 1 | 2 | 3 | 4;

export interface ComposerControlsProps {
  agent?: ComposerChoice | null;
  modelLabel: string;
  modelProvider?: string;
  /** Show separate desktop switches or gather settings behind one trigger. Phones use the sheet. */
  layout?: "strip" | "grouped";
  /** Application-owned trigger content, such as the current workspace profile. */
  settingsSummary?: ReactNode;
  /** Supply a model-specific picker, or null when the model has no reasoning control. */
  effortPicker?: ReactNode;
  /** Current application-defined effort, including a selection outside the offered levels. */
  effortLabel?: string;
  effort?: ComposerEffort;
  onEffortChange?: (value: ComposerEffort) => void;
  /** Supply the application's existing ChoicePicker when it owns agent search or availability. */
  agentPicker?: ReactNode;
  /** Use ComposerModelPicker for a catalog with a second level, or pass a catalog-owned picker. */
  modelPicker: ReactNode;
  /** Application-owned harness ChoicePicker. */
  runsOnPicker?: ReactNode;
  estimate?: ReactNode;
}

export function ComposerAgentTiles({ agents, value, onChange }: {
  agents: readonly Omit<ComposerChoice, "disabled">[];
  value: string;
  onChange: (value: string) => void;
}) {
  return <SegmentedControl aria-label="Agent" size="lg" className="tc-agents" value={value} onValueChange={onChange}
    options={agents.map(agent => ({ value: agent.value, label: <span className="tc-tile">{choiceMark(agent, "agent", 28)}{agent.label}</span> }))} />;
}

export function ComposerControls({
  agent, modelLabel, modelProvider, layout = "strip", settingsSummary, effortPicker, effortLabel, effort,
  agentPicker, modelPicker, runsOnPicker, estimate, onEffortChange,
}: ComposerControlsProps) {
  const phone = usePhone("(max-width: 560px)");
  const useSlider = effortPicker === undefined && effort !== undefined;
  const currentEffort = effortPicker === null ? undefined : effortLabel ?? (useSlider ? composerEffortLabels[effort] : undefined);
  const panelLabel = agent && currentEffort ? "Agent, model and thinking" : "Session settings";
  const summaryId = useId();
  const effortId = useId();
  const summaryLabel = !useSlider && currentEffort ? `${summaryId} ${effortId}` : summaryId;
  const triggerName = [agent && `Agent ${agent.label}`, `model ${modelLabel}`, currentEffort && `thinking ${currentEffort}`].filter(Boolean).join(", ");
  const meter = useSlider && <span className="tc-meter" aria-hidden>{composerEffortLabels.map((label, index) =>
    <i key={label} data-lit={index <= effort} style={{ height: 4 + index * 2 }} />)}</span>;
  const trigger = (
    <button type="button" className="tc-control" aria-label={settingsSummary == null ? triggerName : undefined}
      aria-labelledby={settingsSummary != null ? summaryLabel : undefined}>
      {settingsSummary != null ? <span id={summaryId}>{settingsSummary}</span> : <>
        {agent && <span className="tc-agent-name">{choiceMark(agent, "agent")}<strong>{agent.label}</strong></span>}
        <span className="tc-model-name"><span aria-hidden><ProductMark name={modelProvider ?? modelMaker(modelLabel)} size={16} /></span><span>{modelLabel}</span></span>
      </>}
      {meter || (currentEffort && <span id={effortId}>{currentEffort}</span>)}
      <ChevronDown size={14} aria-hidden />
    </button>
  );
  const reasoning = useSlider ? <div className="tc-fader">
    <div className="tc-fader-title">Thinking<strong>{currentEffort}</strong></div>
    <Slider aria-label="Thinking" min={0} max={4} step={1} value={[effort]}
      marks={[0, 1, 2, 3, 4]} formatValue={value => composerEffortLabels[value]!}
      disabled={!onEffortChange} onValueChange={([next]) => onEffortChange?.(next as ComposerEffort)} />
    {estimate && <small>{estimate}</small>}
  </div> : effortPicker;
  const content = <>{agentPicker}{modelPicker}{runsOnPicker}{reasoning}</>;
  if (phone) return <Sheet><SheetTrigger asChild>{trigger}</SheetTrigger>
    <SheetContent side="bottom" aria-describedby={undefined} className="tc-settings tc-settings-sheet">
      <SheetTitle className="mb-3 px-2">{panelLabel}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  if (layout === "strip" && agent && settingsSummary == null && runsOnPicker == null) {
    const agentLabel = <>{choiceMark(agent, "agent")}<strong>{agent.label}</strong></>;
    return <div className="tc-strip" role="group" aria-label="Session settings">
      {agentPicker ? <Popover>
        <PopoverTrigger asChild><button type="button" className="tc-control" aria-label={`Agent ${agent.label}`}>
          {agentLabel}<ChevronDown size={14} aria-hidden />
        </button></PopoverTrigger>
        <PopoverContent align="start" collisionPadding={8} className="tc-settings" aria-label="Agent">{agentPicker}</PopoverContent>
      </Popover> : <span className="tc-control tc-readonly">{agentLabel}</span>}
      {modelPicker}
      {useSlider ? <Popover>
        <PopoverTrigger asChild><button type="button" className="tc-control" aria-label={`Thinking ${currentEffort}`}>
          {meter}<span>{currentEffort}</span><ChevronDown size={14} aria-hidden />
        </button></PopoverTrigger>
        <PopoverContent align="start" collisionPadding={8} className="tc-settings" aria-label="Thinking">{reasoning}</PopoverContent>
      </Popover> : effortPicker}
    </div>;
  }
  return <Popover><PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent align="end" collisionPadding={8} className="tc-settings" aria-label={panelLabel}>{content}</PopoverContent>
  </Popover>;
}

/** Spring pulses during work, orbit traces a ring, and still keeps status stationary. */
export type ChatWorkMotion = "spring" | "orbit" | "still";

function WorkOrbit() {
  return <svg aria-hidden="true" className="tc-orbit"><rect pathLength={100} /></svg>;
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
  const buttonLabel = running ? stopLabel : actionLabel ?? labels.action;
  const primary = <button type="button" className="tc-send" data-send-tone={actionTone}
    disabled={running ? disabled : !ready} aria-label={buttonLabel} title={buttonLabel} onClick={running?.onStop ?? onSend}>
    {running ? <Square size={14} fill="currentColor" /> : <ArrowUp size={20} />}
    {showActionLabel && <span>{buttonLabel}</span>}
  </button>;
  return <div {...rootProps} className={["tc-composer", rootProps?.className].filter(Boolean).join(" ")}
    data-variant={variant} data-expanded={Boolean(value || attachments || files?.length)} data-motion={motion} data-working={Boolean(running)}>
    {running && motion === "orbit" && <WorkOrbit />}
    {context && <div className="tc-context">{context}</div>}
    {running && <div className="tc-status" role="status">{running.status}</div>}
    {error && <div className="tc-error" id={errorId} role="alert">{error}</div>}
    {(attachments != null ? Boolean(attachments) : Boolean(files?.length)) && <div className="tc-attachments">{tickets}</div>}
    {editor ? <div className="tc-editor" {...inertAttribute(disabled)}>{editor}</div> : <Textarea rows={1} aria-label={labels.editor} {...inputProps}
      disabled={locked} aria-invalid={error ? true : inputProps?.["aria-invalid"]} aria-describedby={description}
      placeholder={placeholder ?? (running && variant === "chat" ? "Draft your next message…" : labels.placeholder)}
      value={value} onChange={event => onValueChange(event.currentTarget.value)}
      onKeyDown={event => {
        inputProps?.onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.key !== "Enter" || event.shiftKey) return;
        if (variant === "post" && !event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        if (ready && !running && !event.repeat) onSend();
      }} />}
    {attachMenu && <div className="tc-attach" {...inertAttribute(disabled)}>{attachMenu}</div>}
    <div className="tc-toolbar" {...inertAttribute(disabled)}>{controls}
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
  agents?: readonly string[];
  motion?: ChatWorkMotion;
  state?: ReactNode;
  action: ReactNode;
}

export function RunningWorkStrip({ title, detail, compactDetail, team, agents, motion = "spring", state = "Working", action }: RunningWorkStripProps) {
  const visibleAgents = agents?.slice(0, 3);
  return <div className="tc-running" data-motion={motion}>
    {(team || Boolean(visibleAgents?.length)) && <div className="tc-team">{team ?? <>
      {visibleAgents?.map((agent, index) => <ProductMark key={`${agent}-${index}`} name={agent} size={20} />)}
      {agents && agents.length > 3 && <small aria-label={agents.slice(3).join(", ")}>+{agents.length - 3}</small>}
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
