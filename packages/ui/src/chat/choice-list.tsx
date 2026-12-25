"use client";

import { createContext, useContext, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactElement, ReactNode, RefObject } from "react";
import { Command } from "cmdk";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { usePhone } from "../hooks/use-phone";
import { fieldPresentation } from "../lib/control-presentation";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { ProductMark, modelMaker, modelName, productMarkId, productMarkLabel } from "../primitives/product-mark";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { moveTarget } from "../primitives/virtual-command";
import { VirtualList } from "../primitives/virtual-list";

export interface ComposerChoice {
  /** Maker ID for a model whose catalog key or display name is ambiguous. */
  provider?: string;
  /** Catalog product for a separately named agent record. */
  productId?: string;
  makerLabel?: string;
  /** The amount and its unit, such as "$0.30/M". */
  price?: string;
  /** Host-formatted leaving date, e.g. "23 Dec". */
  leaving?: string;
  value: string;
  label: string;
  icon?: ReactNode;
  /** The row's second line: whether the choice can be used, or why not. A few words, said once. */
  description?: string;
  disabled?: boolean;
  /** More words a search finds the row by. */
  keywords?: string;
}

/** A section of the list under a quiet heading. */
export interface ComposerChoiceGroup {
  key: string;
  label?: string;
  options: readonly ComposerChoice[];
}

/** The product's logo in the square the surrounding class gives it. A host's own icon fills the same square. */
export function ChoiceMark({ choice, kind }: { choice: ComposerChoice; kind: "agent" | "model" }) {
  const name = kind === "agent"
    ? choice.label
    : choice.provider ?? productMarkId(modelMaker(choice.value)) ?? modelMaker(choice.label);
  return <span className="tc-choice-mark" data-kind={kind} aria-hidden="true">{choice.icon ?? (choice.value !== "" &&
    <ProductMark name={name} seed={kind === "agent" ? choice.value : undefined} productId={choice.productId} size="var(--tc-mark)" decorative />)}</span>;
}

/** The second line. A model with nothing to say about its use names its maker. */
function detailOf(choice: ComposerChoice, kind: "agent" | "model") {
  if (choice.leaving) return `Leaving ${choice.leaving}`;
  if (choice.description || kind === "agent" || choice.value === "") return choice.description;
  const maker = productMarkLabel(choice.makerLabel ?? choice.provider ?? modelMaker(choice.value));
  return maker === choice.value ? undefined : maker;
}

function Price({ price }: { price: string }) {
  const unit = price.indexOf("/");
  return <span className="tc-choice-price">{unit < 0 ? price : <>{price.slice(0, unit)}<small>{price.slice(unit)}</small></>}</span>;
}

/** Punctuation is not part of a name here: "gpt 5" finds "GPT-5". */
const searchText = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const offerable = (choice: ComposerChoice) => Number(!choice.disabled);
/** What can be used comes first. Otherwise the host's order stands. */
const usableFirst = (choices: readonly ComposerChoice[]) => [...choices].sort((a, b) => offerable(b) - offerable(a));

/** A line that does not fit says the rest in its tooltip. One that fits has none. */
function nameCutText(event: PointerEvent<HTMLElement>) {
  const line = (event.target as Element).closest<HTMLElement>(".tc-choice-name, .tc-choice-detail");
  if (line) line.title = line.scrollWidth > line.clientWidth || line.scrollHeight > line.clientHeight + 4 ? line.textContent ?? "" : "";
}

export interface ChoiceListProps {
  kind: "agent" | "model";
  value: string;
  options?: readonly ComposerChoice[];
  /** Shown after `options`, each under its label. */
  groups?: readonly ComposerChoiceGroup[];
  onChange: (value: string) => void;
  /** Heads the list: what a choice does beyond the change itself, such as "Another agent starts a new chat". */
  note?: string;
  /** Loading comes before a failure, and a failure before the rows. */
  loading?: boolean;
  /** Any string is a failure, an empty one included. */
  error?: string | null;
  onRetry?: () => void;
  /** Replaces the line a search without a match shows. */
  noMatches?: (query: string) => ReactNode;
  /** One line below the list: how it is paid, and the product's own link. */
  footer?: ReactNode;
}

type Row = { key: string; group: string; heading?: string; choice?: ComposerChoice; position?: number };
const keyOf = (row: Row) => row.key;
const heightOf = (row: Row) => row.choice ? 62 : 34;
const itemOf = (choice: ComposerChoice) => `choice:${choice.value}`;
/** A list that fills a few screens is drawn whole. A longer one draws the rows in view. */
const DRAWN_WHOLE = 40;

const nouns = { model: ["Find a model", "models"], agent: ["Find an agent", "agents"] } as const;

