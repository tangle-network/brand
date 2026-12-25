/**
 * PdfViewer — renders a PDF's pages to canvas with pdf.js, so a document reads
 * the same in every browser, phones included. A continuous column of pages
 * with page navigation, zoom and fit-to-width, and Download.
 *
 * Only pages within a screen of the visible area hold a canvas; the rest keep
 * their size and release theirs, so a long document stays inside the canvas
 * memory a phone allows.
 *
 * When pdf.js is not installed or cannot open the file, the viewer says so
 * and falls back to the browser's own viewer through `<object>`, and from
 * there to a FileCard where the browser has none (Android Chrome).
 */

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { fieldPresentation } from "../lib/control-presentation";
import { focusRingInset } from "../lib/focus";
import { formatBytes } from "../utils/format";
import { cn } from "../lib/utils";
import { Button } from "../primitives/button";
import { FileFrame, FileLoading, FileNotice, type RenderFileFrame } from "./file-card";
import { isMissingPdfjsError, loadPdfjs, pdfAssetParams, type PdfjsLib } from "./pdf-loader";
import { FindInFile } from "./browser/file-controls";
import { PdfWords, usePdfFind, WORDS_CSS } from "./pdf-find";

export interface PdfViewerProps {
  /**
   * The PDF: an object URL, a data URL, or an http(s) URL. A URL on another
   * origin must allow this one through CORS; when it does not, the viewer
   * falls back to the browser's viewer.
   */
  src: string;
  /** One-based physical page to open in the page reader. Defaults to the first page. */
  initialPage?: number;
  /** Names the document for assistive technology and the fallback card. */
  filename?: string;
  /** Size in bytes, shown on the fallback card. */
  size?: number;
  /** Adds a Download button to the toolbar and the fallback card. */
  onDownload?: () => void;
  /** Give the viewer a height; it scrolls its pages inside it. */
  className?: string;
}

/** pdf.js measures in points; CSS pixels are 96 to the inch. */
const PDF_TO_CSS = 96 / 72;
const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
const MIN_ZOOM = ZOOM_STEPS[0];
const MAX_ZOOM = ZOOM_STEPS[ZOOM_STEPS.length - 1];
/** Matches the column's `p-3`. */
const COLUMN_PADDING = 12;
/**
 * iOS Safari refuses to draw a canvas above 4096 × 4096 pixels. Past that, a
 * page renders below the device pixel ratio, softer but whole.
 */
const MAX_CANVAS_PIXELS = 4096 * 4096;

/** A longer document reads each page as the reader comes near it. */
const READ_AHEAD = 100;
/** How much of a file is asked for at once when only the parts the pages need are read. */
const PART = 1 << 18;

/** A file that can be read a part at a time, so a long document opens before all of it is here. */
export interface PdfBytes {
  size: number;
  read: (from: number, to: number) => Promise<Uint8Array>;
  blob: (type?: string) => Promise<Blob>;
}

type ZoomSetting = { mode: "fit" } | { mode: "manual"; value: number };

type LoadState =
  | { status: "loading"; percent?: number }
  | { status: "ready"; doc: PDFDocumentProxy; TextLayer: PdfjsLib["TextLayer"] }
  | { status: "fallback"; notice: string; retry: boolean };

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * pdf.js streams an http(s) URL itself, with range requests, so the first
 * page shows before a long file finishes downloading. It reads other URLs
 * through XMLHttpRequest, which not every browser allows for a data URL, so
 * those are read here and handed over as bytes.
 */
async function documentSource(
  src: string,
  signal: AbortSignal,
): Promise<{ url: string } | { data: Uint8Array }> {
  if (/^https?:/i.test(new URL(src, document.baseURI).protocol)) return { url: src };
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error(`Reading the PDF failed with status ${response.status}.`);
  return { data: new Uint8Array(await response.arrayBuffer()) };
}

