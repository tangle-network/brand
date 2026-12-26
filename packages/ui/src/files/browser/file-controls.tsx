import { ArrowDown, ArrowUp, Check, MoreHorizontal, Search, WrapText, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../primitives/button";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../primitives/dropdown-menu";
import { Input } from "../../primitives/input";
import { cn } from "../../lib/utils";
import { TakeItems, useCopied } from "./take-file";

type Hear = { current: (() => void) | undefined };
/** The place in the bar for the open file's own buttons, and how the bar's keys reach the reader. */
export const BarContext = createContext<{ controls: HTMLElement | null; find: Hear; line: Hear; save: Hear }>({ controls: null, find: { current: undefined }, line: { current: undefined }, save: { current: undefined } });

/** What a reader needs of the bar in `controls`, and its keys: find, go to a line and save. `press` says whether a key was one of them. */
export function useBar(controls: HTMLElement | null) {
  const find: Hear = useRef<() => void>(undefined), line: Hear = useRef<() => void>(undefined), save: Hear = useRef<() => void>(undefined);
  const bar = useMemo(() => ({ controls, find, line, save }), [controls]);
  const press = useCallback((event: Pressed) => {
    const key = event.key.toLowerCase();
    const act = !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey ? undefined : key === "f" ? find.current : key === "s" ? save.current : key === "g" && event.ctrlKey ? line.current : undefined;
    if (!act) return false;
    act();
    event.preventDefault();
    event.stopPropagation();
    return true;
  }, []);
  return { bar, press };
}
type Pressed = Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "preventDefault" | "stopPropagation">;

/** Puts the buttons of the `FileView` inside it in the host's own bar, and gives it the bar's keys from anywhere on the page. A host with a `FileBrowser` needs none. */
export function FileBar({ host, children }: { host: HTMLElement | null; children: ReactNode }) {
  const { bar, press } = useBar(host);
  useEffect(() => {
    const hear = (event: KeyboardEvent) => { if (!event.defaultPrevented && !document.activeElement?.closest("[role=dialog]") === !host?.closest("[role=dialog]")) press(event); };
    window.addEventListener("keydown", hear);
    return () => window.removeEventListener("keydown", hear);
  }, [host, press]);
  return <BarContext.Provider value={bar}>{children}</BarContext.Provider>;
}

/** Buttons a reader puts in the one bar over the file. */
export function FileControls({ children }: { children: ReactNode }) {
  const { controls } = useContext(BarContext);
  return controls ? createPortal(children, controls) : null;
}

interface Action { label: string; icon: ReactNode; act: () => void; /** Its button gives way only when folding the views was not enough. */ last?: boolean }
/** The actions a reader puts on its file. `folds` says that a full bar has a menu for them. */
export const ActionsContext = createContext<{ put: (action: Action) => () => void; folds: boolean } | undefined>(undefined);
/** What gives way in a bar that has no room for the open file's whole name, and the menu that takes its place. */
export const FOLDS = "[[data-full]_&]:hidden", FOLDED = "hidden [[data-full]_&]:flex", FOLDS_LAST = "[[data-full=most]_&]:hidden";
const seen = (element: Element | null | undefined) => Boolean(element?.getClientRects().length);

/** Gives the keyboard to the chosen view when the button that had it has gone from the bar. */
export function keepKeyboard(bar: Element | null | undefined) {
  for (const element of bar?.querySelectorAll<HTMLElement>("[aria-label=View] [aria-checked=true], [data-views]") ?? []) if (seen(element)) { element.focus({ preventScroll: true }); return; }
}

/**
 * Marks the bar `data-full` while the open file's name would be cut beside the views and the reader's actions, or they
 * would not fit. It asks the bar itself, so it holds in any type, for any name and beside any button. When that is not
 * enough, as on a phone, `most` moves finding and taking the file into the menu of the views too. Where folding would
 * not give the name more room, everything stays.
 */
export function useFull(bar: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const row = bar.current;
    if (!row) return;
    const measure = () => {
      const held = document.activeElement, had = row.contains(held) && seen(held);
      row.removeAttribute("data-full");
      const name = row.querySelector("[aria-selected=true] [data-name], [data-open] [data-name]");
      const room = name?.clientWidth ?? 0, cut = Boolean(name) && name!.scrollWidth > room, over = row.scrollWidth > row.clientWidth;
      if (cut || over) {
        row.setAttribute("data-full", "");
        if (!over && name!.clientWidth <= room) row.removeAttribute("data-full");
        else if (name && name.scrollWidth > name.clientWidth) {
          const folded = name.clientWidth;
          row.setAttribute("data-full", "most");
          if (name.clientWidth <= folded) row.setAttribute("data-full", "");
        }
      }
      if (had && !seen(held)) keepKeyboard(row);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const size = new ResizeObserver(measure), words = new MutationObserver(measure);
    size.observe(row);
    words.observe(row, { childList: true, subtree: true, characterData: true, attributeFilter: ["aria-selected"] });
    document.fonts?.addEventListener("loadingdone", measure);
    return () => { size.disconnect(); words.disconnect(); document.fonts?.removeEventListener("loadingdone", measure); };
  }, [bar]);
}

