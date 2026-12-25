"use client";

import { createContext, forwardRef, useContext, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { usePhone } from "../hooks/use-phone";
import { Button } from "../primitives/button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { ProductMark, modelMaker, modelName } from "../primitives/product-mark";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { Switch } from "../primitives/switch";
import {
  ChoiceMark, ChoiceRows, ChoiceWords, Price, WaitingRow, detailOf, useSections,
  type ChoiceKind, type ChoiceListProps, type ChoicePrice, type ChoiceSection, type ComposerChoice,
} from "./choice-list";
import type { ComposerMode, ComposerThinking } from "./composer";
import { ThinkingLevels, ThinkingMeter, useThinking, type ThinkingState } from "./thinking";

/** Inside a composer with two rows, the button for who answers shows logos in place of the model's name. */
export const TwoRows = createContext(false);

export interface AnswerControlProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  agent?: ComposerChoice | null;
  modelLabel: string;
  modelProvider?: string;
  modelIcon?: ReactNode;
  runsOn?: ComposerChoice;
  summary?: ReactNode;
  /** The level as bars. */
  meter?: ThinkingState;
  /** The level's name. Without a meter it is read as text. */
  level?: string;
  /** Ways of working that are on, by name. */
  running?: readonly ComposerMode[];
}

/** The button that says who answers and opens the panel. */
export const AnswerControl = forwardRef<HTMLButtonElement, AnswerControlProps>(function AnswerControl({
  agent, modelLabel, modelProvider, modelIcon, runsOn: program, summary, meter, level, running = [], ...button
}, ref) {
  const summaryId = useId();
  const levelId = useId();
  const joined = useContext(TwoRows);
  const runsOn = joined ? program : undefined;
  const maker = joined && Boolean(modelIcon || modelProvider);
  const name = modelName(modelLabel);
  return <button type="button" {...button} ref={ref} className="tc-control"
    aria-label={summary == null ? [agent && `Agent ${agent.label}`, modelLabel && `model ${modelLabel}`, runsOn && `runs on ${runsOn.label}`,
      level && `thinking ${level}`, ...running.map(mode => mode.label)].filter(Boolean).join(", ") : undefined}
    title={[agent?.label, modelLabel, runsOn?.label, level && `${level} thinking`].filter(Boolean).join(" · ")}
    aria-labelledby={summary != null ? [summaryId, level && levelId].filter(Boolean).join(" ") : undefined}>
    {joined && <span className="tc-joined">
      {agent && <ChoiceMark choice={agent} kind="agent" />}
      {maker && <ChoiceMark choice={{ value: modelLabel, label: modelLabel, provider: modelProvider, icon: modelIcon }} kind="model" />}
      {runsOn && <ChoiceMark choice={runsOn} kind="program" />}
    </span>}
    {summary != null ? <span id={summaryId}>{summary}</span> : joined ? <>
      <strong>{agent?.label ?? name}</strong>
      {agent && !maker && modelLabel && <span className="tc-model-name">{name}</span>}
    </> : <>
      {agent && <span className="tc-agent-name"><ChoiceMark choice={agent} kind="agent" /><strong>{agent.label}</strong></span>}
      {!agent && <ProductMark name={modelProvider ?? modelMaker(modelLabel)} size={24} decorative />}
      <span className="tc-model-name">{name}</span>
    </>}
    {meter && level ? <><ThinkingMeter {...meter} /><span className="sr-only" id={levelId}>{level}</span></> : level && <span id={levelId}>{level}</span>}
    {running.map(mode => <span key={mode.id} className="tc-running-mode">{mode.label}</span>)}
    <ChevronDown size={16} aria-hidden />
  </button>;
});