/** What the reader is told when the viewer falls back, and whether retrying can help. */
function fallbackFor(error: unknown): { notice: string; retry: boolean } {
  if (isMissingPdfjsError(error)) {
    return {
      notice: "This is the browser's PDF viewer, because this app does not include the page viewer.",
      retry: false,
    };
  }
  const name = error instanceof Error ? error.name : "";
  if (name === "PasswordException") {
    return {
      notice: "This PDF is password-protected, so it opens in the browser's PDF viewer.",
      retry: false,
    };
  }
  if (name === "InvalidPDFException") {
    return { notice: "This file could not be read as a PDF.", retry: false };
  }
  const status = (error as { status?: unknown } | null)?.status;
  if (name === "ResponseException" && typeof status === "number" && status > 0) {
    return { notice: `The PDF could not be downloaded (HTTP ${status}).`, retry: true };
  }
  return {
    notice: "The page viewer could not open this PDF, so this is the browser's PDF viewer.",
    retry: true,
  };
}

export function PdfViewer({ src, initialPage, filename = "Document", onDownload, className, size }: PdfViewerProps) {
  return <PdfPages src={src} initialPage={initialPage} filename={filename} renderFrame={(body, controls) =>
    <FileFrame filename={filename} mimeType="application/pdf" onDownload={onDownload} className={className} toolbar={controls}>
      {body}
    </FileFrame>} size={size} />;
}

export function PdfPages({ src, bytes, initialPage, filename, renderFrame, size = bytes?.size }: Pick<PdfViewerProps, "initialPage" | "size"> & {
  src?: string;
  /** The file itself, where there is no address to read it from. */
  bytes?: PdfBytes;
  filename: string;
  renderFrame: RenderFileFrame;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    let active = true;
    let destroy: (() => Promise<void>) | undefined;
    const abort = new AbortController();
    setState({ status: "loading" });

    const fail = (error: unknown) => {
      if (!active) return;
      // The notice tells the reader; this tells the developer why.
      console.error(`PdfViewer: falling back to the browser's PDF viewer for ${filename}.`, error);
      setState({ status: "fallback", ...fallbackFor(error) });
    };

    (async () => {
      const pdfjs = await loadPdfjs();
      const range = bytes && new pdfjs.PDFDataRangeTransport(bytes.size, null);
      const source = range ? { range, rangeChunkSize: PART, disableAutoFetch: true, disableStream: true } : await documentSource(src!, abort.signal);
      if (!active) return;
      const task = pdfjs.getDocument({ ...source, ...pdfAssetParams() });
      destroy = () => task.destroy();
      // A read that fails leaves the document waiting for ever, so it ends here instead.
      const failed = new Promise<never>((_, reject) => {
        if (range) range.requestDataRange = (from: number, to: number) => void bytes!.read(from, to).then(part => range.onDataRange(from, part.slice())).catch(reject);
      });
      failed.catch(() => { /* Whoever waits for the document hears it. */ });
      task.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
        if (active && total > 0) {
          // Range downloads can keep reporting progress after the document opens.
          const percent = Math.min(100, Math.round((loaded / total) * 100));
          setState((current) => (current.status === "loading" ? { status: "loading", percent } : current));
        }
      };
      const doc = await Promise.race([task.promise, failed]);
      if (active) setState({ status: "ready", doc, TextLayer: pdfjs.TextLayer });
    })().catch(fail);

    return () => {
      active = false;
      abort.abort();
      // Destroying the task also destroys a document it already opened.
      void destroy?.();
    };
    // `filename` only labels the log line; a rename must not reload the file.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, bytes, attempt]);

  if (state.status === "ready") {
    return <PdfDocument doc={state.doc} TextLayer={state.TextLayer} filename={filename} initialPage={initialPage} renderFrame={renderFrame} />;
  }
  if (state.status === "loading") return renderFrame(<FileLoading filename={filename} percent={state.percent} />);
  return renderFrame(<>
    <FileNotice error>{state.notice}
      {state.retry && <Button variant="outline" size="sm" onClick={() => setAttempt(n => n + 1)}>Try again</Button>}
    </FileNotice>
    <BrowserPdf src={src} bytes={bytes} filename={filename} size={size} />
  </>);
}

