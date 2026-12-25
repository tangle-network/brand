import { Download, FolderOpen, Moon, Smartphone, Sun } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { FileBrowser } from "./file-browser";
import { folderSource, gigabyteSource, linuxSource, documentsSource, playSource, repositorySource } from "./file-browser.fixtures";
import { sealedPage } from "./sealed-page.fixtures";
import { Button } from "../../primitives/button";
import { SegmentedControl } from "../../primitives/segmented-control";

const readers = [sealedPage];
const repository = repositorySource("try-repository");
const SOURCES = { repository: "Code", play: "A public play", documents: "Documents", linux: "86,680 files", gigabyte: "1 GB log" } as const;
type Which = keyof typeof SOURCES | "folder";

/** The browser over every kind of source, for a review page. */
export function Try() {
  const [which, setWhich] = useState<Which>("repository"), [phone, setPhone] = useState(false), [dark, setDark] = useState(true), [folder, setFolder] = useState<File[]>([]);
  const [writing, setWriting] = useState<() => void>(), [online, setOnline] = useState(true);
  const pick = useRef<HTMLInputElement>(null);
  const source = useMemo(() => which === "repository" ? repository : which === "play" ? playSource() : which === "documents" ? documentsSource() : which === "linux" ? linuxSource() : which === "gigabyte" ? gigabyteSource() : folderSource(folder), [which, folder]);
  const theme = (next: boolean) => { setDark(next); document.documentElement.setAttribute("data-theme", next ? "dark" : "light"); };
  return <div className="flex h-dvh flex-col bg-[var(--surface-chrome)] text-[length:var(--type-secondary,15px)] text-foreground [--control-text-sm:var(--type-secondary,15px)]">
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto px-3 py-2 *:shrink-0">
      <SegmentedControl size="sm" aria-label="Files to try" value={which} onValueChange={next => setWhich(next)} options={[...Object.entries(SOURCES).map(([value, label]) => ({ value: value as Which, label })), ...folder.length ? [{ value: "folder" as Which, label: "Yours" }] : []]} />
      <Button variant="ghost" size="sm" onClick={() => pick.current?.click()}><FolderOpen aria-hidden />Open a folder of yours</Button>
      <input ref={pick} type="file" hidden multiple {...{ webkitdirectory: "" }} onChange={event => { const files = [...event.target.files ?? []].filter(file => !/(^|\/)(node_modules|\.git)\//.test(file.webkitRelativePath)); if (files.length) { setFolder(files); setWhich("folder"); } }} />
      <span className="shrink! flex-1" />
      {which === "repository" && <>
        <Button variant="ghost" size="sm" aria-pressed={Boolean(writing)} onClick={() => { if (writing) { writing(); setWriting(undefined); } else { const stop = repository.replay(); setWriting(() => stop); } }}>{writing ? "Stop the agent" : "Let an agent write"}</Button>
        <Button variant="ghost" size="sm" aria-pressed={!online} onClick={() => { repository.setOnline(!online); setOnline(!online); }}>Go offline</Button></>}
      <Button variant="ghost" size="icon-sm" aria-pressed={phone} aria-label="Phone width" title="Phone width" onClick={() => setPhone(!phone)}><Smartphone aria-hidden /></Button>
      <Button variant="ghost" size="icon-sm" aria-label={dark ? "Light" : "Dark"} title={dark ? "Light" : "Dark"} onClick={() => theme(!dark)}>{dark ? <Sun aria-hidden /> : <Moon aria-hidden />}</Button>
    </div>
    <div className="mx-auto min-h-0 w-full flex-1 border-t border-border data-[phone=true]:max-w-[390px] data-[phone=true]:border-x" data-phone={phone}>
      <FileBrowser key={which} source={source} readers={readers} page title={which === "play" ? "The World, Warm" : which === "linux" ? "linux 6.12" : undefined} start={which === "linux" ? "Makefile" : which === "repository" ? "src/chat/chat-container.tsx" : undefined}
        actions={which === "play" && !phone ? <Button variant="ghost" size="icon-sm" aria-label="Download every file" title="Download every file"><Download aria-hidden /></Button> : undefined} />
    </div>
  </div>;
}

/** One file in a chat: its name, its controls and nothing else. */
export function Glance() {
  const source = useMemo(() => repositorySource("glance"), []);
  const [path, setPath] = useState("src/chat/hand-over.tsx");
  return <div className="mx-auto grid max-w-3xl gap-4 p-6">
    <p>What an agent hands over is one component. <button type="button" className="underline" onClick={() => setPath("README.md")}>The readme</button> says how to call it.</p>
    <div className="h-96 overflow-hidden rounded-xl border border-border"><FileBrowser show="file" source={source} path={path} remember={false} /></div>
  </div>;
}
