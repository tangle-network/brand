"use client";

import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ComponentPropsWithRef, KeyboardEvent, PointerEvent, ReactElement, ReactNode, RefObject } from "react";
import { Command } from "cmdk";
import { ArrowLeft, ChevronDown, ChevronRight, Plus, Search } from "lucide-react";
import { usePhone } from "../hooks/use-phone";
import { fieldPresentation } from "../lib/control-presentation";
import { cn } from "../lib/utils";
import { ixSelected } from "../presentation";
import { Button } from "../primitives/button";
import { Popover, PopoverContent, PopoverTrigger } from "../primitives/popover";
import { ProductMark, modelMaker, modelName, productMarkId, productMarkLabel } from "../primitives/product-mark";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "../primitives/sheet";
import { moveTarget } from "../primitives/virtual-command";
import { VirtualList } from "../primitives/virtual-list";

/** Who answers, which model it uses, or the coding agent the model works in. */
export type ChoiceKind = "agent" | "model" | "program";

/** Dollars for a million tokens: `in` for what the model reads, `out` for what it writes. */
export interface ChoicePrice { in: number; out?: number }

export interface ComposerChoice {
  /** Maker ID for a model whose catalog key or display name is ambiguous. */
  provider?: string;
  /** Catalog product for a separately named agent record. */
  productId?: string;
  makerLabel?: string;
  /** Both numbers of a model paid by the token, or an amount with its own unit, such as "$0.04/image". */
  price?: string | ChoicePrice;
  /** Whose plan or key pays for it, such as "Your plan". It stands in the price's place, and no price is shown. */
  paidBy?: string;
  /** Host-formatted leaving date, e.g. "23 Dec". */
  leaving?: string;
  value: string;
  label: string;
  icon?: ReactNode;
  /** The row's second line: something true of this row and not of every other one. A few words, said once. */
  description?: string;
  /** What is wrong with it now. It replaces the second line, in the warning colour. */
  trouble?: string;
  disabled?: boolean;
  /** It opens something in place of being chosen, such as the form that adds a key. Without an icon or a maker it wears a plus. */
  onOpen?: () => void;
  /** The list leaves it out until a search finds it. */
  searchOnly?: boolean;
  /** More words a search finds the row by. */
  keywords?: string;
}

/** A section of the list under a quiet heading. */
export interface ComposerChoiceGroup {
  key: string;
  label?: string;
  /** The unit of the prices below it, at the other end of the heading. */
  unit?: string;
  /** What settles the trouble its heading names, such as "Add balance". */
  action?: { label: string; onPress: () => void };
  options: readonly ComposerChoice[];
}

/** The product's logo in the square the surrounding class gives it. A host's own icon fills the same square. */
export function ChoiceMark({ choice, kind }: { choice: ComposerChoice; kind: ChoiceKind }) {
  const name = kind !== "model"
    ? choice.label
    : choice.provider ?? productMarkId(modelMaker(choice.value)) ?? modelMaker(choice.label);
  const plus = choice.onOpen && !choice.icon && !choice.provider;
  return <span className="tc-choice-mark" data-kind={plus ? "add" : kind} aria-hidden="true">{plus ? <Plus size={20} /> : choice.icon ?? (choice.value !== "" &&
    <ProductMark name={name} seed={kind !== "model" ? choice.value : undefined} productId={choice.productId} size="var(--tc-mark)" decorative />)}</span>;
}

// Whole dollars stand alone. A price below a cent keeps the digits that tell it from another.
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 4 });
export const choiceDollars = (amount: number) => dollars.format(amount).replace(/\.00$/, "");

/** The second line. A model with nothing to say about its use says what its answers cost, or names its maker. */
export function detailOf(choice: ComposerChoice, kind: ChoiceKind) {
  if (choice.trouble) return choice.trouble;
  if (choice.leaving) return `Leaving ${choice.leaving}`;
  if (choice.description || kind !== "model" || choice.value === "") return choice.description;
  if (!choice.paidBy && typeof choice.price === "object" && choice.price.out) return `${choiceDollars(choice.price.out)} for answers`;
  const maker = productMarkLabel(choice.makerLabel ?? choice.provider ?? modelMaker(choice.value));
  return maker === choice.value ? undefined : maker;
}