/** One way of working: a switch, or a row that goes to the agent that has it. */
export function ModeRow({ label, description, on, onChange, agent }: ComposerMode) {
  const id = useId();
  const text = <span className="tc-option-title"><span id={id}>{label}</span><small id={`${id}-does`}>{description}</small></span>;
  if (agent) return <button type="button" className="tc-model tc-mode" aria-label={`${label} on ${agent.label}`} aria-describedby={`${id}-does`}
    onClick={() => onChange(true)}>
    {text}<span className="tc-mode-agent"><ChoiceMark choice={agent} kind="agent" />{agent.label}</span>
  </button>;
  return <label className="tc-model tc-mode">
    {text}<Switch checked={on} onCheckedChange={onChange} aria-labelledby={id} aria-describedby={`${id}-does`} />
  </label>;
}

/** What one of the panel's lists holds. */
export type PanelChoices = Pick<ChoiceListProps, "value" | "options" | "groups" | "onChange" | "note" | "onQuery">;

export interface ChoicePanelProps {
  /** Leave it out in a chat with one agent. The only agent of a host is named on the button, without a row to change it. */
  agent?: PanelChoices;
  model: PanelChoices & Pick<ChoiceListProps, "loading" | "error" | "onRetry" | "noMatches">;
  /** The coding agent the model works in. Its list opens from the list of models. */
  program?: PanelChoices;
  thinking?: ComposerThinking;
  /** Rows under the thinking line. */
  modes?: readonly ComposerMode[];
  onNewAgent?: () => void;
  /** What stops the next answer, and the one button that settles it. */
  trouble?: {
    /** It replaces the second line of the model's row, or stands alone while there is no model. */
    line?: string;
    label: string;
    /** What the model the button changes to costs. */
    price?: string | ChoicePrice;
    onPress: () => void;
  };
  /** The program this chat was started in, when it no longer runs. Only its row and the button show. */
  gone?: ComposerChoice;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
}

type View = "rest" | "any" | ChoiceKind;
const chosen = ({ value, options = [], groups = [] }: PanelChoices) =>
  [...options, ...groups.flatMap(group => group.options)].find(choice => choice.value === value && !choice.onOpen);
const count = (choices?: PanelChoices) => (choices?.options?.length ?? 0) + (choices?.groups ?? []).reduce((sum, group) => sum + group.options.length, 0);
/** Below this much room over the message, the panel opens on the side with more of it. */
const ROOM = 420, GAP = 8, WIDTH = 400;

/** Who answers, on which model, and how hard it thinks. The button in the composer opens one small panel over it, or a sheet
 *  on a phone. A list opens in the panel's own place, a choice closes it, and typing finds any agent, model or program. */
