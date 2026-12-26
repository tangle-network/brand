import { CodeView, EditProvider, useSearchState, type CodeViewHandle, type SearchSession } from "@pierre/diffs/react";
import { Editor, type EditorFactory } from "@pierre/diffs/edit";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../primitives/button";
import { CODE_RULES, CODE_THEME, LINE, codeStyle, drawingOf, editingTheme, openLongLines } from "./code-theme";
import { longLineLanguage, longLineOptions } from "./lines";
import { troubleOf } from "./source";
import { BarContext, FileControls, FindAndWrap, FindInFile, GoToLine, TIGHT, useWrap } from "./file-controls";
import { Opening } from "./opening";
import type { ReaderProps } from "./readers";

function Finder({ search, inputRef, host }: { search: SearchSession; inputRef: React.Ref<HTMLInputElement>; host: HTMLElement | null }) {
  const state = useSearchState(search);
  if (!host) return null;
  return createPortal(<FindInFile boxRef={search.panelRef} inputRef={inputRef} words={state.text} onWords={text => search.setState({ text })} count={state.matchCount} at={state.currentMatchIndex}
    busy={state.searching ? "looking" : undefined} onNext={() => search.navigate("next")} onPrevious={() => search.navigate("previous")} onClose={search.close} />, host);
}

const deepest = (at: Element | null) => { while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement; return at as HTMLElement | null; };

const createEditor: EditorFactory<undefined, undefined> = (type, options, key) => new Editor(type, options, key);