export function Price({ price }: { price: string | ChoicePrice }) {
  if (typeof price === "object") {
    const read = choiceDollars(price.in);
    return <span className="tc-choice-price" title={`${read} for what it reads${price.out ? ` and ${choiceDollars(price.out)} for what it writes` : ""}, per million tokens. That is about 750,000 words.`}>
      {read}<span className="sr-only"> for reading</span></span>;
  }
  const unit = price.indexOf("/");
  return <span className="tc-choice-price">{unit < 0 ? price : <>{price.slice(0, unit)}<small>{price.slice(unit)}</small></>}</span>;
}

/** What stands at the end of a row: whose plan pays, or else the price. */
function RowCost({ choice }: { choice: ComposerChoice }) {
  if (choice.paidBy) return <span className="tc-choice-paid" title={choice.paidBy}>{choice.paidBy}</span>;
  return choice.price ? <Price price={choice.price} /> : null;
}

/** The logo and the two lines every row has, in a list or closed over one. */
export function ChoiceWords({ choice, kind, detail = detailOf(choice, kind), nameId }: { choice: ComposerChoice; kind: ChoiceKind; detail?: string; nameId?: string }) {
  return <>
    <ChoiceMark choice={choice} kind={kind} />
    <span className="tc-choice-words"><span className="tc-choice-name" id={nameId} title={choice.label}>{kind === "model" ? modelName(choice.label) : choice.label}</span>
      {detail && <small className="tc-choice-detail">{detail}</small>}</span>
  </>;
}

/** Punctuation is not part of a name here: "gpt 5" finds "GPT-5". */
const searchText = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const offerable = (choice: ComposerChoice) => Number(!choice.disabled);
/** What can be used comes first. Otherwise the host's order stands. */
const usableFirst = (choices: readonly ComposerChoice[]) => [...choices].sort((a, b) => offerable(b) - offerable(a));

/** A line that does not fit says the rest in its tooltip. One that fits has none. */
function nameCutText(event: PointerEvent<HTMLElement>) {
  const line = (event.target as Element).closest<HTMLElement>(".tc-choice-name, .tc-choice-detail, .tc-choice-paid");
  if (line) line.title = line.scrollWidth > line.clientWidth || line.scrollHeight > line.clientHeight + 4 ? line.textContent ?? "" : "";
}

/** Enter chooses the lit row. On a button beside the rows it presses that button. */
function keepPress(event: KeyboardEvent) {
  if ((event.key === "Enter" || event.key === " ") && (event.target as Element).closest("button, a")) event.stopPropagation();
}

const nouns = {
  model: { find: "Find a model", many: "models", title: "Models" },
  agent: { find: "Find an agent", many: "agents", title: "Who answers" },
  program: { find: "Find a program", many: "programs", title: "The program it works in" },
} as const;
/** Fewer than this are read faster than a name is typed. */
const SEARCHED_FROM = 8;

/** One group of rows with the choice in use there. One list can hold agents, models and programs together. */
export interface ChoiceSection extends ComposerChoiceGroup { kind: ChoiceKind; inUse: string; onChoose: (choice: ComposerChoice) => void }

type Row = { key: string; group: string; heading?: ChoiceSection; choice?: ComposerChoice; section?: ChoiceSection; position?: number };
type Usable = { value: string; choice: ComposerChoice; section: ChoiceSection; group?: { value: string; label: string } };
const keyOf = (row: Row) => row.key;
const heightOf = (row: Row) => row.choice ? 62 : row.heading?.action ? 48 : 36;
const itemOf = (kind: ChoiceKind, value: string) => `choice:${kind}:${value}`;
/** A list that fills a few screens is drawn whole. A longer one draws the rows in view. */
const DRAWN_WHOLE = 40;
// cmdk gives its list no tab stop. A list without a search field needs one.
const Rows = (props: ComponentPropsWithRef<"div">) => <div {...props} />;