/** The one list a model or a coding agent is chosen from. Each row is two lines tall: the logo as tall as both, the name
 *  over whether it can be used, and the price. The composer, forms and settings all open it. */
export function ChoiceList({ kind, value, options = [], groups = [], onChange, note, loading, error, onRetry, noMatches, footer }: ChoiceListProps) {
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [find, many] = nouns[kind];
  const sections = useMemo(() => {
    const listed = [{ key: "", label: undefined, options }, ...groups].filter(group => group.options.length)
      .map(group => ({ ...group, options: usableFirst(group.options) }));
    // A maker with nothing to offer here goes after the ones that can be used.
    return listed.sort((a, b) => offerable(b.options[0]!) - offerable(a.options[0]!));
  }, [options, groups]);
  const all = useMemo(() => sections.flatMap(group => group.options), [sections]);
  const words = useMemo(() => new Map(all.map(choice => [choice,
    searchText([choice.label, choice.value, choice.provider, choice.makerLabel, choice.description, choice.keywords].join(" "))])), [all]);
  const { rows, count, usable } = useMemo(() => {
    const terms = searchText(query).split(" ").filter(Boolean);
    // A search answers in one list without headings.
    const shown: readonly ComposerChoiceGroup[] = !terms.length ? sections
      : [{ key: "found", options: usableFirst(all.filter(choice => terms.every(term => words.get(choice)!.includes(term)))) }];
    const rows: Row[] = [], usable: { value: string; group?: { value: string; label: string } }[] = [];
    let count = 0;
    for (const group of shown) {
      if (group.label) rows.push({ key: `heading:${group.key}`, group: group.key, heading: group.label });
      for (const choice of group.options) {
        rows.push({ key: `${group.key}:${itemOf(choice)}`, group: group.label ? group.key : "", choice, position: ++count });
        if (!choice.disabled) usable.push({ value: itemOf(choice), group: group.label ? { value: group.key, label: group.label } : undefined });
      }
    }
    return { rows, count, usable };
  }, [sections, all, words, query]);
  const searchable = kind === "model" || all.length > 8;
  const failed = error != null;
  // It opens at the choice in use, or at the top when that one cannot be used and another is wanted.
  const [highlight, setHighlight] = useState<string | undefined>(`choice:${value}`);
  const [moves, setMoves] = useState(0);
  const active = usable.some(item => item.value === highlight) ? highlight : usable[0]?.value;
  const target = rows.find(row => row.choice && itemOf(row.choice) === active)?.key;
  const scroller = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const idOf = (item: string) => `${prefix}-${encodeURIComponent(item)}`;
  const activeId = active && idOf(active);
  const move = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    const next = moveTarget(usable, active, event, true);
    if (!next) return;
    event.preventDefault();
    setMoves(count => count + 1);
    setHighlight(next);
  };
  const search = (next: string) => { setQuery(next); setHighlight(next ? undefined : `choice:${value}`); setMoves(count => count + 1); };
  const state = loading ? "loading" : failed ? "failed" : "ready";
  return <Command className="tc-choices" shouldFilter={false} vimBindings={false} label={find} data-state={state}
    value={active ?? ""} onValueChange={next => { if (usable.some(item => item.value === next)) setHighlight(next); }} onKeyDown={move}>
    {searchable && <label className="tc-choices-search"><Search size={18} aria-hidden />
      <Command.Input asChild ref={input} placeholder={find} value={query} onValueChange={search}>
        <input aria-activedescendant={activeId} />
      </Command.Input></label>}
    {note && <p className="tc-choices-note">{note}</p>}
    <Command.List ref={scroller} className="tc-choices-rows" label={kind === "model" ? "Models" : "Agents"} onPointerOver={nameCutText}>
      {loading ? <>
        <p role="status" className="sr-only">Loading {many}…</p>
        {Array.from({ length: 6 }, (_, row) => <div key={row} className="tc-choice tc-choice-waiting" aria-hidden><i /><span><i /><i /></span></div>)}
      </> : failed ? <div role="alert" className="tc-choices-say">
        <p>{error || `Couldn’t load the ${many}.`}</p>
        {onRetry && <button type="button" onClick={() => { input.current?.focus(); onRetry(); }}>Retry</button>}
      </div> : count ? <VirtualList items={rows} keyOf={keyOf} estimate={heightOf} overscan={240} scroller={scroller} virtualize={count > DRAWN_WHOLE}
        target={target} targetRevision={moves} targetAlign="nearest" keepMounted={target}
        groups={{ keyOf: row => row.group, render: (key, children) => key
          ? <div role="group" aria-label={rows.find(row => row.group === key && row.heading)?.heading}>{children}</div> : children }}
        render={({ heading, choice, position }) => {
          if (!choice) return <div cmdk-group-heading="" aria-hidden>{heading}</div>;
          const detail = detailOf(choice, kind);
          return <Command.Item asChild value={itemOf(choice)} disabled={choice.disabled} onSelect={() => onChange(choice.value)}>
            <div id={idOf(itemOf(choice))} className="tc-choice" data-choice={choice.value} aria-checked={choice.value === value}
              aria-posinset={position} aria-setsize={count}>
              <ChoiceMark choice={choice} kind={kind} />
              <span className="tc-choice-words"><span className="tc-choice-name" title={choice.label}>{kind === "model" ? modelName(choice.label) : choice.label}</span>
                {detail && <small className="tc-choice-detail">{detail}</small>}</span>
              {choice.price && <Price price={choice.price} />}
            </div>
          </Command.Item>;
        }} />
      : <p role="status" className="tc-choices-say">{!all.length ? `No ${many} available.`
        : noMatches?.(query.trim()) ?? (kind === "model" ? "No model matches. Try a maker, such as DeepSeek." : "No agent matches.")}</p>}
    </Command.List>
    {footer && <div className="tc-choices-foot">{footer}</div>}
  </Command>;
}