export function ChoicePanel({ agent, model, program, thinking, modes = [], onNewAgent, trouble, gone, onOpenChange, defaultOpen = false }: ChoicePanelProps) {
  const phone = usePhone("(max-width: 560px)");
  const [open, setOpen] = useState(defaultOpen);
  const [view, setView] = useState<View>("rest");
  const [typed, setTyped] = useState("");
  const [place, setPlace] = useState<{ side: "top" | "bottom"; alignOffset: number }>({ side: "top", alignOffset: 0 });
  const control = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const answered = useRef(false);

  const who = agent && chosen(agent);
  const crew = agent && (count(agent) > 1 || onNewAgent) ? agent : undefined;
  const quiet = Boolean(model.loading || model.error != null || (!count(model) && !model.value));
  const what = chosen(model) ?? (model.value ? { value: model.value, label: model.value } : undefined);
  const where = program && chosen(program);
  const state = useThinking(thinking, what?.label ?? "This model");
  const running = modes.filter(mode => mode.on && !mode.agent);
  const setBy = running.find(mode => mode.setsThinking);

  const change = (next: boolean) => {
    if (next) {
      box.current = control.current?.closest<HTMLElement>(".tc-composer") ?? control.current;
      const at = box.current?.getBoundingClientRect();
      // It keeps to one side while its lists come and go.
      if (at) setPlace({ side: at.top >= ROOM || at.top >= innerHeight - at.bottom ? "top" : "bottom", alignOffset: Math.min(0, innerWidth - GAP - WIDTH - at.left) });
      answered.current = false;
      setView("rest");
    }
    setOpen(next);
    onOpenChange?.(next);
  };
  useLayoutEffect(() => { if (defaultOpen) change(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** A choice is the end of it: the message can be typed. */
  const done = () => { answered.current = true; change(false); };
  const go = (next: View, letters = "") => { setTyped(letters); setView(next); };
  const back = () => go(view === "program" ? "model" : "rest");

  // The list that opened takes the focus, and going back returns it to the row that opened the list. On a phone the
  // search waits for a tap: its keyboard would cover the rows.
  const shown = useRef<View>("rest");
  useLayoutEffect(() => {
    const from = shown.current, panel = body.current;
    shown.current = view;
    if (!panel || from === view) return;
    const input = panel.querySelector("input"), rows = panel.querySelector<HTMLElement>(".tc-choices-rows");
    const target = view === "rest" ? panel.querySelector<HTMLElement>(`[data-opens="${from === "agent" ? "agent" : "model"}"]`) ?? panel.querySelector("button")
      : phone && view !== "any" ? rows : input ?? rows;
    target?.focus({ preventScroll: true });
    if (target === input && typed) input?.setSelectionRange(typed.length, typed.length);
  }, [view]); // eslint-disable-line react-hooks/exhaustive-deps

  const agents = useSections("agent", crew ?? { value: "", onChange: () => {} });
  const models = useSections("model", model);
  const programs = useSections("program", program ?? { value: "", onChange: () => {} });
  const all = useMemo((): ChoiceSection[] => [...agents, ...models, ...programs.map(section => ({ ...section,
    options: section.options.map(choice => ({ ...choice, description: choice.description ?? "The program it works in" })) }))], [agents, models, programs]);

  const keys = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || view !== "rest") return;
    const radio = (event.target as Element).closest('[role="radiogroup"]');
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const stops = [...body.current!.querySelectorAll<HTMLElement>('button:not([tabindex="-1"], :disabled)')];
      const at = stops.indexOf(document.activeElement as HTMLElement), step = event.key === "ArrowDown" ? 1 : -1;
      event.preventDefault();
      event.stopPropagation();
      stops[(at + step + stops.length) % stops.length]?.focus();
    } else if (!radio && event.key.length === 1 && /\S/.test(event.key) && !event.metaKey && !event.ctrlKey && !event.altKey && !gone && !quiet) {
      event.preventDefault();
      go("any", event.key);
    }
  };

  const list = view !== "rest";
  const escape = (event: Event) => { if (list) { event.preventDefault(); back(); } };
  const settle = trouble && <Button size="lg" className="tc-panel-settle" data-alone={trouble.price ? undefined : ""} onClick={() => { done(); trouble.onPress(); }}>
    <span>{trouble.label}</span>{trouble.price && <Price price={trouble.price} />}</Button>;
  const row = (kind: "agent" | "model", choice: ComposerChoice, detail = detailOf(choice, kind), wrong = Boolean(choice.trouble)) =>
    <button type="button" className="tc-choice" data-opens={kind} data-trouble={wrong ? "" : undefined} aria-haspopup="listbox" onClick={() => go(kind)}>
      <ChoiceWords choice={choice} kind={kind} detail={detail} /><ChevronDown size={18} aria-hidden /></button>;
  const rest = () => gone ? <><div className="tc-choice" data-trouble=""><ChoiceWords choice={gone} kind="program" /></div>{settle}</> : <>
    {crew && row("agent", who ?? { value: "", label: "Choose an agent" })}
    {model.loading ? <><p role="status" className="sr-only">Loading models…</p><WaitingRow /></>
      : model.error != null ? <><p role="alert" className="tc-choices-say">{model.error || "Couldn’t load the models."}</p>
        {model.onRetry && <Button size="lg" className="tc-panel-settle" data-alone="" onClick={model.onRetry}>Try again</Button>}</>
      : what || !trouble?.line ? <>{row("model", what ?? { value: "", label: "Choose a model" }, what && (trouble?.line ?? what.trouble ?? (where && `Works in ${where.label}`)),
          Boolean(trouble?.line || what?.trouble))}{settle}</>
        : <><p role="alert" className="tc-choices-say">{trouble.line}</p>{settle}</>}
    {!quiet && thinking && <ThinkingLevels {...state} setBy={setBy?.label} />}
    {!quiet && modes.length > 0 && <div className="tc-modes">{modes.map(mode => <ModeRow key={mode.id} {...mode} />)}</div>}
  </>;
  const rows = () => {
    if (view === "any") return <ChoiceRows key="any" kind="model" searchable sections={all} find={crew ? "Find an agent or a model" : "Find a model"} typed={typed}
      hold={470} noMatches={query => `Nothing here is called “${query}”.`} onQuery={agent?.onQuery} onBack={back} onCleared={back} onDone={done} />;
    if (view === "agent") return <ChoiceRows key="agent" kind="agent" sections={agents} note={agent?.note} onQuery={agent?.onQuery} onBack={back} onDone={done}
      aside={onNewAgent && <button type="button" className="tc-choices-aside" onClick={() => { done(); onNewAgent(); }}><Plus size={18} aria-hidden />New agent</button>} />;
    if (view === "program") return <ChoiceRows key="program" kind="program" sections={programs} note={program?.note} onBack={back} onDone={done} />;
    return <ChoiceRows key="model" kind="model" sections={models} note={model.note} loading={model.loading} error={model.error} onRetry={model.onRetry} noMatches={model.noMatches} onBack={back} onDone={done}
      aside={where && count(program) > 1 && <button type="button" className="tc-choices-aside" aria-haspopup="listbox" aria-label={`Works in ${where.label}. Change`} title="The program it works in" onClick={() => go("program")}>
        <ChoiceMark choice={where} kind="program" />{where.label}<ChevronDown size={18} aria-hidden /></button>} />;
  };
  const content = <div ref={body} className="tc-panel-body" onKeyDown={keys}>{view === "rest" ? rest() : rows()}</div>;
  const title = crew ? "Agent, model and thinking" : "Model and thinking";
  const button = <AnswerControl ref={control} agent={who} modelLabel={quiet ? "" : what?.label ?? ""} modelProvider={quiet || !what ? undefined : what.provider ?? modelMaker(what.value)}
    modelIcon={quiet ? undefined : what?.icon} runsOn={quiet ? undefined : gone ?? where} meter={state} level={quiet || gone || setBy ? undefined : state.label} running={running} />;
  if (phone) return <Sheet open={open} onOpenChange={change}><SheetTrigger asChild>{button}</SheetTrigger>
    <SheetContent side="bottom" hideCloseButton aria-describedby={undefined} className="tc-panel tc-panel-sheet" onEscapeKeyDown={escape}>
      <SheetTitle className="sr-only">{title}</SheetTitle>{content}
    </SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={change}>
    <PopoverAnchor virtualRef={box as { current: HTMLElement }} />
    <PopoverTrigger asChild>{button}</PopoverTrigger>
    <PopoverContent {...place} align="start" sideOffset={GAP} avoidCollisions={false} collisionPadding={GAP} aria-label={title} className="tc-panel" onEscapeKeyDown={escape}
      onCloseAutoFocus={event => {
        const message = answered.current && box.current?.querySelector<HTMLElement>(":scope > textarea, [contenteditable='true']");
        const { activeElement, body: page } = document;
        const elsewhere = activeElement && activeElement !== page && !(event.currentTarget as HTMLElement).contains(activeElement);
        if (message && !elsewhere) { event.preventDefault(); message.focus({ preventScroll: true }); }
      }}>{content}</PopoverContent>
  </Popover>;
}
