"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import {
  compileSheet,
  LOOKS,
  ranges,
  sheetSettings,
  sheetStyles,
  type DesignSheet,
  type LookName,
  type Mode,
  type Pair,
} from "@tangle-network/brand/design-sheet";
import { Button } from "./primitives/button";
import { Input } from "./primitives/input";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./primitives/popover";
import { SegmentedControl } from "./primitives/segmented-control";
import { Slider } from "./primitives/slider";
import { copyText } from "./utils/copy-text";

type Draft = { sheet: DesignSheet; mode: Mode };
type Group = "type" | "shape" | "space" | "depth" | "motion";
type Tab = "Color" | "Type" | "Surface" | "Motion";
type ColorRole = keyof NonNullable<DesignSheet["color"]>;
const labels: Record<string, string> = {
  sans: "Reading font",
  mono: "Code font",
  base: "Body size",
  ratio: "Type scale",
  weight: "Heading weight",
  radius: "Corner radius",
  density: "Spacing",
  step: "Surface step",
  shadow: "Shadow strength",
  highlight: "Edge light",
  speed: "Speed",
  spring: "Spring",
  text: "Body text",
  brand: "Brand",
  working: "Working light",
};
const nameOf = (s: string) => labels[s] ?? s[0].toUpperCase() + s.slice(1);
const inMode = (pair: Pair, mode: Mode) => (typeof pair === "string" ? pair : pair[mode === "dark" ? 0 : 1]);

function current(): Draft {
  const name = document.documentElement.dataset.theme ?? "dark";
  const look = LOOKS.find((look) => name === look || name === look + "-light") ?? "spring";
  return { sheet: { extends: look }, mode: name.includes("light") ? "light" : "dark" };
}
function readSaved(key?: string): Draft | null {
  try {
    const saved = key && sessionStorage.getItem(key);
    if (!saved) return null;
    const draft: Draft = JSON.parse(saved);
    if (draft.mode !== "light" && draft.mode !== "dark") return null;
    compileSheet(draft.sheet);
    return draft;
  } catch {
    return null;
  }
}

