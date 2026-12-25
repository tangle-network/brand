import type { LucideIcon } from "lucide-react";
import { type CSSProperties, type KeyboardEvent, type ReactNode, useLayoutEffect, useRef } from "react";
import { NeedsYou } from "../primitives/needs-you";
import type { ComputerControl } from "./control";

export interface PaneOption<T extends string = string> {
  value: T;
  label: string;
  icon: LucideIcon;
  /** The address of a small picture of the pane. It is fetched and drawn once it is on screen or close to it; pass a new address to show a newer picture. */
  picture?: string;
  /** The pane drawn small, where a picture will not do. Used before `picture`. */
  thumbnail?: ReactNode;
  /** A count beside the name, with the words a screen reader hears for it. */
  badge?: { text: string; label: string; tone?: "danger" };
  /** `needs` puts the raised hand by the pane's name, and `you` rings it in the frame's violet while another one is open. */
  control?: ComputerControl;
}

export interface PaneSwitcherProps<T extends string = string> {
  options: readonly PaneOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  /** thumbnails shows each pane above its name. tabs keeps the names, for a short window. */
  look: "thumbnails" | "tabs";
  direction?: "row" | "column";
  /** Gives each picture in a row this width and lets the row scroll, for more panes than fit. Otherwise they share the row. */
  tileWidth?: number;
  "aria-label": string;
  /** The id of the open panel. */
  controls?: string;
}

const STEP: Partial<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
const WANTED: Partial<Record<ComputerControl, string>> = { needs: "needs you", you: "you have control" };

/** Moves between the parts of one computer, or between several. Arrow keys, Home and End move the selection. */
export function PaneSwitcher<T extends string>({ options, value, onValueChange, look, direction = "row", tileWidth, controls, ...label }: PaneSwitcherProps<T>) {
  const root = useRef<HTMLDivElement>(null);
  const selected = () => root.current?.querySelector<HTMLElement>("[aria-selected=true]");
  useLayoutEffect(() => {
    const strip = root.current;
    const tab = selected();
    if (!strip || !tab) return;
    strip.scrollTo?.({
      left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2,
      top: tab.offsetTop - (strip.clientHeight - tab.offsetHeight) / 2,
    });
  }, [value]);
  const onKeyDown = (event: KeyboardEvent) => {
    const at = options.findIndex((option) => option.value === value);
    const step = STEP[event.key];
    const to = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : step ? (at + step + options.length) % options.length : -1;
    const next = options[to];
    if (!next) return;
    event.preventDefault();
    onValueChange(next.value);
    requestAnimationFrame(() => selected()?.focus({ preventScroll: true }));
  };
  return (
    <div
      ref={root}
      className="ps"
      role="tablist"
      aria-orientation={direction === "column" ? "vertical" : "horizontal"}
      data-look={look}
      data-direction={direction}
      data-scroll={tileWidth ? "" : undefined}
      style={tileWidth ? ({ "--ps-tile": `${tileWidth}px` } as CSSProperties) : undefined}
      onKeyDown={onKeyDown}
      {...label}
    >
      {options.map((option) => {
        const on = option.value === value;
        const wanted = option.control && WANTED[option.control];
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={controls}
            aria-label={[option.label, option.badge?.label, wanted].filter(Boolean).join(", ")}
            tabIndex={on ? 0 : -1}
            data-control={option.control}
            onClick={() => onValueChange(option.value)}
          >
            {look === "thumbnails" && (
              <span className="ps-pic" aria-hidden="true">
                {option.thumbnail ?? (option.picture ? <img src={option.picture} alt="" loading="lazy" decoding="async" draggable={false} /> : <option.icon size={22} />)}
              </span>
            )}
            <span className="ps-name">
              {option.control === "needs" && <NeedsYou size={18} />}
              <b>{option.label}</b>
              {option.badge && <em data-tone={option.badge.tone}>{option.badge.text}</em>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
