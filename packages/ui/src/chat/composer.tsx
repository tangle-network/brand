"use client";

import { useId } from "react";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { ArrowUp, ChevronDown, ChevronRight, Clock, Plus, Square } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuDetail, DropdownMenuItem, DropdownMenuPortal,
  DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuShortcut, DropdownMenuSub,
  DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger,
} from "../primitives/dropdown-menu";
import { Textarea } from "../primitives/input";
import { usePhone } from "../hooks/use-phone";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { SegmentedControl } from "../primitives/segmented-control";
import { Slider } from "../primitives/slider";
import { Wire } from "../story/run/wire";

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
export function ComposerAttachMenu({ actions, recent }: {
  actions: readonly ComposerAttachAction[];
  recent?: readonly ComposerAttachAction[];
}) {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-plus" aria-label="Add to chat"><Plus size={20} /></button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="start" collisionPadding={8} aria-label="Add to chat" className="tc-attach-menu">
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
  value: string;
  label: string;
  icon?: ReactNode;
  description?: string;
  disabled?: boolean;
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
      {option.icon}{option.label}{option.description && <DropdownMenuDetail>{option.description}</DropdownMenuDetail>}
    </DropdownMenuRadioItem>)}
  </DropdownMenuRadioGroup>;
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <button type="button" className="tc-model" aria-label={`Model ${selected?.label ?? "selection"}`}>
        {selected?.icon}{selected?.label ?? "Choose a model"}<ChevronRight size={16} />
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
    options={agents.map(agent => ({ value: agent.value, label: <span className="tc-tile">{agent.icon}{agent.label}</span> }))} />;
}

export function ComposerControls({
  agent, modelLabel, settingsSummary, effortPicker, effortLabel, effort,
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
  const trigger = (
    <button type="button" className="tc-control" aria-label={settingsSummary == null ? triggerName : undefined}
      aria-labelledby={settingsSummary != null ? summaryLabel : undefined}>
      {settingsSummary != null ? <span id={summaryId}>{settingsSummary}</span> : <>
        {agent?.icon}<strong>{agent?.label ?? modelLabel}</strong>
        {agent && <span className="tc-model-name">{modelLabel}</span>}
      </>}
      {useSlider ? <span className="tc-meter" aria-hidden>{composerEffortLabels.map((label, index) =>
        <i key={label} data-lit={index <= effort} style={{ height: 4 + index * 2 }} />)}</span>
        : currentEffort && <span id={effortId}>{currentEffort}</span>}
      <ChevronDown size={16} aria-hidden />
    </button>
  );
  const content = <>
    {agentPicker}{modelPicker}{runsOnPicker}
    {useSlider ? <div className="tc-fader">
      <div className="tc-fader-title">Thinking<strong>{currentEffort}</strong></div>
      <Slider aria-label="Thinking" min={0} max={4} step={1} value={[effort]}
        marks={[0, 1, 2, 3, 4]} formatValue={value => composerEffortLabels[value]!}
        disabled={!onEffortChange} onValueChange={([next]) => onEffortChange?.(next as ComposerEffort)} />
      {estimate && <small>{estimate}</small>}
    </div> : effortPicker}
  </>;
  if (phone) return <Sheet><SheetTrigger asChild>{trigger}</SheetTrigger>
    <SheetContent side="bottom" aria-describedby={undefined} className="tc-settings tc-settings-sheet">
      <SheetTitle className="mb-3 px-2">{panelLabel}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover><PopoverTrigger asChild>{trigger}</PopoverTrigger>
    <PopoverContent align="end" collisionPadding={8} className="tc-settings" aria-label={panelLabel}>{content}</PopoverContent>
  </Popover>;
}

export interface ChatComposerProps {
  /** Keep tools under the editor from the first frame, even with an empty draft. */
  layout?: "auto" | "stacked";
  value: string;
  onValueChange: (value: string) => void;
  onSend: () => void;
  /** Keep application-owned rich editing, mention handling and paste behavior inside this field. */
  editor?: ReactNode;
  /** Override Send and Stop for an application with steering, dictation or queued sends. */
  actions?: ReactNode;
  rootProps?: Omit<ComponentProps<"div">, "children">;
  attachMenu?: ReactNode;
  controls?: ReactNode;
  attachments?: ReactNode;
  /** Also enables send for an attachment-only message. */
  canSend?: boolean;
  /** A running turn accepts a draft while its send button becomes Stop. */
  running?: { status: ReactNode; onStop: () => void };
  placeholder?: string;
  inputProps?: Omit<ComponentProps<"textarea">, "value" | "defaultValue" | "onChange" | "placeholder" | "children">;
}

export function ChatComposer({ layout, value, onValueChange, onSend, editor, actions, rootProps, attachMenu, controls, canSend = Boolean(value.trim()), attachments, running, placeholder, inputProps }: ChatComposerProps) {
  return <div {...rootProps} className={["tc-composer", rootProps?.className].filter(Boolean).join(" ")} data-layout={layout} data-expanded={layout === "stacked" || Boolean(value || attachments)} data-working={Boolean(running)}>
    {running && <div className="tc-status" role="status">{running.status}</div>}
    {attachments && <div className="tc-attachments">{attachments}</div>}
    {attachMenu && <div className="tc-attach">{attachMenu}</div>}
    {editor ? <div className="tc-editor">{editor}</div> : <Textarea rows={1} aria-label="Message" {...inputProps} placeholder={placeholder ?? (running ? "Draft your next message…" : "Ask a question or describe a project…")}
      value={value} onChange={event => onValueChange(event.currentTarget.value)}
      onKeyDown={event => {
        inputProps?.onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 || event.key !== "Enter" || event.shiftKey) return;
        event.preventDefault();
        if (canSend && !running) onSend();
      }} />}
    <div className="tc-toolbar">{controls}
      {actions ?? <button type="button" className="tc-send" disabled={!running && !canSend}
        aria-label={running ? "Stop" : "Send message"} onClick={running?.onStop ?? onSend}>
        {running ? <Square size={14} fill="currentColor" /> : <ArrowUp size={20} />}
      </button>}
    </div>
  </div>;
}

export interface ChatSuggestionRowProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: ReactNode;
  time: string;
  cost: string;
}

export function ChatSuggestionRow({ icon, time, cost, children, className = "", ...props }: ChatSuggestionRowProps) {
  return <button type="button" className={`tc-suggestion ${className}`} {...props}>
    {icon && <span aria-hidden>{icon}</span>}<span>{children}</span>
    <small>{time} · {cost}</small>
  </button>;
}

export function RunningWorkStrip({ title, detail, team, state = "Working", action }: {
  title: ReactNode; detail: ReactNode; team?: ReactNode; state?: ReactNode; action: ReactNode;
}) {
  return <div className="tc-running">
    {team && <div className="tc-team">{team}</div>}
    <div className="tc-work-info"><strong>{title}</strong><small>{detail}</small></div>
    <span className="tc-work-state">{state}</span><div className="tc-work-action">{action}</div>
    <svg className="tc-wire" aria-hidden viewBox="0 0 760 4" preserveAspectRatio="none">
      <Wire d="M0 2H760" />
    </svg>
  </div>;
}