/** How well a name answers what was typed: it starts with it, a word in it does, it holds it, or only the row's other words do. */
function nearness(choice: ComposerChoice, term: string) {
  const name = searchText(choice.label);
  return name.startsWith(term) ? 0 : name.includes(" " + term) ? 1 : name.includes(term) ? 2 : 3;
}

export interface ChoiceRowsProps {
  kind: ChoiceKind;
  sections: readonly ChoiceSection[];
  find?: string;
  searchable?: boolean;
  note?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  noMatches?: (query: string) => ReactNode;
  footer?: ReactNode;
  aside?: ReactNode;
  onBack?: () => void;
  onQuery?: (query: string) => void;
  /** What was already typed when the list opened. */
  typed?: string;
  /** What was typed is empty again. */
  onCleared?: () => void;
  /** Runs before a choice does, so what the list stands in can close first. */
  onDone?: () => void;
  /** The least height a panel with a search keeps while the rows change under it. */
  hold?: number;
}

/** The rows and their search field. {@link ChoiceList} and the composer's panel both draw this. */
export function ChoiceRows({ kind, sections, find = nouns[kind].find, searchable: search, note, loading, error, onRetry, noMatches, footer, aside, onBack, typed = "", onCleared, onDone, onQuery, hold }: ChoiceRowsProps) {
  const [query, setQuery] = useState(typed);
  const input = useRef<HTMLInputElement>(null);
  const choose = ({ section, choice }: Pick<Usable, "section" | "choice">) => { onDone?.(); section.onChoose(choice); };
  const { many, title } = nouns[kind];
  const all = useMemo(() => sections.flatMap(section => section.options.map(choice => ({ section, choice }))), [sections]);
  const words = useMemo(() => new Map(all.map(({ choice }) => [choice,
    searchText([choice.label, choice.value, choice.provider, choice.makerLabel, choice.description, choice.keywords].join(" "))])), [all]);
  const { rows, count, usable } = useMemo(() => {
    const terms = searchText(query).split(" ").filter(Boolean);
    const rows: Row[] = [], usable: Usable[] = [];
    let count = 0;
    const add = (group: string, { section, choice }: { section: ChoiceSection; choice: ComposerChoice }) => {
      const item = itemOf(section.kind, choice.value);
      rows.push({ key: `${group}:${item}`, group, choice, section, position: ++count });
      if (!choice.disabled) usable.push({ value: item, choice, section, group: group ? { value: group, label: section.label! } : undefined });
    };
    if (terms.length) {
      // A search answers in one list without headings. What cannot be used, or needs something first, comes last.
      const rank = (choice: ComposerChoice) => nearness(choice, terms[0]!) + (choice.disabled || choice.onOpen ? 4 : 0);
      for (const found of all.filter(({ choice }) => terms.every(term => words.get(choice)!.includes(term)))
        .sort((a, b) => rank(a.choice) - rank(b.choice))) add("", found);
      return { rows, count, usable };
    }
    for (const section of sections) {
      const listed = section.options.filter(choice => !choice.searchOnly);
      if (!listed.length) continue;
      if (section.label) rows.push({ key: `heading:${section.key}`, group: section.key, heading: section });
      const inUse = listed.filter(choice => choice.value === section.inUse && !choice.onOpen);
      for (const choice of [...inUse, ...listed.filter(choice => !inUse.includes(choice))]) add(section.label ? section.key : "", { section, choice });
    }
    return { rows, count, usable };
  }, [sections, all, words, query]);
  const searchable = search ?? (kind === "model" || all.length >= SEARCHED_FROM || all.some(({ choice }) => choice.searchOnly));
  const failed = error != null;
  // It opens at the choice in use, or at the top when that one cannot be used and another is wanted.
  const inUse = typed ? undefined : sections.find(section => section.options.some(choice => choice.value === section.inUse));
  const [highlight, setHighlight] = useState<string | undefined>(inUse && itemOf(inUse.kind, inUse.inUse));
  const [moves, setMoves] = useState(0);
  const lit = usable.find(item => item.value === highlight) ?? usable[0];
  const active = lit?.value;
  const target = rows.find(row => row.choice && itemOf(row.section!.kind, row.choice.value) === active)?.key;
  const scroller = useRef<HTMLDivElement>(null);
  const prefix = useId();
  const idOf = (item: string) => `${prefix}-${encodeURIComponent(item)}`;
  const activeId = active && idOf(active);
  const move = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (onBack && event.key === "Backspace" && !query) { event.preventDefault(); onBack(); return; }
    if (event.key === " " && !searchable && lit) { event.preventDefault(); choose(lit); return; }
    const next = moveTarget(usable, active, event, true);
    if (!next) return;
    event.preventDefault();
    setMoves(count => count + 1);
    setHighlight(next);
  };
  const searchFor = (next: string) => {
    if (!next && onCleared) return onCleared();
    setQuery(next);
    onQuery?.(next.trim());
    setHighlight(next || !inUse ? undefined : itemOf(inUse.kind, inUse.inUse));
    setMoves(count => count + 1);
  };
  const state = loading ? "loading" : failed ? "failed" : "ready";
  useSteady(scroller, state, searchable, hold);
  return <Command className="tc-choices" shouldFilter={false} vimBindings={false} label={searchable ? find : title} data-state={state}
    value={active ?? ""} onValueChange={next => { if (usable.some(item => item.value === next)) setHighlight(next); }} onKeyDown={move}>
    {(searchable || onBack || aside) && <div className="tc-choices-search" data-title={!searchable || undefined} onKeyDown={keepPress}>
      {onBack && <button type="button" className="tc-choices-back" aria-label="Back" onClick={onBack}><ArrowLeft size={20} aria-hidden /></button>}
      {searchable ? <label>{!onBack && <Search size={18} aria-hidden />}
        <Command.Input asChild ref={input} placeholder={find} value={query} onValueChange={searchFor}>
          <input aria-activedescendant={activeId} />
        </Command.Input></label> : <h2>{title}</h2>}
      {aside}
    </div>}
    {note && <p className="tc-choices-note">{note}</p>}
    <Command.List asChild ref={scroller} label={title}>
      <Rows className="tc-choices-rows" tabIndex={searchable ? -1 : 0} aria-activedescendant={activeId} onPointerOver={nameCutText} onKeyDown={keepPress}>
        {loading ? <>
          <p role="status" className="sr-only">Loading {many}…</p>
          {Array.from({ length: 6 }, (_, row) => <WaitingRow key={row} />)}
        </> : failed ? <div role="alert" className="tc-choices-say">
          <p>{error || `Couldn’t load the ${many}.`}</p>
          {onRetry && <button type="button" onClick={() => { input.current?.focus(); onRetry(); }}>Retry</button>}
        </div> : count ? <VirtualList items={rows} keyOf={keyOf} estimate={heightOf} overscan={240} scroller={scroller} virtualize={count > DRAWN_WHOLE}
          target={target} targetRevision={moves} targetAlign="nearest" keepMounted={target}
          groups={{ keyOf: row => row.group, render: (key, children) => key
            ? <div role="group" aria-label={rows.find(row => row.group === key && row.heading)?.heading?.label}>{children}</div> : children }}
          render={({ heading, choice, section, position }) => {
            if (!choice) return <div cmdk-group-heading="" aria-hidden={!heading!.action || undefined} data-trouble={heading!.action ? "" : undefined}>
              <span>{heading!.label}</span>{heading!.action ? <Button onClick={() => { onDone?.(); heading!.action!.onPress(); }}>{heading!.action.label}</Button>
                : heading!.unit && <span>{heading!.unit}</span>}</div>;
            const item = itemOf(section!.kind, choice.value), chosen = !choice.onOpen && choice.value === section!.inUse;
            return <Command.Item asChild value={item} disabled={choice.disabled} onSelect={() => choose({ section: section!, choice })}>
              <div id={idOf(item)} className={cn("tc-choice", ixSelected)} data-choice={choice.value} aria-checked={chosen}
                data-trouble={choice.trouble || (choice.disabled && choice.description) ? "" : undefined} aria-posinset={position} aria-setsize={count}>
                <ChoiceWords choice={choice} kind={section!.kind} />
                <RowCost choice={choice} />
              </div>
            </Command.Item>;
          }} />
        : <p role="status" className="tc-choices-say">{!all.length ? `No ${many} available.`
          : noMatches?.(query.trim()) ?? (kind === "model" ? "No model matches. Try a maker, such as DeepSeek." : kind === "agent" ? "No agent matches." : "No program matches.")}</p>}
      </Rows>
    </Command.List>
    {footer && <div className="tc-choices-foot">{footer}</div>}
  </Command>;
}

