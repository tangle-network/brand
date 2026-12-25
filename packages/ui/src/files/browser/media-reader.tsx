import { Scan } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "../../primitives/button";
import { detectFileFormat, fileExtension } from "../file-format";
import { FileControls } from "./file-controls";
import type { ReaderProps } from "./readers";

const TYPES: Record<string, string> = { svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", pdf: "application/pdf", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4" };

/** An address a browser element can load this file from. */
export function useFileUrl({ file, path, source }: Pick<ReaderProps, "file" | "path" | "source">, stream = false) {
  const direct = stream ? source.href?.(path) : undefined;
  const [url, setUrl] = useState(direct), [failed, setFailed] = useState<unknown>();
  useEffect(() => {
    if (direct) { setUrl(direct); return; }
    let made: string | undefined, current = true;
    file.blob(TYPES[fileExtension(path)]).then(blob => { if (current) { made = URL.createObjectURL(blob); setUrl(made); } }, (error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; if (made) URL.revokeObjectURL(made); };
  }, [file, path, direct]);
  if (failed) throw failed;
  return url;
}

export function ImageReader(props: ReaderProps) {
  const url = useFileUrl(props), [whole, setWhole] = useState(true), [size, setSize] = useState<[number, number]>();
  return <div className="grid h-full overflow-auto bg-[var(--surface-chrome)] p-6">
    <FileControls>
      {size && <span className="px-2 whitespace-nowrap text-muted-foreground tabular-nums">{size[0].toLocaleString()} × {size[1].toLocaleString()}</span>}
      <Button variant="ghost" size="icon-sm" aria-pressed={!whole} aria-label="Actual size" title="Actual size" onClick={() => setWhole(!whole)}><Scan aria-hidden /></Button>
    </FileControls>
    {url && <img src={url} alt={props.path.slice(props.path.lastIndexOf("/") + 1)} onLoad={event => setSize([event.currentTarget.naturalWidth, event.currentTarget.naturalHeight])}
      className={whole ? "m-auto max-h-full min-h-0 max-w-full object-contain" : "m-auto max-w-none"} />}
  </div>;
}

export function PlayReader(props: ReaderProps) {
  const url = useFileUrl(props, true), name = props.path.slice(props.path.lastIndexOf("/") + 1);
  return <div className="grid h-full place-items-center overflow-auto bg-[var(--surface-chrome)] p-6">
    {url && (detectFileFormat(props.path) === "video" ? <video controls playsInline src={url} aria-label={name} className="max-h-full max-w-full" /> : <audio controls src={url} aria-label={name} className="w-full max-w-xl" />)}
  </div>;
}