const GAP = 8;
/** One more line of a footer, which often waits for an account to be read. */
const FOOTER_LINE = 36;

/** Keeps the list on the screen: beside its row when there is room, else under its trigger, moved up over it until it
 *  fits. Its top is fixed on opening, so nothing moves under a hand: a search may shorten the list, and a footer may
 *  grow by a line. One that grows by more takes its room from the rows (`--tc-room`). */
function Place({ anchor, beside, state, onPlace }: {
  anchor: RefObject<HTMLElement | null>; beside: boolean; state: string; onPlace: (place: ListPlace) => void;
}) {
  const here = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const trigger = anchor.current, list = here.current?.parentElement;
    const view = trigger?.ownerDocument.defaultView;
    if (!trigger || !list || !view) return;
    const at = trigger.getBoundingClientRect();
    list.style.removeProperty("--tc-room");
    const lowest = Math.max(GAP, view.innerHeight - GAP - list.offsetHeight - (list.querySelector(".tc-choices-foot") ? FOOTER_LINE : 0));
    const side = beside && at.right + list.offsetWidth + 2 * GAP <= view.innerWidth ? "right"
      : beside && at.left - list.offsetWidth - 2 * GAP >= 0 ? "left" : "bottom";
    const top = Math.min(side === "bottom" ? at.bottom + GAP : at.top, lowest);
    list.style.setProperty("--tc-room", `${view.innerHeight - GAP - top}px`);
    onPlace(side === "bottom" ? { side, sideOffset: top - at.bottom, alignOffset: 0 }
      : { side, sideOffset: GAP, alignOffset: top - at.top });
  }, [anchor, beside, state, onPlace]);
  return <span ref={here} hidden />;
}
type ListPlace = { side: "right" | "left" | "bottom"; sideOffset: number; alignOffset: number };

export interface ComposerChoicePickerProps extends Omit<ChoiceListProps, "kind"> {
  kind?: "agent" | "model";
  /** Models beside the recommended ones. They follow under their makers' names. */
  olderModels?: readonly ComposerChoice[];
  /** Why the choice cannot change here. The control stays, without its list. */
  lockReason?: string;
  /** `row` stands in a settings panel, `field` among a form's inputs. */
  appearance?: "row" | "field";
  /** The host's own button, such as "Switch model". */
  trigger?: ReactElement;
  /** Shown while nothing is chosen. */
  placeholder?: string;
  disabled?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}

function byMaker(models: readonly ComposerChoice[]): ComposerChoiceGroup[] {
  const makers = new Map<string, ComposerChoice[]>();
  for (const choice of models) {
    const maker = productMarkLabel(choice.makerLabel ?? choice.provider ?? modelMaker(choice.value));
    const group = makers.get(maker);
    if (group) group.push(choice);
    else makers.set(maker, [choice]);
  }
  return [...makers].map(([label, options]) => ({ key: `maker:${label}`, label, options }));
}

/** Closes the panel a list opened from. A list fades out for a moment after a choice, and Escape still reaches the list
 *  during it. That Escape is meant for the panel under it. */
export const CloseAround = createContext<(() => void) | undefined>(undefined);