/** A row whose choice is still being read. */
export const WaitingRow = () => <div className="tc-choice tc-choice-waiting" aria-hidden><i /><span><i /><i /></span></div>;

/** A list that goes on ends part-way through a row, and fades there, so the eye sees that there is more. Once it is open a
 *  search may shorten it, and the panel around it keeps its height: the search field stays under the hand. */
function useSteady(scroller: RefObject<HTMLDivElement | null>, state: string, searchable: boolean, hold = 0) {
  useLayoutEffect(() => {
    const list = scroller.current, panel = list?.closest<HTMLElement>('[role="dialog"]');
    if (!list) return;
    const shown = list.clientHeight;
    if (state === "ready" && list.scrollHeight > shown + 6) {
      // The layout says where each row lies. A panel that is still growing into place is drawn smaller than it is.
      const cut = [...list.querySelectorAll<HTMLElement>(".tc-choice")].find(row => row.offsetTop + row.offsetHeight - list.scrollTop > shown + 1);
      const seen = cut ? shown - (cut.offsetTop - list.scrollTop) : 42;
      if (seen < 34) list.style.maxHeight = `${shown - seen - 20}px`;
      else if (seen > 50) list.style.maxHeight = `${shown - seen + 42}px`;
    }
    if (panel && searchable) panel.style.setProperty("--tc-held", `${Math.max(panel.offsetHeight, hold)}px`);
    return () => { list.style.removeProperty("max-height"); panel?.style.removeProperty("--tc-held"); };
  }, [scroller, state, searchable, hold]);
  useEffect(() => {
    const list = scroller.current;
    if (!list || typeof ResizeObserver === "undefined") return;
    const more = () => list.toggleAttribute("data-more", list.scrollTop + list.clientHeight < list.scrollHeight - 6);
    const view = window.visualViewport;
    // An on-screen keyboard takes the room the last row was cut for.
    const full = () => { list.style.removeProperty("max-height"); more(); };
    const sizes = new ResizeObserver(more);
    sizes.observe(list);
    const rows = new MutationObserver(more);
    rows.observe(list, { childList: true, subtree: true });
    list.addEventListener("scroll", more, { passive: true });
    view?.addEventListener("resize", full);
    more();
    return () => { sizes.disconnect(); rows.disconnect(); list.removeEventListener("scroll", more); view?.removeEventListener("resize", full); };
  }, [scroller]);
}

