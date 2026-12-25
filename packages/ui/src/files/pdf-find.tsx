/** The words of a PDF: laid over the drawing so they can be selected and read aloud, and searched page by page. */

import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { BarContext } from "./browser/file-controls";
import { bring, paint, placesOf, unpaint } from "./find-marks";
import type { PdfjsLib } from "./pdf-loader";

/** The words lie over the drawing, unseen. They are part of the picture under them, so a mark darkens the paper and leaves the ink. Only a search pays for that. */
export const WORDS_CSS = `
.pdf-words { position: absolute; inset: 0; overflow: clip; color-scheme: light; line-height: 1; letter-spacing: normal; text-align: initial; text-size-adjust: none; transform-origin: 0 0; }
.pdf-words :is(span, br) { position: absolute; color: transparent; white-space: pre; cursor: text; transform-origin: 0 0; }
.pdf-words > :not(.markedContent), .pdf-words .markedContent span:not(.markedContent) {
  font-size: calc(var(--total-scale-factor) * var(--min-font-size, 1) * var(--font-height, 0px));
  transform: rotate(var(--rotate, 0deg)) scaleX(var(--scale-x, 1)) scale(calc(1 / var(--min-font-size, 1)));
}
.pdf-words .markedContent { display: contents; }
.pdf-words ::selection { color: transparent; background: color-mix(in srgb, Highlight 35%, transparent); }
[data-marked] .pdf-words { mix-blend-mode: multiply; }
.pdf-words ::highlight(tangle-find) { background: color-mix(in srgb, Mark 55%, white); }
.pdf-words ::highlight(tangle-find-now) { background: orange; color: transparent; }
`;

/** One page's words, sized by `--total-scale-factor` so a zoom does not lay them out again. */
export function PdfWords({ page, TextLayer, scale }: { page: PDFPageProxy; TextLayer: PdfjsLib["TextLayer"]; scale: number }) {
  const words = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let layer: InstanceType<PdfjsLib["TextLayer"]> | undefined, live = true;
    void page.getTextContent().then(async textContentSource => {
      if (!live) return;
      // Each word is measured before the next is added. On the page, each of those would have the whole page styled again.
      const container = document.createElement("div");
      container.className = "pdf-words";
      layer = new TextLayer({ textContentSource, container, viewport: page.getViewport({ scale: 1 }) });
      await layer.render();
      if (live) words.current?.replaceChildren(container);
    }).catch(() => { /* The page still shows. */ });
    return () => { live = false; layer?.cancel(); };
  }, [page, TextLayer]);
  return <div ref={words} style={{ "--total-scale-factor": scale } as React.CSSProperties} />;
}

/** What a page says, in the order its words are drawn. */
async function pageText(page: PDFPageProxy) {
  const { items } = await page.getTextContent();
  return items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "").join("");
}

/** Every page that holds these words, once for each time it does, as the pages are read. */
export function usePdfFind(doc: PDFDocumentProxy, area: RefObject<HTMLElement | null>, show: (page: number) => void) {
  const [words, look] = useState<string>();
  const [{ hits, read }, set] = useState({ hits: [] as number[], read: 0 }), [at, choose] = useState(0);
  const texts = useRef(new Map<number, string>()), count = doc.numPages;
  const { find } = useContext(BarContext);
  useEffect(() => { find.current = () => look(known => known ?? ""); return () => { find.current = undefined; }; }, [find]);
  useEffect(() => { texts.current.clear(); }, [doc]);

  const needle = words?.trim() ? words.toLowerCase().replace(/\s/g, " ") : "";
  useEffect(() => {
    set({ hits: [], read: 0 });
    choose(0);
    if (!needle) return;
    let live = true;
    const wait = setTimeout(async () => {
      let found: number[] = [];
      for (let n = 1; n <= count && live; n++) {
        if (!texts.current.has(n)) texts.current.set(n, (await doc.getPage(n).then(pageText).catch(() => "")).toLowerCase().replace(/\s/g, " "));
        const text = texts.current.get(n)!;
        for (let place = text.indexOf(needle); place >= 0; place = text.indexOf(needle, place + needle.length)) found.push(n);
        if (!live || (n % 8 && n !== count)) continue;
        const more = found;
        found = [];
        set(now => ({ hits: more.length ? now.hits.concat(more) : now.hits, read: n }));
      }
    }, 120);
    return () => { live = false; clearTimeout(wait); };
  }, [doc, count, needle]);

  const index = Math.min(at, Math.max(0, hits.length - 1)), hit = hits[index], nth = hit === undefined ? 0 : index - hits.indexOf(hit);
  useEffect(() => { if (hit !== undefined) show(hit); }, [hit, show]);
  // The words of a page are drawn a moment after the page, and again when it comes back on screen.
  useLayoutEffect(() => {
    const root = area.current;
    if (!needle || !root) return;
    let now: Range | undefined, leave: (() => void) | undefined;
    const mark = () => {
      const all: Range[] = [];
      let here: Range[] = [];
      for (const page of root.querySelectorAll("[data-page-number]")) {
        const found = placesOf(page, needle);
        all.push(...found);
        if (page.getAttribute("data-page-number") === String(hit)) here = found;
      }
      now = here[Math.min(nth, here.length - 1)];
      paint(all, now);
      if (now && !leave) leave = bring(root.firstElementChild, () => now);
    };
    mark();
    const watch = new MutationObserver(mark);
    watch.observe(root, { childList: true, subtree: true });
    return () => { watch.disconnect(); leave?.(); unpaint(); };
  }, [area, needle, hit, nth]);

  const move = useCallback((by: number) => choose((index + by + hits.length) % Math.max(1, hits.length)), [index, hits.length]);
  return { on: words !== undefined, marked: Boolean(needle), open: () => look(""),
    bar: { words: words ?? "", onWords: look, count: hits.length, at: index, busy: needle && read < count ? `${Math.round(read / count * 100)}%` : undefined,
      onNext: () => move(1), onPrevious: () => move(-1), onClose: () => { look(undefined); area.current?.focus({ preventScroll: true }); } } };
}
