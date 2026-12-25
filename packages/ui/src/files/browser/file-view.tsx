import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "../../primitives/button";
import { SegmentedControl } from "../../primitives/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../primitives/select";
import { formatBytes } from "../../utils/format";
import { FileIcon } from "./file-icon";
import { FileControls } from "./file-controls";
import { fileReaders, readersFor, type FileReader, type ReaderProps } from "./readers";
import { FileError, OpenBytes, troubleOf, type FileSource, type FileTrouble } from "./source";

const SAY: Record<FileTrouble, string> = {
  gone: "This file is no longer here.",
  offline: "You are offline, and this file was not read before the connection went.",
  denied: "You do not have access to this file.",
  busy: "The computer these files are on is busy.",
  conflict: "This file changed while you were editing it.",
  unreadable: "This file could not be read.",
};

/** What happened, and the way on. */
export function Trouble({ trouble, retry, children }: { trouble: FileTrouble; retry?: () => void; children?: ReactNode }) {
  return <div role="alert" className="grid h-full place-content-center justify-items-center gap-4 p-6 text-center">
    <p className="max-w-[44ch] text-balance">{SAY[trouble]}</p>
    <div className="flex gap-2">{retry && trouble !== "gone" && <Button variant="outline" size="sm" onClick={retry}>Try again</Button>}{children}</div>
  </div>;
}

class Guard extends Component<{ children: ReactNode; version?: string; retry: () => void }, { error?: unknown }> {
  state: { error?: unknown } = {};
  // A newer version may well be readable.
  componentDidUpdate(before: { version?: string }) { if (before.version !== this.props.version && this.state.error !== undefined) this.setState({ error: undefined }); }
  static getDerivedStateFromError(error: unknown) { return { error }; }
  render() { return this.state.error === undefined ? this.props.children : <Trouble trouble={troubleOf(this.state.error)} retry={() => { this.setState({ error: undefined }); this.props.retry(); }} />; }
}

/** A download for a kind of file that cannot be drawn here. */
function Unread({ file, path, source }: Pick<ReaderProps, "file" | "path" | "source">) {
  const [busy, setBusy] = useState(false);
  return <div className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
    <FileIcon path={path} size={40} />
    <p><strong className="font-semibold">{path.slice(path.lastIndexOf("/") + 1)}</strong><br /><span className="text-muted-foreground">{formatBytes(file.size)}</span></p>
    <Button variant="outline" size="sm" loading={busy} onClick={() => { setBusy(true); void saveFile(source, path, file).finally(() => setBusy(false)); }}>Download</Button>
  </div>;
}