export interface ChoiceListProps {
  kind: ChoiceKind;
  value: string;
  options?: readonly ComposerChoice[];
  /** Shown after `options`, each under its label, in the host's order. The one in use leads its group. */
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
  /** One control at the end of the search field, such as "New agent". */
  aside?: ReactNode;
  /** The list stands in the place of what opened it, and this returns there. */
  onBack?: () => void;
  /** What the search field holds, for a host whose server knows more rows than it sent. The last one counts: an answer to an
   *  earlier one is out of date. An empty one says that the field was cleared, or that the list opened again. */
  onQuery?: (query: string) => void;
}

/** The one list an agent, a model or a coding agent is chosen from. Each row is two lines tall: the logo as tall as both, the
 *  name over one thing that is true of this row, and the price. The composer, forms and settings all open it. */
export function ChoiceList({ kind, value, options, groups, onChange, ...rest }: ChoiceListProps) {
  return <ChoiceRows {...rest} kind={kind} sections={useSections(kind, { value, options, groups, onChange })} />;
}

const NONE: readonly never[] = [];
const NO_PROGRAM = { value: "", onChange: () => {} };
/** A host's choices as the sections of a list. */
export function useSections(kind: ChoiceKind, { value, options = NONE, groups = NONE, onChange }: Pick<ChoiceListProps, "value" | "options" | "groups" | "onChange">) {
  const change = useRef(onChange);
  change.current = onChange;
  return useMemo((): ChoiceSection[] => [{ key: "", options }, ...groups].map(group => ({ ...group, kind, inUse: value,
    onChoose: choice => choice.onOpen ? choice.onOpen() : change.current(choice.value) })), [options, groups, kind, value]);
}