/** The control that opens {@link ChoiceList}: beside it on a large screen, as a sheet on a phone. */
export function ComposerChoicePicker({
  kind = "model", olderModels, lockReason, appearance = "row", trigger, placeholder, disabled = false, defaultOpen = false, onOpenChange,
  id, "aria-label": ariaLabel, "aria-labelledby": labelledBy, "aria-describedby": describedBy, ...list
}: ComposerChoicePickerProps) {
  const { value, options = [], groups, onChange } = list;
  const phone = usePhone("(max-width: 560px)");
  const closeAround = useContext(CloseAround);
  const anchor = useRef<HTMLButtonElement>(null);
  const [wanted, setWanted] = useState(defaultOpen);
  const [place, setPlace] = useState<ListPlace>({ side: "bottom", sideOffset: GAP, alignOffset: 0 });
  // A dialog has locked the page's scrolling to itself. The list joins that lock, or it could not scroll. A native
  // dialog is drawn above the page, so the list opens inside it.
  const [locked, setLocked] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const open = wanted && !disabled;
  const change = (next: boolean) => {
    if (next) {
      setLocked(document.body.hasAttribute("data-scroll-locked"));
      setContainer(anchor.current?.closest<HTMLElement>("dialog[open]") ?? null);
    }
    setWanted(next);
    onOpenChange?.(next);
  };
  // A choice elsewhere, such as a mode another agent has, can change this row. It lights once, so the change is seen.
  const [shown, setShown] = useState({ value, moves: 0 });
  if (shown.value !== value) setShown({ value, moves: shown.moves + 1 });
  const sections = useMemo(() => [...groups ?? [], ...byMaker(olderModels ?? [])], [groups, olderModels]);
  const selected = [...options, ...sections.flatMap(group => group.options)].find(choice => choice.value === value);
  const chosenId = useId();
  const field = appearance === "field";
  const model = kind === "model";
  const nothing = placeholder ?? (model ? "Choose a model" : "Choose an agent");
  const detail = selected && detailOf(selected, kind);
  const words = <>
    {selected && <ChoiceMark choice={selected} kind={kind} />}
    <span className="tc-row-name" id={chosenId} title={selected?.label}>{selected ? model ? modelName(selected.label) : selected.label : nothing}{field && detail && <small>{detail}</small>}</span>
    {selected?.price && <Price price={selected.price} />}
  </>;
  const shape = ["tc-model", field && fieldPresentation, field && "tc-field"].filter(Boolean).join(" ");
  if (lockReason !== undefined) return <div className={shape} data-locked id={id}>{words}<small className="tc-row-note">{lockReason}</small></div>;
  const name = ariaLabel ?? (field || labelledBy ? undefined : model ? `Model ${selected?.label ?? "selection"}` : `Runs on ${selected?.label ?? "choose harness"}`);
  const button = trigger ?? <button type="button" id={id} disabled={disabled} className={shape} aria-label={name} aria-labelledby={labelledBy}
    aria-describedby={[describedBy, (field || ariaLabel || labelledBy) && chosenId].filter(Boolean).join(" ") || undefined}>
    {shown.moves > 0 && <i key={shown.moves} className="tc-moved" aria-hidden />}{words}
    {field ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
  </button>;
  const title = model ? "Choose a model" : "Choose an agent";
  const passEscape = (event: Event) => {
    if (open || !closeAround) return;
    event.preventDefault();
    closeAround();
  };
  const content = <ChoiceList {...list} kind={kind} groups={sections} onChange={next => { change(false); onChange(next); }} />;
  if (phone) return <Sheet open={open} onOpenChange={change}>
    <SheetTrigger asChild ref={anchor}>{button}</SheetTrigger>
    {/* Focus stays off the search on a phone: its keyboard would cover the rows. */}
    <SheetContent side="bottom" hideCloseButton aria-describedby={undefined} className="tc-choices-sheet" onEscapeKeyDown={passEscape} onOpenAutoFocus={event => {
      event.preventDefault();
      (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[cmdk-root]")?.focus({ preventScroll: true });
    }}><SheetTitle className="sr-only">{title}</SheetTitle>{content}</SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={change} modal={locked}>
    <PopoverTrigger asChild ref={anchor}>{button}</PopoverTrigger>
    <PopoverContent {...place} container={container} align="start" collisionPadding={GAP} aria-label={title} className="tc-choices-panel" onEscapeKeyDown={passEscape} onOpenAutoFocus={event => {
      event.preventDefault();
      const panel = event.currentTarget as HTMLElement;
      (panel.querySelector<HTMLElement>("input") ?? panel.querySelector<HTMLElement>("[cmdk-root]"))?.focus({ preventScroll: true });
    }}><Place anchor={anchor} beside={!trigger && !field} state={list.loading ? "loading" : list.error != null ? "failed" : "ready"} onPlace={setPlace} />{content}</PopoverContent>
  </Popover>;
}

export type ComposerModelPickerProps = Omit<ComposerChoicePickerProps, "kind">;

export function ComposerModelPicker(props: ComposerModelPickerProps) {
  return <ComposerChoicePicker {...props} kind="model" />;
}