/** Opt in from development code. A storage key keeps edits across same-tab navigation. */
export function DesignPanel({
  storageKey,
  initiallyOpen = false,
}: { storageKey?: string; initiallyOpen?: boolean }) {
  const [open, setOpen] = useState(initiallyOpen);
  const [draft, setDraft] = useState<Draft>({ sheet: {}, mode: "dark" });
  const [tab, setTab] = useState<Tab>("Color");
  const [role, setRole] = useState<ColorRole>("brand");
  const [message, setMessage] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [manualCopy, setManualCopy] = useState(false);
  const style = useRef<HTMLStyleElement | null>(null);
  const restore = useRef<(() => void) | null>(null);
  const applied = useRef(false);
  const live = useRef<Draft | null>(null);

  function apply(next: Draft, save = true) {
    setDraft(next);
    setMessage("");
    setManualCopy(false);
    try {
      const result = compileSheet(next.sheet);
      const root = document.documentElement;
      if (!style.current) {
        const original = ["data-theme", "data-chat-look", "data-design-mode"].map(
          (key) => [key, root.getAttribute(key)] as const,
        );
        const dark = root.classList.contains("dark"),
          light = root.classList.contains("light");
        restore.current = () => {
          for (const [key, value] of original)
            value === null ? root.removeAttribute(key) : root.setAttribute(key, value);
          root.classList.toggle("dark", dark);
          root.classList.toggle("light", light);
        };
        style.current = document.createElement("style");
        style.current.dataset.designPreview = "";
        document.head.append(style.current);
      }
      const look = next.sheet.extends ?? "spring";
      root.dataset.theme = look === "spring" ? next.mode : look + (next.mode === "light" ? "-light" : "");
      root.dataset.chatLook = look;
      root.dataset.designMode = next.mode;
      root.classList.toggle("dark", next.mode === "dark");
      root.classList.toggle("light", next.mode === "light");
      style.current.textContent = sheetStyles(result);
      live.current = next;
      applied.current = true;
      setWarnings(result.warnings);
      setError("");
      if (save && storageKey) {
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          /* The edit is still live. */
        }
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  useEffect(() => {
    const saved = readSaved(storageKey);
    if (saved) apply(saved, false);
    else {
      const initial = current();
      setDraft(initial);
      if (initiallyOpen) setWarnings(compileSheet(initial.sheet).warnings);
    }
    // The host's own toolbar or account menu can change the root while this
    // inspector stays mounted. Keep edits on a mode switch; a new finish starts
    // from its own samples. Ignore the attribute mutations caused by apply().
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      const incoming = current();
      const last = live.current;
      if (!last) {
        setDraft(incoming);
        return;
      }
      const rootName = root.dataset.theme ?? "";
      if (!["light", "dark", ...LOOKS, ...LOOKS.map((look) => look + "-light")].includes(rootName)) {
        if (style.current) style.current.textContent = "";
        delete root.dataset.designMode;
        live.current = null;
        applied.current = false;
        setDraft(incoming);
        if (storageKey)
          try {
            sessionStorage.removeItem(storageKey);
          } catch {
            /* Storage is optional. */
          }
        return;
      }
      if (incoming.sheet.extends === (last.sheet.extends ?? "spring") && incoming.mode === last.mode) return;
      apply({
        mode: incoming.mode,
        sheet: incoming.sheet.extends === last.sheet.extends ? last.sheet : incoming.sheet,
      });
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      observer.disconnect();
      live.current = null;
      style.current?.remove();
      style.current = null;
      restore.current?.();
      applied.current = false;
    };
  }, [storageKey, initiallyOpen]);

  const { sheet, mode } = draft;
  // A malformed partial edit stays in the input. Controls use the last preset
  // as their source for unedited fields until the edit can be applied.
  const baseline = sheetSettings({ extends: sheet.extends });
  const color = { ...baseline.color, ...sheet.color };
  const groupFields = (group: Group) => {
    const fields = { ...baseline[group], ...sheet[group] };
    return Object.entries(fields).map(([field, value]) => {
      const change = (newValue: number | string) =>
        apply({ mode, sheet: { ...sheet, [group]: { ...sheet[group], [field]: newValue } } });
      if (typeof value === "string")
        return (
          <label key={field} className="grid gap-1.5 font-medium">
            {nameOf(field)}
            <Input value={value} onChange={(event) => change(event.target.value)} />
          </label>
        );
      const [min, max, step] = ranges[field];
      return (
        <div key={field} className="grid gap-1">
          <div className="flex items-center justify-between">
            <span>{nameOf(field)}</span>
            <output className="font-mono text-sm text-muted-foreground">
              {value}
              {field === "base" || field === "radius" ? " px" : ""}
            </output>
          </div>
          <Slider
            aria-label={nameOf(field)}
            min={min}
            max={max}
            step={step}
            value={[value]}
            onValueChange={([v]) => change(v)}
          />
        </div>
      );
    });
  };
  const setPair = (group: "color" | "finish", field: string, value: string, previous: Pair) => {
    const next = mode === "dark" ? [value, inMode(previous, "light")] : [inMode(previous, "dark"), value];
    apply({ mode, sheet: { ...sheet, [group]: { ...sheet[group], [field]: next } } });
  };
  const json = JSON.stringify(sheet, null, 2);
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        if (value && !applied.current) {
          const initial = current();
          setDraft(initial);
          setWarnings(compileSheet(initial.sheet).warnings);
        }
        setOpen(value);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          aria-label="Design sheet"
          className="fixed top-3 right-3 z-40 gap-2 rounded-full bg-card px-3 shadow-[var(--shadow-overlay)] max-sm:size-11 max-sm:p-0"
        >
          <SlidersHorizontal size={16} />
          <span className="max-sm:sr-only">Design sheet</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={8}
        aria-label="Design sheet"
        className="flex w-[360px] max-w-[calc(100vw-16px)] flex-col gap-0 overflow-hidden rounded-[var(--radius-container)] border border-border bg-popover p-0 text-foreground shadow-[var(--shadow-overlay)]"
      >
        <div className="flex items-center justify-between px-4 pt-3">
          <h2 className="text-lg font-semibold">Design sheet</h2>
          <PopoverClose asChild>
            <Button size="icon-sm" variant="ghost" aria-label="Close design sheet">
              <X size={16} />
            </Button>
          </PopoverClose>
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <select
            aria-label="Look"
            value={sheet.extends ?? "spring"}
            onChange={(event) => apply({ mode, sheet: { extends: event.target.value as LookName } })}
            className="h-10 min-w-0 flex-1 rounded-md border border-border bg-card px-3 font-medium"
          >
            {LOOKS.map((look) => (
              <option key={look} value={look}>
                {nameOf(look)}
              </option>
            ))}
          </select>
          <SegmentedControl
            aria-label="Mode"
            value={mode}
            onValueChange={(value) => apply({ sheet, mode: value })}
            options={[
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
            ]}
          />
        </div>
        <div className="px-4">
          <SegmentedControl
            fill
            variant="tabs"
            aria-label="Edit"
            value={tab}
            onValueChange={setTab}
            options={(["Color", "Type", "Surface", "Motion"] as const).map((value) => ({ value, label: value }))}
          />
        </div>
        <div className="grid max-h-[min(48dvh,26rem)] gap-4 overflow-auto overscroll-contain px-4 py-4 text-sm">
          {tab === "Color" && (
            <>
              <div className="grid grid-cols-4 gap-1.5">
                {(["page", "panel", "raised", "overlay"] as const).map((key) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={role === key}
                    onClick={() => setRole(key)}
                    className="grid gap-2 text-start"
                  >
                    <span
                      className="h-12 rounded-lg border border-border shadow-[var(--shadow-card)]"
                      style={{ backgroundColor: inMode(color[key], mode) }}
                    />
                    <span>{nameOf(key)}</span>
                  </button>
                ))}
              </div>
              <label className="grid gap-1.5">
                Color role
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as ColorRole)}
                  className="h-10 rounded-md border border-border bg-card px-2"
                >
                  {Object.keys(color).map((key) => (
                    <option key={key} value={key}>
                      {nameOf(key)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-2">
                <input
                  type="color"
                  aria-label={nameOf(role) + " picker"}
                  value={
                    /^#[0-9a-f]{6}$/i.test(inMode(color[role], mode))
                      ? inMode(color[role], mode)
                      : inMode(baseline.color[role], mode)
                  }
                  onChange={(e) => setPair("color", role, e.target.value, color[role])}
                  className="size-10 shrink-0 cursor-pointer rounded-md"
                />
                <Input
                  aria-label={nameOf(role) + " hex"}
                  value={inMode(color[role], mode)}
                  onChange={(e) => setPair("color", role, e.target.value.trim(), color[role])}
                  className="font-mono"
                />
              </div>
            </>
          )}
          {tab === "Type" && groupFields("type")}
          {tab === "Surface" && (
            <>
              {groupFields("shape")}
              {groupFields("space")}
              {groupFields("depth")}
              <details>
                <summary className="cursor-pointer">Shadow layers</summary>
                {(["lift", "shadow"] as const).map((key) => (
                  <label key={key} className="mt-2 grid gap-1">
                    {key === "lift" ? "Card" : "Overlay"}
                    <Input
                      value={inMode(sheet.finish?.[key] ?? baseline.finish[key], mode)}
                      onChange={(e) =>
                        setPair("finish", key, e.target.value, sheet.finish?.[key] ?? baseline.finish[key])
                      }
                    />
                  </label>
                ))}
              </details>
            </>
          )}
          {tab === "Motion" && groupFields("motion")}
        </div>
        {(error || warnings.length > 0) && (
          <div role="status" className="border-t border-border px-4 py-2 text-sm">
            {error || warnings.join(" ")}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 border-t border-border px-4 py-3">
          <Button
            size="sm"
            variant="ghost"
            onClick={() => apply({ mode, sheet: { extends: sheet.extends ?? "spring" } })}
          >
            <RotateCcw size={14} />
            Reset
          </Button>
          <Button
            size="sm"
            disabled={!!error}
            onClick={async () => {
              const ok = await copyText(json);
              setMessage(ok ? "Copied" : "Select and copy the sheet");
              setManualCopy(!ok);
            }}
          >
            {message === "Copied" ? <Check size={14} /> : <Copy size={14} />}
            <span aria-live="polite">{message === "Copied" ? message : "Copy sheet"}</span>
          </Button>
        </div>
        {manualCopy && (
          <label className="grid px-4 pb-4">
            {message}
            <textarea readOnly value={json} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </PopoverContent>
    </Popover>
  );
}