/** Something a person does now and then with the open file, such as going to a chapter. It is a button in the bar, and a line of the menu with the views where the name needs the room. */
export function FileAction({ label, icon, onSelect }: { label: string; icon: ReactNode; onSelect: () => void }) {
  const { put, folds } = useContext(ActionsContext) ?? {}, latest = useRef(onSelect);
  latest.current = onSelect;
  useEffect(() => put?.({ label, icon, act: () => latest.current() }), [put, label]); // eslint-disable-line react-hooks/exhaustive-deps
  return <FileControls><Button variant="ghost" size="icon-sm" data-yields className={folds ? FOLDS : undefined} aria-label={label} title={label} onClick={onSelect}>{icon}</Button></FileControls>;
}

/** The actions of one file, and where they are kept. */
export function useActions(folds: boolean) {
  const [actions, setActions] = useState<readonly Action[]>([]);
  const put = useCallback((action: Action) => {
    setActions(all => [...all, action]);
    return () => setActions(all => all.filter(other => other !== action));
  }, []);
  return { actions, host: useMemo(() => ({ put, folds }), [put, folds]) };
}

/** Find in this file: the same box for a short file and for one of a gigabyte. */
export function FindInFile({ words, onWords, count, at, busy, onNext, onPrevious, onClose, inputRef, boxRef }: {
  words: string; onWords: (words: string) => void; count: number; at?: number;
  /** How far the search has got, as a word, while it runs. */
  busy?: string;
  onNext: () => void; onPrevious: () => void; onClose: () => void; inputRef?: Ref<HTMLInputElement>; boxRef?: Ref<HTMLDivElement>;
}) {
  const say = !words ? "" : count ? `${at === undefined ? "" : (at + 1).toLocaleString() + " of "}${count.toLocaleString()}` : busy ? "" : "Not found";
  return <div ref={boxRef} role="search" className="flex min-w-0 items-center gap-0.5"
    onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
      else if (event.key === "Enter") { event.preventDefault(); if (event.shiftKey) onPrevious(); else onNext(); }
    }}>
    <Input ref={inputRef} size="sm" aria-label="Find in this file" placeholder="Find in this file" value={words} onChange={event => onWords(event.target.value)} className="w-44 max-w-full @max-[560px]/bar:w-28 text-[length:var(--type-secondary,15px)]" autoFocus />
    <span role="status" className="min-w-20 shrink-0 px-2 text-center @max-[560px]/bar:min-w-14 @max-[560px]/bar:px-1 tabular-nums text-muted-foreground">{say}{busy && <span>{say ? ", " : ""}{busy}</span>}</span>
    <Button variant="ghost" size="icon-sm" className="@max-[450px]/bar:hidden" aria-label="Previous match" onClick={onPrevious} disabled={!count}><ArrowUp aria-hidden /></Button>
    <Button variant="ghost" size="icon-sm" className="@max-[450px]/bar:hidden" aria-label="Next match" onClick={onNext} disabled={!count}><ArrowDown aria-hidden /></Button>
    <Button variant="ghost" size="icon-sm" aria-label="Close find" onClick={onClose}><X aria-hidden /></Button>
  </div>;
}