const KINDS = ["agent", "model", "program"] as const;
/** Tells each list's host what its search field holds, once for each change. A list that is not named has an empty one. */
export function useAsk(hosts: Partial<Record<ChoiceKind, ChoiceListProps["onQuery"]>>) {
  const now = useRef(hosts);
  now.current = hosts;
  const held = useRef<Partial<Record<ChoiceKind, string>>>({});
  return useRef((query: string, kinds: readonly ChoiceKind[] = KINDS) => {
    for (const kind of KINDS) {
      const next = kinds.includes(kind) ? query : "";
      if ((held.current[kind] ?? "") === next) continue;
      held.current[kind] = next;
      now.current[kind]?.(next);
    }
  }).current;
}

const GAP = 8;
/** One more line of a footer, which often waits for an account to be read. */
const FOOTER_LINE = 36;
/** Room for a search, a heading and three rows. */
const LEAST = 290;

/** Keeps the list on the screen: beside its row when there is room, else under its trigger, where its rows scroll. With
 *  less than a few rows' room there, it moves up over the trigger until it fits. Its top is fixed on opening, so nothing
 *  moves under a hand: a search may shorten the list, and a footer may grow by a line. One that grows by more takes its
 *  room from the rows (`--tc-room`). */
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
    const under = at.bottom + GAP, below = side === "bottom" && view.innerHeight - GAP - under >= LEAST;
    const top = below ? under : Math.min(side === "bottom" ? under : at.top, lowest);
    list.style.setProperty("--tc-room", `${view.innerHeight - GAP - top}px`);
    onPlace(side === "bottom" ? { side, sideOffset: top - at.bottom, alignOffset: 0 }
      : { side, sideOffset: GAP, alignOffset: top - at.top });
  }, [anchor, beside, state, onPlace]);
  return <span ref={here} hidden />;
}
type ListPlace = { side: "right" | "left" | "bottom"; sideOffset: number; alignOffset: number };

/** What one more list opened from this one holds. */
export type InnerChoices = Pick<ChoiceListProps, "value" | "options" | "groups" | "onChange" | "note" | "onQuery">;
export const chosen = ({ value, options = NONE, groups = NONE }: Pick<ChoiceListProps, "value" | "options" | "groups">) =>
  [...options, ...groups.flatMap(group => group.options)].find(choice => choice.value === value && !choice.onOpen);
export const count = (choices?: InnerChoices) => (choices?.options?.length ?? 0) + (choices?.groups ?? []).reduce((sum, group) => sum + group.options.length, 0);

/** The coding agent the models work in, at the end of their search field. It opens the list of programs in the same place. */
export function programAside(program: InnerChoices | undefined, onOpen: () => void) {
  const where = program && chosen(program);
  if (!where || count(program) < 2) return undefined;
  return <button type="button" className="tc-choices-aside" aria-haspopup="listbox" aria-label={`Works in ${where.label}. Change`} title="The program it works in" onClick={onOpen}>
    <ChoiceMark choice={where} kind="program" />{where.label}<ChevronDown size={18} aria-hidden /></button>;
}