/** The browser's own viewer, which reads the whole file from an address. */
function BrowserPdf({ src, bytes, filename, size }: { src?: string; bytes?: PdfBytes; filename: string; size?: number }) {
  const [made, setMade] = useState<string>();
  useEffect(() => {
    let url: string | undefined, active = true;
    if (!src) bytes?.blob("application/pdf").then(blob => { if (active) setMade(url = URL.createObjectURL(blob)); }, () => { /* The notice above says the file did not open. */ });
    return () => { active = false; if (url) URL.revokeObjectURL(url); };
  }, [src, bytes]);
  const data = src ?? made;
  return data ? <object data={data} type="application/pdf" title={filename} className="min-h-48 w-full flex-1">
    <FileNotice>This browser can’t display this PDF.{size !== undefined && ` Size: ${formatBytes(size)}.`}</FileNotice>
  </object> : null;
}

function PdfDocument({ doc, TextLayer, filename, initialPage, renderFrame }: {
  doc: PDFDocumentProxy;
  TextLayer: PdfjsLib["TextLayer"];
  filename: string;
  initialPage?: number;
  renderFrame: RenderFileFrame;
}) {
  const pageCount = doc.numPages;
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const pageElements = useRef<(HTMLDivElement | null)[]>([]);
  // Page 1 at 100%, in CSS pixels. Every page takes this size until its own
  // loads, and fit-to-width fits it.
  const [firstPage, setFirstPage] = useState<{ width: number; height: number } | null>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const [zoomSetting, setZoomSetting] = useState<ZoomSetting>({ mode: "fit" });
  const [currentPage, setCurrentPage] = useState(1);
  // The reading position as a page and a fraction of its height, so a zoom
  // or a resize keeps the same text in view. Null until the reader scrolls.
  const anchor = useRef<{ index: number; fraction: number; selected?: boolean } | null>(null);
  const registerPage = useCallback((pageNumber: number, element: HTMLDivElement | null) => {
    pageElements.current[pageNumber - 1] = element;
  }, []);

  useEffect(() => {
    let active = true;
    doc.getPage(1).then(
      (page) => {
        if (!active) return;
        const { width, height } = page.getViewport({ scale: PDF_TO_CSS });
        setFirstPage({ width, height });
      },
      () => {
        // A first page that will not load still leaves the others readable.
        if (active) setFirstPage({ width: 612 * PDF_TO_CSS, height: 792 * PDF_TO_CSS });
      },
    );
    return () => {
      active = false;
    };
  }, [doc]);

  useLayoutEffect(() => {
    if (!scroller) return;
    setAvailableWidth(scroller.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setAvailableWidth(scroller.clientWidth));
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scroller]);

  const fitZoom =
    firstPage && availableWidth > COLUMN_PADDING * 2
      ? Math.min((availableWidth - COLUMN_PADDING * 2) / firstPage.width, MAX_ZOOM)
      : 1;
  const minimumZoom = Math.min(fitZoom, MIN_ZOOM);
  const zoom = zoomSetting.mode === "fit" ? fitZoom : zoomSetting.value;

  const readPosition = useCallback(() => {
    if (!scroller) return;
    const top = scroller.scrollTop;
    const bottom = top + scroller.clientHeight;
    // A resize can clamp scrollTop before ResizeObserver runs. While the
    // chosen sheet is visible, keep it through those layout-driven scrolls.
    const selected = anchor.current?.selected && pageElements.current[anchor.current.index];
    if (selected && selected.offsetTop < bottom && selected.offsetTop + selected.offsetHeight > top) return;
    // The page with the most height on screen is the current one, except at
    // either end, where the first or last page cannot scroll to the top.
    let best = 0;
    let bestVisible = -1;
    pageElements.current.forEach((element, index) => {
      if (!element) return;
      const visible =
        Math.min(bottom, element.offsetTop + element.offsetHeight) - Math.max(top, element.offsetTop);
      if (visible > bestVisible) {
        best = index;
        bestVisible = visible;
      }
    });
    if (top + scroller.clientHeight >= scroller.scrollHeight - 1 && top > 0) best = pageCount - 1;
    const element = pageElements.current[best];
    anchor.current = {
      index: best,
      fraction: element?.offsetHeight ? (top - element.offsetTop) / element.offsetHeight : 0,
    };
    setCurrentPage(best + 1);
  }, [scroller, pageCount]);

  const goToPage = useCallback((pageNumber: number) => {
    const target = clamp(Number.isFinite(pageNumber) ? Math.trunc(pageNumber) : 1, 1, pageCount);
    const element = pageElements.current[target - 1];
    if (!scroller || !element) return;
    scroller.scrollTop = element.offsetTop - COLUMN_PADDING;
    anchor.current = {
      index: target - 1,
      fraction: element.offsetHeight ? (scroller.scrollTop - element.offsetTop) / element.offsetHeight : 0,
      selected: true,
    };
    setCurrentPage(target);
  }, [scroller, pageCount]);

  // Found words are then brought into view on their page, so nothing holds the page's top in place.
  const area = useRef<HTMLDivElement>(null);
  const attach = useCallback((element: HTMLDivElement | null) => { area.current = element; setScroller(element); }, []);
  const showPage = useCallback((pageNumber: number) => { goToPage(pageNumber); if (anchor.current) anchor.current.selected = false; }, [goToPage]);
  const find = usePdfFind(doc, area, showPage);

  const ready = Boolean(firstPage && availableWidth);
  useLayoutEffect(() => {
    if (ready && initialPage !== undefined) goToPage(initialPage);
  }, [ready, initialPage, goToPage]);

  // Individual sheets replace placeholders as they load. Keep an explicit
  // destination in view if that changes the column or the viewport dimensions.
  useLayoutEffect(() => {
    const column = pageElements.current[0]?.parentElement;
    if (!ready || !scroller || !column || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (anchor.current?.selected) goToPage(anchor.current.index + 1);
    });
    observer.observe(column);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [ready, scroller, goToPage]);

  // Restore the reading position after the page sizes change.
  useLayoutEffect(() => {
    const element = anchor.current && pageElements.current[anchor.current.index];
    if (!scroller || !anchor.current || !element) return;
    if (anchor.current.selected) goToPage(anchor.current.index + 1);
    else scroller.scrollTop = element.offsetTop + anchor.current.fraction * element.offsetHeight;
    scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
  }, [scroller, zoom, goToPage]);

  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const onScroll = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      readPosition();
    });
  };

  const resumeScrolling = () => {
    if (!anchor.current?.selected) return;
    anchor.current.selected = false;
    onScroll();
  };

  const zoomBy = (direction: 1 | -1) => {
    readPosition();
    const next =
      direction > 0
        ? ZOOM_STEPS.find((step) => step > zoom + 0.001) ?? MAX_ZOOM
        : [...ZOOM_STEPS].reverse().find((step) => step < zoom - 0.001) ?? minimumZoom;
    setZoomSetting(next < MIN_ZOOM ? { mode: "fit" } : { mode: "manual", value: next });
  };

  const percent = Math.round(zoom * 100);
  const fitting = zoomSetting.mode === "fit";

  const controls = find.on ? <FindInFile {...find.bar} /> : (
      <div
        role="group"
        aria-label={`${filename} controls`}
        className="flex shrink-0 items-center gap-0.5 [&>*]:shrink-0"
      >
        <Button type="button" variant="ghost" size="icon" aria-label="Find in this file" title="Find in this file" onClick={find.open}><Search /></Button>
        {pageCount === 1 ? (
          <span className="whitespace-nowrap px-1 text-[length:calc(13px*var(--sheet-type,1))] tabular-nums text-muted-foreground" aria-label="Page 1 of 1">1 / 1</span>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Previous page"
              title="Previous page"
              className="@max-[900px]/files:hidden"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
            >
              <ChevronLeft />
            </Button>
            <PageField current={currentPage} total={pageCount} onCommit={goToPage} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Next page"
              title="Next page"
              className="@max-[900px]/files:hidden"
              disabled={currentPage >= pageCount}
              onClick={() => goToPage(currentPage + 1)}
            >
              <ChevronRight />
            </Button>
          </>
        )}
        <div className="ml-auto flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            title="Zoom out"
            disabled={zoom <= minimumZoom + 0.001}
            onClick={() => zoomBy(-1)}
          >
            <ZoomOut />
          </Button>
          {/* The zoom level doubles as the fit-to-width control, which keeps
              the toolbar to one row at 360px. Pressed while fitting. */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={`${percent}%, fit to width`}
            title="Fit to width"
            aria-pressed={fitting}
            className={cn(
              "min-w-12 px-1.5 tabular-nums",
              fitting && "bg-primary/10 text-[var(--accent-text)] hover:text-[var(--accent-text)]",
            )}
            onClick={() => {
              readPosition();
              setZoomSetting({ mode: "fit" });
            }}
          >
            {percent}%
          </Button>
          <span className="sr-only" aria-live="polite">
            Zoom {percent}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            title="Zoom in"
            disabled={zoom >= MAX_ZOOM - 0.001}
            onClick={() => zoomBy(1)}
          >
            <ZoomIn />
          </Button>
        </div>
      </div>
  );
  return renderFrame(
      <div
        ref={attach}
        data-marked={find.marked ? "" : undefined}
        tabIndex={0}
        role="region"
        aria-label={filename}
        onScroll={onScroll}
        onWheel={(event) => { if (event.deltaY) resumeScrolling(); }}
        onTouchMove={resumeScrolling}
        onPointerDown={(event) => { if (event.target === event.currentTarget) resumeScrolling(); }}
        onKeyDown={(event) => {
          // A linked page can still be settling when the reader takes focus.
          // Move this scroll region explicitly before a layout update can
          // restore the linked page over the browser's deferred key scroll.
          if ((event.key === "Home" || event.key === "End") && event.target === event.currentTarget
              && !event.altKey && !event.metaKey && !event.shiftKey) {
            event.preventDefault();
            resumeScrolling();
            event.currentTarget.scrollTop = event.key === "Home" ? 0 : event.currentTarget.scrollHeight;
            readPosition();
            return;
          }
          if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "End", "Home", " "].includes(event.key)) resumeScrolling();
        }}
        // A stable gutter keeps fit-to-width from oscillating as the
        // scrollbar appears and narrows the column it was fitted to.
        className={cn(
          "relative min-h-0 flex-1 overflow-auto overscroll-contain bg-muted [scrollbar-gutter:stable]",
          focusRingInset,
        )}
      >
        {firstPage ? (
          <><div className="flex w-max min-w-full flex-col items-center gap-3 p-3">
            {Array.from({ length: pageCount }, (_, index) => (
              <PdfPage
                key={index}
                doc={doc}
                TextLayer={TextLayer}
                pageNumber={index + 1}
                pageCount={pageCount}
                zoom={zoom}
                placeholder={firstPage}
                root={scroller}
                register={registerPage}
              />
            ))}
          </div><style>{WORDS_CSS}</style></>
        ) : (
          <div role="status" className="flex h-full min-h-[12rem] items-center justify-center text-sm text-muted-foreground">
            <LoaderCircle aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
            <span className="sr-only">Loading {filename}…</span>
          </div>
        )}
      </div>, controls
  );
}