export function GoToLine({ onGo, onClose, lines }: { onGo: (line: number) => void; onClose: () => void; lines?: number }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLInputElement>(null);
  return <Input ref={box} size="sm" inputMode="numeric" autoFocus aria-label="Go to line" placeholder={lines ? `Line 1 to ${lines.toLocaleString()}` : "Line"} value={text} className="w-44 text-[length:var(--type-secondary,15px)]"
    onChange={event => setText(event.target.value.replace(/[^\d]/g, ""))} onBlur={onClose}
    onKeyDown={event => {
      if (event.key === "Escape") { event.stopPropagation(); onClose(); }
      if (event.key === "Enter" && text) { onGo(Number(text)); onClose(); }
    }} />;
}

const WRAP = "tangle-files-wrap";
/** Long lines run on to the side, or wrap. One choice for every file, kept in this browser. */
export function useWrap(): [boolean, () => void] {
  const [wrap, setWrap] = useState(() => { try { return matchMedia("(max-width: 640px)").matches || localStorage.getItem(WRAP) === "1"; } catch { return false; } });
  return [wrap, () => { setWrap(!wrap); try { localStorage.setItem(WRAP, wrap ? "0" : "1"); } catch { /* Kept until the page closes. */ } }];
}

/** Hides a button from the narrow bar beside the tree. A phone keeps it. */
export const TIGHT = "@min-[641px]/files:@max-[560px]/bar:hidden";

/** Find and wrap. In a narrow bar beside the tree they stand in one menu, so the open file's tab keeps its room. A phone wraps and has no button for it. */
export function FindAndWrap({ label = "Find in this file", onFind, wrap, onWrap, onDiscard }: {
  label?: string; onFind: () => void; wrap: boolean; onWrap: () => void;
  /** While there is something to discard. */
  onDiscard?: () => void;
}) {
  const copied = useCopied(), { put, folds } = useContext(ActionsContext) ?? {}, latest = useRef(onFind);
  latest.current = onFind;
  useEffect(() => put?.({ label, icon: <Search aria-hidden />, act: () => latest.current(), last: true }), [put, label]);
  return <>
    <Button variant="ghost" size="icon-sm" className={cn(TIGHT, folds && FOLDS_LAST)} aria-label={label} title={label} onClick={onFind}><Search aria-hidden /></Button>
    <Button variant="ghost" size="icon-sm" className="@max-[640px]/files:hidden @max-[560px]/bar:hidden" aria-pressed={wrap} aria-label="Wrap long lines" title="Wrap long lines" onClick={onWrap}><WrapText aria-hidden /></Button>
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" className="hidden @min-[641px]/files:@max-[560px]/bar:inline-flex" data-more aria-label="More" title="More">{copied ? <Check aria-hidden /> : <MoreHorizontal aria-hidden />}</Button></DropdownMenuTrigger>
      {/* Finding puts the keyboard in its own box. */}
      <DropdownMenuContent align="end" onCloseAutoFocus={event => event.preventDefault()}>
        <DropdownMenuItem onSelect={() => setTimeout(onFind)}>{label}</DropdownMenuItem>
        <DropdownMenuCheckboxItem checked={wrap} onCheckedChange={onWrap}>Wrap long lines</DropdownMenuCheckboxItem>
        <TakeItems />
        {onDiscard && <DropdownMenuItem onSelect={onDiscard}>Discard</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  </>;
}
