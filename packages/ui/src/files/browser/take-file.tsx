import { Check, Copy, Download } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "../../primitives/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../primitives/dropdown-menu";
import { copyText } from "../../utils/copy-text";
import { ActionsContext, FOLDS_LAST } from "./file-controls";
import { saveFile, type FileSource, type OpenBytes } from "./source";

/** More text than this is no use on a clipboard, and makes the page wait. */
const MOST = 16 << 20;
interface Take { copy?: () => void; save: () => void; said?: string; busy: boolean }
const TakeContext = createContext<Take | undefined>(undefined);

/** Copying and saving the open file, for the button in the bar and for a menu a reader has of its own. */
export function TakeFile({ source, path, file, text, draft, off, children }: { source: FileSource; path: string; file: OpenBytes; text: boolean; draft?: string; /** The host shows the file alone. */ off?: boolean; children: ReactNode }) {
  const [said, say] = useState<string>(), [busy, setBusy] = useState(false);
  useEffect(() => { say(undefined); }, [path]);
  useEffect(() => { if (said !== "Copied") return; const wait = setTimeout(() => say(undefined), 1500); return () => clearTimeout(wait); }, [said]);
  const take = useMemo<Take>(() => ({
    said, busy,
    ...(text && file.size <= MOST && { copy: () => { void (draft === undefined ? file.text() : Promise.resolve(draft)).then(copyText).catch(() => false).then(done => say(done ? "Copied" : "Could not copy it")); } }),
    save: () => { setBusy(true); say(undefined); void saveFile(source, path, file).catch(() => say("Could not download it")).finally(() => setBusy(false)); },
  }), [source, path, file, text, draft, said, busy]);
  return <TakeContext.Provider value={off ? undefined : take}>{children}</TakeContext.Provider>;
}

/** Copy all and Download behind one button, or Download alone for what is not text. */
export function TakeButton() {
  const take = useContext(TakeContext), folds = useContext(ActionsContext)?.folds;
  return take ? <>
    <span role="status" className={take.said && take.said !== "Copied" ? "order-last px-1 whitespace-nowrap" : "sr-only"}>{take.said}</span>
    <span data-take data-yields className={`order-last flex ${folds ? FOLDS_LAST : ""}`}>
      {take.copy ? <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" loading={take.busy} aria-label="Copy or download" title="Copy or download">{take.said === "Copied" ? <Check aria-hidden /> : <Download aria-hidden />}</Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end"><TakeItems /></DropdownMenuContent>
      </DropdownMenu>
        : <Button variant="ghost" size="icon-sm" loading={take.busy} aria-label="Download" title="Download" onClick={take.save}><Download aria-hidden /></Button>}
    </span>
  </> : null;
}
/** Whether the file was just copied, for the button whose menu did it. */
export const useCopied = () => useContext(TakeContext)?.said === "Copied";

/** The same two as lines of a menu. Nothing where the host shows the file alone. */
export function TakeItems() {
  const take = useContext(TakeContext);
  return take ? <>
    {take.copy && <DropdownMenuItem onSelect={take.copy}><Copy aria-hidden className="size-4" />Copy all</DropdownMenuItem>}
    <DropdownMenuItem onSelect={take.save}><Download aria-hidden className="size-4" />Download</DropdownMenuItem>
  </> : null;
}
