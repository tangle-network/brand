import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../lib/utils";

type Fits = (words: string) => boolean;

/**
 * A name without the letters it has no room for. The end tells two files apart, so a long name, or one with a number, keeps
 * its extension and the nine letters before it, and its beginning gives way first. When those do not fit either, they go down
 * to the extension. The first letter always stays.
 */
export function shortName(name: string, fits: Fits): string {
  const letters = Array.from(name), dot = name.lastIndexOf("."), kind = dot > 0 ? Array.from(name.slice(dot)).length : 0;
  const least = kind > 11 ? 0 : kind;
  const cut = (start: number, end: number) => `${letters.slice(0, start).join("")}…${letters.slice(letters.length - end).join("")}`;
  let start = 1, end = letters.length < 18 && !/\d/.test(name) ? least : Math.max(least, Math.min(letters.length - 2, Math.max(11, least + 9)));
  while (end > least && !fits(cut(start, end))) end--;
  while (start + end + 1 < letters.length && fits(cut(start + 1, end))) start++;
  return cut(start, end);
}

/** A folder is cut at its end, and goes entirely before a part of one letter could read as part of the name. */
export function shortFolder(folder: string, fits: Fits): string {
  const letters = Array.from(folder);
  for (let start = letters.length - 1; start > 0; start--) { const words = `${letters.slice(0, start).join("")}…`; if (fits(words)) return words; }
  return "";
}

let ruler: CanvasRenderingContext2D | null | undefined;

/** Whether words fit this element, in its own type. Nothing when all of its words fit already, or it is not on the page. */
export function fitsIn(element: HTMLElement): Fits | undefined {
  const room = element.clientWidth;
  if (!room || element.scrollWidth <= room) return undefined;
  ruler ??= document.createElement("canvas").getContext("2d");
  if (!ruler) return undefined;
  const { fontStyle, fontWeight, fontSize, fontFamily, letterSpacing } = getComputedStyle(element);
  const font = `${fontStyle} ${fontWeight} ${fontSize} ${fontFamily}`, spacing = letterSpacing === "normal" ? "0px" : letterSpacing;
  return words => { ruler!.font = font; ruler!.letterSpacing = spacing; return ruler!.measureText(words).width <= room; };
}

/** Words in the room they get. A screen reader, a copy and a search still meet all of them. */
function Cut({ words, short, className, ...rest }: { "data-name"?: boolean; words: string; short: (words: string, fits: Fits) => string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null), [shown, setShown] = useState<string>();
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => { const fits = fitsIn(element); setShown(fits && short(words, fits)); };
    measure();
    // A font that arrives late changes the letters and not the box.
    document.fonts?.addEventListener("loadingdone", measure);
    const watcher = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    watcher?.observe(element);
    return () => { watcher?.disconnect(); document.fonts?.removeEventListener("loadingdone", measure); };
  }, [words, short]);
  return <span ref={box} {...rest} className={cn("grid min-w-0 grid-cols-[minmax(0,1fr)] overflow-hidden whitespace-pre", className)}>
    <span className={cn("[grid-area:1/1]", shown !== undefined && "opacity-0")}>{words}</span>
    {shown !== undefined && <span aria-hidden data-cut={shown} className="[grid-area:1/1] before:content-[attr(data-cut)]" />}
  </span>;
}

export interface FileNameProps {
  path: string;
  /** What pointing at it says. The whole path, when it is left out. */
  title?: string;
  /** Shows the folder too, quieter: after the name, or before it as a path is written. It gives way before the name does. */
  folder?: boolean | "before";
  className?: string;
  folderClassName?: string;
}

/** A file's name in whatever room it has, in any type. */
export function FileName({ path, title = path, folder, className, folderClassName }: FileNameProps) {
  const at = path.lastIndexOf("/") + 1, before = folder === "before";
  const above = folder && at > 0 && <Cut words={path.slice(0, before ? at : at - 1)} short={shortFolder} className={cn("shrink-[9999] text-muted-foreground", folderClassName)} />;
  return <span title={title} className={cn("flex min-w-0 items-baseline", !before && "gap-2", className)}>
    {before && above}<Cut data-name words={path.slice(at)} short={shortName} />{!before && above}
  </span>;
}