/** A text file with its colours. Only the lines in sight are drawn. */
export default function CodeReader({ file, path, target, place, onPlace, onLines, tail, edit }: ReaderProps) {
  const [text, setText] = useState<string>();
  const [failed, setFailed] = useState<unknown>();
  const view = useRef<CodeViewHandle<undefined, undefined>>(null), box = useRef<HTMLDivElement>(null);
  const version = useRef(0), saved = useRef<ReaderProps["file"]>(undefined);
  const { controls, find, line, save: saveKey } = useContext(BarContext);
  const [finding, setFinding] = useState(false), [going, setGoing] = useState(false), [wrap, onWrap] = useWrap();
  const held = edit?.draft !== undefined;
  const [pen, setPen] = useState(held), [saving, setSaving] = useState<"busy" | "conflict" | "failed">();
  const editing = Boolean(edit) && (pen || held);
  useEffect(() => {
    // Nobody's words are replaced while they type, and the words just saved are already here.
    if (text !== undefined && (held || saved.current === file)) return;
    let current = true;
    Promise.all([file.text(), drawingOf(path)]).then(([words]) => { if (current) { version.current++; setText(words); } }, (error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file, held]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed) throw failed;

  // The editor owns the words once someone types; it is given them once.
  const start = useRef<string>(undefined);
  if (text !== undefined && (!held || start.current === undefined)) start.current = edit?.draft ?? text;
  const items = useMemo(() => text === undefined ? [] : [{ id: path, type: "file" as const, version: version.current * 2 + Number(editing), edit: editing, file: { name: path, contents: start.current ?? "", lang: longLineLanguage(start.current ?? "") } }], [path, text, editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (over = false) => {
    const words = edit?.draft;
    if (!edit || words === undefined || saving === "busy") return;
    setSaving("busy");
    try { saved.current = file; await edit.save(over); setText(words); setSaving(undefined); }
    catch (error) { saved.current = undefined; setSaving(troubleOf(error) === "conflict" ? "conflict" : "failed"); }
  };
  const drop = () => { saved.current = undefined; version.current++; setPen(false); setSaving(undefined); edit?.change(); };
  // The words here are always this component's own, so the editor's copy goes when the editor does.
  // It takes the keyboard only once it has drawn, which waits for the language and its colours, and says nothing when it is too early.
  useEffect(() => {
    if (!pen) return;
    const before = document.activeElement;
    let frame = 0;
    const take = () => {
      const active = document.activeElement, inside = active !== box.current && box.current?.contains(active);
      // The person has gone somewhere else since.
      if (active && active !== document.body && active !== before && !box.current?.contains(active)) return;
      if (inside && deepest(active)?.isContentEditable) return;
      view.current?.getEditor(path)?.focus({ lineNumber: "first-visible", preventScroll: true });
      frame = requestAnimationFrame(take);
    };
    frame = requestAnimationFrame(take);
    return () => cancelAnimationFrame(frame);
  }, [pen, path]);
  const [ink, setInk] = useState<string>();
  useEffect(() => {
    if (!editing || text === undefined) return;
    const mix = () => { if (box.current) setInk(editingTheme(box.current)); };
    mix();
    const watch = new MutationObserver(mix);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] });
    return () => watch.disconnect();
  }, [editing, text === undefined]);
  const saver = useRef(save);
  saver.current = save;
  useEffect(() => {
    if (!editing) return;
    saveKey.current = () => void saver.current();
    return () => { saveKey.current = undefined; };
  }, [editing, saveKey]);

  useEffect(() => {
    find.current = () => { setFinding(true); view.current?.openSearch({ mode: "find" }); };
    line.current = () => setGoing(true);
    return () => { find.current = undefined; line.current = undefined; };
  }, [find, line]);

  useEffect(() => { if (finding) openLongLines(view.current); }, [finding, items]);

  // Back to where the person was, once the lines are there to go back to.
  const settled = useRef(false);
  useEffect(() => {
    if (text === undefined || !view.current) return;
    if (target) { view.current.scrollTo({ type: "line", id: path, lineNumber: target.line, align: tail ? "nearest" : "center" }); if (!tail) view.current.setSelectedLines({ id: path, range: { start: target.line, end: target.line } }); settled.current = true; }
    else if (!settled.current) { settled.current = true; if (place) view.current.scrollTo({ type: "position", position: place }); }
  }, [text, target, path]); // eslint-disable-line react-hooks/exhaustive-deps

  if (text === undefined) return <Opening />;
  const go = (at: number) => { view.current?.scrollTo({ type: "line", id: path, lineNumber: at, align: "center" }); view.current?.setSelectedLines({ id: path, range: { start: at, end: at } }); };
  const conflict = held && (edit!.stale || saving === "conflict") && saving !== "busy";
  return <EditProvider createEditor={createEditor}><div className="flex h-full flex-col">
    {(conflict || saving === "failed") && <div role="alert" className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-1.5">
      <p className="mr-auto">{conflict ? "This file changed while you were editing it." : "This could not be saved. Your words are still here."}</p>
      {conflict ? <><Button variant="outline" size="sm" onClick={() => void save(true)}>Keep mine</Button><Button variant="outline" size="sm" onClick={drop}>Take theirs</Button></> : <Button variant="outline" size="sm" onClick={() => void save()}>Try again</Button>}
    </div>}
    <FileControls>
      {edit && <span data-yields className="flex items-center gap-0.5">{editing ? <><Button variant="ghost" size="sm" className={held ? TIGHT : undefined} onClick={drop}>{held ? "Discard" : "Done"}</Button><Button size="sm" className={held ? undefined : TIGHT} disabled={!held || conflict} loading={saving === "busy"} onClick={() => void save()}>Save</Button></>
        : <Button variant="ghost" size="sm" onClick={() => setPen(true)}>Edit</Button>}</span>}
      {going && <GoToLine onGo={go} onClose={() => setGoing(false)} />}
      {!going && !finding && <FindAndWrap onFind={() => find.current?.()} wrap={wrap} onWrap={onWrap} onDiscard={editing && held ? drop : undefined} />}
    </FileControls>
    <CodeView ref={view} containerRef={box} items={items} disableWorkerPool className="files-code min-h-0 flex-1 overflow-auto outline-hidden" style={codeStyle}
      options={{ ...longLineOptions, theme: editing && ink ? { dark: ink, light: ink } : CODE_THEME, unsafeCSS: CODE_RULES, disableFileHeader: true, overflow: wrap ? "wrap" : "scroll", enableLineSelection: true, itemMetrics: { lineHeight: LINE }, layout: { paddingTop: 10, paddingBottom: 40, gap: 0 },
        searchOptions: { disableShortcuts: true }, onSearchStateChange: state => setFinding(Boolean(state)) }}
      renderSearchPanel={(search, inputRef) => <Finder search={search} inputRef={inputRef} host={controls} />}
      onScroll={onPlace} onSelectedLinesChange={selection => onLines?.(selection ? { from: Math.min(selection.range.start, selection.range.end), to: Math.max(selection.range.start, selection.range.end) } : null)}
      onItemEditChange={editing ? event => edit!.change((event.editor as Editor<"file", undefined, undefined>).getText()) : undefined}
      onItemEditComplete={() => "reject"} />
  </div></EditProvider>;
}