/** Saves a file to the person's computer: from its own address when it has one, or from the bytes. */
export async function saveFile(source: FileSource, path: string, open?: OpenBytes) {
  const direct = source.href?.(path), url = direct ?? URL.createObjectURL(await (open ?? await OpenBytes.open(source, path)).blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = path.slice(path.lastIndexOf("/") + 1);
  link.click();
  if (!direct) setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export interface FileViewProps {
  source: FileSource;
  path: string;
  /** Read again when this changes. The old words stay until the new ones are here. */
  version?: string;
  /** Kinds the host reads itself, before the built-in ones. */
  readers?: readonly FileReader[];
  /** Show it this way alone, by the word on the switch, and leave the switch out. */
  only?: string;
  target?: ReaderProps["target"];
  tail?: boolean;
  /** Where the person was, kept by the host. */
  places?: { get: (key: string) => number | undefined; set: (key: string, top: number) => void };
  onLines?: ReaderProps["onLines"];
  edit?: ReaderProps["edit"];
  onOpen?: (path: string) => void;
  /** Hears of a file before it is drawn, and answers whether it was opened as a folder instead. */
  onFolder?: (path: string, file: OpenBytes) => Promise<boolean>;
  /** One more way to see the file, such as its changes. */
  extra?: { label: string; first?: boolean; children: ReactNode };
}

/** One file, read by whatever reads its kind. It works alone, in a chat or a card, and as the page of a browser. */
export function FileView({ source, path, version, readers, only, target, tail, places, onLines, onOpen, onFolder, edit, extra }: FileViewProps) {
  const [open, setOpen] = useState<{ file: OpenBytes; binary: boolean; path: string }>(), [trouble, setTrouble] = useState<FileTrouble>(), [again, setAgain] = useState(0);
  const reading = useRef<OpenBytes>(undefined);
  const [picked, setPicked] = useState<{ path: string; label: string }>();
  useEffect(() => {
    let current = true;
    OpenBytes.open(source, path).then(async file => {
      const binary = await file.binary();
      if (onFolder && await onFolder(path, file).catch(() => false)) { file.close(); return; }
      if (!current) { file.close(); return; }
      // The old words are read until the new ones take their place.
      reading.current?.close();
      reading.current = file;
      setTrouble(undefined);
      setOpen({ file, binary, path });
    }, (error: unknown) => {
      if (!current) return;
      // A failed refresh leaves the words that were read. A file that is gone says so.
      if (error instanceof FileError && error.trouble === "gone" || open?.path !== path) { setOpen(undefined); setTrouble(troubleOf(error)); }
    });
    return () => { current = false; };
  }, [source, path, version, again]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => reading.current?.close(), []);
  const retry = useCallback(() => { setTrouble(undefined); setAgain(n => n + 1); }, []);
  const ready = open?.path === path ? open : undefined;
  const ways = useMemo(() => ready ? readersFor({ path, size: ready.file.size, binary: ready.binary }, [...readers ?? [], ...fileReaders]).filter(way => !only || way.label === only) : [], [ready, path, readers, only]);
  const labels = [...ways.map(way => way.label), ...extra ? [extra.label] : []];
  // A line can only be shown where there are lines.
  const asked = picked?.path === path && labels.includes(picked.label) ? picked.label : extra?.first ? extra.label : target || edit?.draft !== undefined ? ways.find(way => way.label === "Source")?.label : undefined;
  const label = asked ?? labels[0], way = ways.find(way => way.label === label), key = `${path}\n${label}`;
  useEffect(() => { if (target) setPicked(undefined); }, [target]);

  const pick = (next: string) => setPicked({ path, label: next });
  if (trouble) return <Trouble trouble={trouble} retry={retry} />;
  if (!ready) return <Waiting />;
  return <Guard key={`${path}:${again}`} version={version} retry={retry}>
    {labels.length > 1 && <FileControls>
      <SegmentedControl className="order-first @max-[640px]/files:hidden @max-[560px]/bar:hidden" size="sm" aria-label="View" value={label!} onValueChange={pick} options={labels.map(value => ({ value, label: value }))} />
      <Select value={label} onValueChange={pick}>
        <SelectTrigger size="sm" aria-label="View" className="order-first hidden w-auto gap-1 border-transparent bg-transparent px-2 @max-[640px]/files:flex @max-[560px]/bar:flex"><SelectValue /></SelectTrigger>
        <SelectContent>{labels.map(value => <SelectItem key={value} value={value}>{value}</SelectItem>)}</SelectContent>
      </Select>
    </FileControls>}
    {extra && label === extra.label ? extra.children : way ? <Suspense fallback={<Waiting />}><way.Reader key={key} file={ready.file} path={path} source={source} target={target} tail={tail} place={places?.get(key) ?? 0} onPlace={top => places?.set(key, top)} onLines={onLines} edit={edit} onOpen={onOpen ?? (() => undefined)} /></Suspense>
      : <Unread file={ready.file} path={path} source={source} />}
  </Guard>;
}

/** Nothing for a moment, so a fast file does not flicker, and then a word. */
function Waiting() {
  const [late, setLate] = useState(false);
  useEffect(() => { const wait = setTimeout(() => setLate(true), 400); return () => clearTimeout(wait); }, []);
  return <div role="status" className="grid h-full place-items-center text-muted-foreground">{late && "Opening"}</div>;
}