/**
 * The current page number, editable. A typed number applies on Enter or when
 * the field loses focus; Escape restores the current page.
 */
function PageField({
  current,
  total,
  onCommit,
}: {
  current: number;
  total: number;
  onCommit: (page: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const page = Number.parseInt(draft, 10);
    setDraft(null);
    if (Number.isFinite(page)) onCommit(page);
  };
  return (
    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Page, 1 to ${total}`}
        value={draft ?? String(current)}
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => setDraft(event.currentTarget.value.replace(/\D/g, ""))}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          if (event.key === "Escape") setDraft(null);
        }}
        // 16px on phones: iOS zooms the whole page into a smaller field.
        className={cn(
          fieldPresentation,
          "h-8 w-11 rounded-md border px-1 text-center text-base tabular-nums sm:text-sm",
        )}
      />
      <span aria-hidden="true" className="whitespace-nowrap tabular-nums">
        / {total}
      </span>
    </span>
  );
}

function releaseCanvases(host: HTMLElement) {
  // Zeroing the size frees the bitmap now; iOS otherwise holds it until
  // garbage collection and stops drawing canvases once its budget is spent.
  for (const canvas of host.querySelectorAll("canvas")) {
    canvas.width = 0;
    canvas.height = 0;
  }
  host.replaceChildren();
}

const PdfPage = memo(function PdfPage({
  doc,
  TextLayer,
  pageNumber,
  pageCount,
  zoom,
  placeholder,
  root,
  register,
}: {
  doc: PDFDocumentProxy;
  TextLayer: PdfjsLib["TextLayer"];
  pageNumber: number;
  pageCount: number;
  zoom: number;
  placeholder: { width: number; height: number };
  root: HTMLElement | null;
  register: (pageNumber: number, element: HTMLDivElement | null) => void;
}) {
  const [page, setPage] = useState<PDFPageProxy | null>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const scale = zoom * PDF_TO_CSS;

  const wanted = near || pageCount <= READ_AHEAD;
  useEffect(() => {
    if (!wanted) return;
    let active = true;
    doc.getPage(pageNumber).then(
      (loaded) => active && setPage(loaded),
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [doc, pageNumber, wanted]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    // One screen above and below the visible area renders ahead of a scroll.
    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry?.isIntersecting ?? false),
      { root, rootMargin: "100% 0px" },
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [root]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !page) return;
    if (!near) {
      releaseCanvases(host);
      page.cleanup();
      return;
    }
    const viewport = page.getViewport({ scale });
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt(MAX_CANVAS_PIXELS / (viewport.width * viewport.height)),
    );
    // Draw into a new canvas and swap it in when complete, so a zoom shows the
    // previous rendering stretched rather than a blank page.
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.floor(viewport.width * ratio));
    canvas.height = Math.max(1, Math.floor(viewport.height * ratio));
    canvas.style.cssText = "display:block;width:100%;height:100%";
    canvas.setAttribute("aria-hidden", "true");
    const task = page.render({
      canvas,
      viewport,
      transform: ratio === 1 ? undefined : [ratio, 0, 0, ratio, 0, 0],
    });
    let finished = false;
    task.promise.then(
      () => {
        finished = true;
        releaseCanvases(host);
        host.append(canvas);
        setFailed(false);
      },
      (error: unknown) => {
        finished = true;
        canvas.width = 0;
        canvas.height = 0;
        if ((error as Error | null)?.name !== "RenderingCancelledException") setFailed(true);
      },
    );
    return () => {
      if (!finished) task.cancel();
    };
  }, [page, near, scale]);

  useEffect(() => {
    const host = hostRef.current;
    return () => {
      if (host) releaseCanvases(host);
    };
  }, []);

  const box = useMemo(() => {
    if (page) {
      const { width, height } = page.getViewport({ scale });
      return { width, height };
    }
    return { width: placeholder.width * zoom, height: placeholder.height * zoom };
  }, [page, scale, zoom, placeholder]);

  return (
    <div
      ref={(element) => {
        boxRef.current = element;
        register(pageNumber, element);
      }}
      role="group"
      aria-label={`Page ${pageNumber} of ${pageCount}`}
      data-page-number={pageNumber}
      style={{ width: Math.round(box.width), height: Math.round(box.height) }}
      className="relative shrink-0 overflow-hidden bg-card shadow-sm ring-1 ring-border"
    >
      <div ref={hostRef} className="absolute inset-0" />
      {page && near && <PdfWords page={page} TextLayer={TextLayer} scale={scale} />}
      {failed && (
        <p className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground">
          Page {pageNumber} could not be displayed.
        </p>
      )}
    </div>
  );
});