export interface ChoiceFieldProps extends Omit<ChoiceListProps, "kind" | "onBack"> {
  kind?: ChoiceKind;
  /** The coding agent the model works in. The field names it under the model, and its list opens from the list of models. */
  program?: InnerChoices;
  /** Why the choice cannot change here. The control stays, without its list. */
  lockReason?: string;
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

export interface ComposerChoicePickerProps extends ChoiceFieldProps {
  /** Models beside the recommended ones. They follow under their makers' names. */
  olderModels?: readonly ComposerChoice[];
  /** `row` stands in a settings panel, `field` among a form's inputs. */
  appearance?: "row" | "field";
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

/** A choice in a form: the row of the list, closed. It opens the list under it, or as a sheet on a phone. */
export const ChoiceField = (props: ChoiceFieldProps) => <ChoiceControl {...props} appearance="field" />;

/** The control that opens {@link ChoiceList}: beside it on a large screen, as a sheet on a phone.
 *  @deprecated A form uses {@link ChoiceField}, and a composer {@link ChoicePanel}. */
export function ComposerChoicePicker({ olderModels, options = NONE, groups, appearance = "row", ...rest }: ComposerChoicePickerProps) {
  // What can be used comes first in a group. The host's groups keep their place; the makers this list groups itself
  // go after the others when they have nothing to offer here.
  const sections = useMemo(() => {
    const ordered = (list: readonly ComposerChoiceGroup[]) => list.filter(group => group.options.length).map(group => ({ ...group, options: usableFirst(group.options) }));
    return [...ordered(groups ?? []), ...ordered(byMaker(olderModels ?? [])).sort((a, b) => offerable(b.options[0]!) - offerable(a.options[0]!))];
  }, [groups, olderModels]);
  const sorted = useMemo(() => usableFirst(options), [options]);
  return <ChoiceControl {...rest} options={sorted} groups={sections} appearance={appearance} />;
}

function ChoiceControl({
  kind = "model", lockReason, appearance, trigger, placeholder, disabled = false, defaultOpen = false, onOpenChange,
  program, id, "aria-label": ariaLabel, "aria-labelledby": labelledBy, "aria-describedby": describedBy, ...list
}: ChoiceFieldProps & { appearance: "row" | "field" }) {
  const { value, options = NONE, groups = NONE, onChange, ...rows } = list;
  const sections = useSections(kind, { value, options, groups, onChange });
  const programs = useSections("program", program ?? NO_PROGRAM);
  const ask = useAsk({ program: program?.onQuery, [kind]: rows.onQuery });
  const [inner, setInner] = useState(false);
  const turn = (to: boolean) => { ask(""); setInner(to); };
  const body = useRef<HTMLDivElement>(null);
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
      ask("");
    }
    setWanted(next);
    setInner(false);
    onOpenChange?.(next);
  };
  // The list that takes the other's place takes the focus with it.
  const within = useRef(false);
  useLayoutEffect(() => {
    if (within.current === inner) return;
    within.current = inner;
    if (open) (!phone && body.current?.querySelector("input") || body.current?.querySelector<HTMLElement>(".tc-choices-rows"))?.focus({ preventScroll: true });
  }, [inner, open, phone]);
  // A choice elsewhere, such as a mode another agent has, can change this row. It lights once, so the change is seen.
  const [shown, setShown] = useState({ value, moves: 0 });
  if (shown.value !== value) setShown({ value, moves: shown.moves + 1 });
  const selected = [...options, ...groups.flatMap(group => group.options)].find(choice => choice.value === value);
  const chosenId = useId();
  const field = appearance === "field";
  const title = { model: "Choose a model", agent: "Choose an agent", program: "Choose a program" }[kind];
  const nothing = placeholder ?? title;
  const where = program && chosen(program);
  const detail = selected && !selected.trouble && selected.value !== "" && where ? `Works in ${where.label}` : undefined;
  const words = field ? <ChoiceWords nameId={chosenId} kind={kind} choice={selected ?? { value: "", label: nothing }} detail={detail} /> : <>
    {selected && <ChoiceMark choice={selected} kind={kind} />}
    <span className="tc-row-name" id={chosenId} title={selected?.label}>{selected ? kind === "model" ? modelName(selected.label) : selected.label : nothing}</span>
  </>;
  const shape = field ? cn(fieldPresentation, "tc-choice tc-field") : "tc-model";
  const trouble = field && selected?.trouble ? "" : undefined;
  if (lockReason !== undefined) return <div className={shape} data-locked id={id}>{words}<small className="tc-row-note">{lockReason}</small></div>;
  const name = ariaLabel ?? (field || labelledBy ? undefined : kind === "model" ? `Model ${selected?.label ?? "selection"}` : `Runs on ${selected?.label ?? "choose harness"}`);
  const button = trigger ?? <button type="button" id={id} disabled={disabled} className={shape} aria-label={name} aria-labelledby={labelledBy} data-trouble={trouble}
    aria-describedby={[describedBy, (field || ariaLabel || labelledBy) && chosenId].filter(Boolean).join(" ") || undefined}>
    {shown.moves > 0 && <i key={shown.moves} className="tc-moved" aria-hidden />}{words}
    {field ? <>{selected && <RowCost choice={selected} />}<ChevronDown size={18} aria-hidden /></> : <ChevronRight size={16} aria-hidden />}
  </button>;
  const passEscape = (event: Event) => {
    if (open && inner) { event.preventDefault(); return turn(false); }
    if (open || !closeAround) return;
    event.preventDefault();
    closeAround();
  };
  const content = <div className="contents" ref={body}>{inner && program
    ? <ChoiceRows key="program" kind="program" sections={programs} note={program.note} onQuery={query => ask(query, ["program"])} onBack={() => turn(false)} onDone={() => change(false)} />
    : <ChoiceRows key={kind} {...rows} onQuery={query => ask(query, [kind])} aside={rows.aside ?? programAside(program, () => turn(true))} kind={kind} sections={sections} onDone={() => change(false)} />}</div>;
  if (phone) return <Sheet open={open} onOpenChange={change}>
    <SheetTrigger asChild ref={anchor}>{button}</SheetTrigger>
    {/* Focus stays off the search on a phone: its keyboard would cover the rows. */}
    <SheetContent side="bottom" hideCloseButton aria-describedby={undefined} className="tc-choices-sheet" onEscapeKeyDown={passEscape} onOpenAutoFocus={event => {
      event.preventDefault();
      (event.currentTarget as HTMLElement).querySelector<HTMLElement>(".tc-choices-rows")?.focus({ preventScroll: true });
    }}><SheetTitle className="sr-only">{title}</SheetTitle>{content}</SheetContent>
  </Sheet>;
  return <Popover open={open} onOpenChange={change} modal={locked}>
    <PopoverTrigger asChild ref={anchor}>{button}</PopoverTrigger>
    <PopoverContent {...place} container={container} align="start" collisionPadding={GAP} aria-label={title} className="tc-choices-panel" onEscapeKeyDown={passEscape} onOpenAutoFocus={event => {
      event.preventDefault();
      const panel = event.currentTarget as HTMLElement;
      (panel.querySelector<HTMLElement>("input") ?? panel.querySelector<HTMLElement>(".tc-choices-rows"))?.focus({ preventScroll: true });
    }}><Place anchor={anchor} beside={!trigger && !field} state={list.loading ? "loading" : list.error != null ? "failed" : "ready"} onPlace={setPlace} />{content}</PopoverContent>
  </Popover>;
}

export type ComposerModelPickerProps = Omit<ComposerChoicePickerProps, "kind">;

/** @deprecated Use {@link ChoiceField}. */
export function ComposerModelPicker(props: ComposerModelPickerProps) {
  return <ComposerChoicePicker {...props} kind="model" />;
}
