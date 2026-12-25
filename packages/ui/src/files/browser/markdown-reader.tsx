import { useEffect, useMemo, useRef, useState } from "react";
import { Markdown } from "../../markdown/markdown";
import { OpenBytes } from "./source";
import { Opening } from "./opening";
import type { ReaderProps } from "./readers";

const outside = /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i;
/** A path as a document writes it, from the top of the source. */
export function pathFrom(document: string, link: string): string | undefined {
  if (outside.test(link)) return undefined;
  const words = decodeURI(link.replace(/[?#].*$/, ""));
  const parts = words.startsWith("/") ? [] : document.split("/").slice(0, -1);
  for (const part of words.split("/")) if (part === "..") parts.pop(); else if (part && part !== ".") parts.push(part);
  return parts.join("/");
}

/** A document as its writer meant it. Its pictures come from the same source, and its links to other files open here. */
export default function MarkdownReader({ file, path, source, place, onPlace, onOpen }: ReaderProps) {
  const [text, setText] = useState<string>(), [failed, setFailed] = useState<unknown>();
  const [pictures, setPictures] = useState<ReadonlyMap<string, string>>(new Map());
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let current = true;
    file.text().then(words => { if (current) setText(words); }, (error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file]);
  useEffect(() => {
    if (!text) return;
    let current = true;
    const urls: string[] = [];
    const wanted = new Set([...text.matchAll(/!\[[^\]]*\]\(\s*<?([^\s)>]+)|<img[^>]+src=["']([^"']+)/g)].flatMap(([, a, b]) => pathFrom(path, a ?? b ?? "") ?? []));
    for (const picture of wanted) void (async () => {
      try {
        const bytes = await OpenBytes.open(source, picture);
        const url = URL.createObjectURL(await bytes.blob(/\.svg$/i.test(picture) ? "image/svg+xml" : undefined));
        urls.push(url);
        if (current) setPictures(known => new Map(known).set(picture, url)); else URL.revokeObjectURL(url);
      } catch { /* The reader keeps the picture's own words. */ }
    })();
    return () => { current = false; for (const url of urls) URL.revokeObjectURL(url); };
  }, [text, path, source]);
  useEffect(() => { if (text !== undefined && page.current && place) page.current.scrollTop = place; }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = useMemo(() => text?.replace(/^---\n[\s\S]*?\n---\n/, ""), [text]);
  if (failed) throw failed;
  if (words === undefined) return <Opening />;
  return <div ref={page} tabIndex={-1} className="h-full overflow-auto outline-hidden" onScroll={event => onPlace(event.currentTarget.scrollTop)}
    onClickCapture={event => {
      const link = (event.target as HTMLElement).closest?.("a[href]")?.getAttribute("href"), to = link ? pathFrom(path, link) : undefined;
      if (!to || event.metaKey || event.ctrlKey) return;
      event.preventDefault(); event.stopPropagation();
      onOpen(to);
    }}>
    <article className="mx-auto max-w-[76ch] px-6 py-8 text-[length:var(--type-secondary,15px)] [--code-font-size:var(--files-code,15px)] [--transcript-font-size:var(--files-code,15px)] [&_.tangle-prose]:text-[length:inherit] [&_.tangle-prose>:is(p,ul,ol,blockquote)+:is(p,ul,ol,blockquote)]:mt-[1em]! [&_>div>:first-child]:mt-0 @max-[640px]/files:px-4 @max-[640px]/files:py-5">
      <Markdown urlTransform={(url, key) => key === "src" ? pictures.get(pathFrom(path, url) ?? "") ?? url : url}>{words}</Markdown>
    </article>
  </div>;
}
