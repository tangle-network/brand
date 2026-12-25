"use client";

import {
  harnessHonorsEffort, harnessSupportsModel, nativeReasoningControl, reasoningCell, reasoningEffortsFor, reasoningLadder,
  type ModelReasoningCapability,
} from "@tangle-network/agent-interface/harness-capabilities";
import type { HarnessType } from "@tangle-network/agent-interface/harness";
import type { ReasoningEffort } from "@tangle-network/agent-interface/profile";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SegmentedControl } from "../primitives/segmented-control";
import { Slider } from "../primitives/slider";
import type { ComposerThinking } from "./composer";
import { inertAttribute } from "./inert-attribute";

/** What the catalog says about a model's thinking. */
export interface ThinkingModel extends ModelReasoningCapability {
  id?: string;
  /** Effort values the model's route accepts, in the provider's own words. Absent when the catalog does not say. */
  efforts?: readonly string[];
}

/** The agent and model that decide which levels exist and what they are called. */
export interface ThinkingPair {
  harness: HarnessType;
  model?: ThinkingModel | null;
}

/** A form's thinking choice: the agent and model decide the levels unless the host lists its own. */
export type ThinkingChoice = Omit<ComposerThinking, "stops"> & {
  stops?: readonly string[];
  /** Offer "Auto" first, for a host that can send no level at all. */
  auto?: boolean;
};

const names: Record<string, string> = {
  none: "Off", off: "Off", low: "Low", medium: "Medium", high: "High", xhigh: "Extra high", max: "Max", ultracode: "Max",
};
const aliases: Record<string, ReasoningEffort> = { off: "none", max: "ultracode", ultra: "ultracode" };
const canonical = (id: string) => reasoningLadder.find(level => level === (aliases[id] ?? id));

/** The exact token the agent's process receives for a level, or null when it has no control for it. */
function nativeToken(pair: ThinkingPair | undefined, id: string) {
  const level = canonical(id);
  return pair && level ? nativeReasoningControl(pair.harness, level, pair.model?.id) : null;
}

/** The name the agent itself uses for the level: "Max" on Claude Code, "Ultra" on Codex, "On" for a plain switch. */
export function thinkingStopLabel(id: string, pair?: ThinkingPair) {
  const token = nativeToken(pair, id);
  if (token?.startsWith("--")) return token.startsWith("--no-") ? "Off" : "On";
  const name = token ?? id;
  return names[name] ?? name.replace(/[-_]+/g, " ").replace(/^./u, letter => letter.toUpperCase());
}

/** The levels an agent and model take, low to high. Levels the agent translates to one native value are one level.
 *  `admitted` keeps only the levels a product's server accepts. */
export function thinkingStops(pair: ThinkingPair, admitted?: readonly string[]): ReasoningEffort[] {
  const { harness, model } = pair;
  if (!harnessHonorsEffort(harness)) return [];
  const levels = new Map<string, ReasoningEffort>();
  for (const level of reasoningEffortsFor(harness, model)) {
    if (admitted && !admitted.includes(level)) continue;
    if (model?.id && !harnessSupportsModel(harness, model.id, { reasoningEffort: level })) continue;
    const token = nativeToken(pair, level) ?? level;
    // The catalog names what the model runs at, which is not always the agent's word: Codex's "ultra" runs it at "max".
    const { upstream } = reasoningCell(harness, level, model?.id);
    if (model?.efforts?.length && !(upstream && model.efforts.includes(upstream))) continue;
    if (!levels.has(token) || token === level || (level === "ultracode" && levels.get(token) !== token)) levels.set(token, level);
  }
  const offered = [...levels.values()];
  return offered.some(level => level !== "none") ? offered : [];
}

/** The offered level that runs a wish: the one the agent translates it to, else the nearest, the lower of two. */
export function resolveThinkingStop(wish: string, stops: readonly string[], order?: readonly string[], pair?: ThinkingPair): string | undefined {
  if (stops.includes(wish)) return wish;
  const token = nativeToken(pair, wish);
  const translated = token && stops.find(stop => nativeToken(pair, stop) === token);
  if (translated) return translated;
  const rank = (id: string) => order ? order.indexOf(id) : reasoningLadder.indexOf(canonical(id)!);
  const at = rank(wish === "auto" ? "medium" : wish);
  if (at < 0) return stops[0];
  const gap = (id: string) => Math.abs(rank(id) - at);
  return [...stops].filter(id => rank(id) >= 0).sort((a, b) => gap(a) - gap(b) || rank(a) - rank(b))[0] ?? stops[0];
}

/** Keeps the person's wish across agents and models, and says what runs instead when the pair does not take it. */
export function useThinking(thinking: ThinkingChoice | undefined, modelLabel: string) {
  const value = thinking?.value;
  const [own, setOwn] = useState(value ?? thinking?.defaultWish ?? "medium");
  const pair = thinking?.harness ? { harness: thinking.harness, model: thinking.model } : undefined;
  const offered = pair && !thinking?.stops ? thinkingStops(pair) : [];
  const stops = thinking?.stops ?? (thinking?.auto && offered.length ? ["auto", ...offered] : offered);
  const wish = thinking?.wish ?? own;
  const effective = resolveThinkingStop(wish, stops, thinking?.order, pair);
  const report = thinking?.onChange;
  const reported = useRef<{ stop?: string } | null>(value === undefined ? null : { stop: value });
  const seen = useRef(value);
  useEffect(() => {
    if (value !== undefined && value !== seen.current && value !== reported.current?.stop) setOwn(value);
    seen.current = value;
  }, [value]);
  useEffect(() => {
    if (!report) { reported.current = null; return; }
    if (reported.current && reported.current.stop === effective) return;
    reported.current = { stop: effective };
    report(effective);
  }, [effective, report]);

  const label = effective === undefined ? undefined : thinkingStopLabel(effective, pair);
  const agent = thinking?.harnessLabel;
  const notice = !thinking ? undefined
    : effective === undefined
      ? pair && !harnessHonorsEffort(pair.harness) ? `${agent ?? "This agent"} sets its own thinking.` : `${modelLabel} has no thinking levels.`
      : wish !== effective && thinkingStopLabel(wish) !== label
        ? `${thinkingStopLabel(wish)} is not available on ${pair && agent && !thinkingStops({ harness: pair.harness }).some(stop => stop === canonical(wish)) ? agent : modelLabel}. Using ${label}.`
        : undefined;
  return {
    stops, effective, label, notice, name: (id: string) => thinkingStopLabel(id, pair),
    choose: (next: string) => { setOwn(next); thinking?.onWishChange?.(next); },
  };
}

export type ThinkingState = ReturnType<typeof useThinking>;

/** The level drawn as bars. Auto and Off light none: neither says how hard the agent thinks. */
export function ThinkingMeter({ stops, effective }: Pick<ThinkingState, "stops" | "effective">) {
  const depths = stops.filter(id => !["auto", "none", "off"].includes(id.toLowerCase()));
  const level = depths.indexOf(effective ?? "");
  return <span className="tc-meter" aria-hidden>{depths.map((id, index) =>
    <i key={id} data-lit={index <= level} style={{ height: `calc(6px + (var(--tc-bars, 14px) - 6px) * ${index / Math.max(1, depths.length - 1)})` }} />)}</span>;
}

export function ThinkingScale({ stops, effective, label, notice, name, choose, disabled: off = false, setBy, estimate, id, "aria-describedby": describedBy }: ThinkingState & {
  /** The mode that sets the thinking for now, such as "Persistent": the levels wait until it is off. */
  setBy?: string;
  disabled?: boolean; estimate?: ReactNode; id?: string; "aria-describedby"?: string;
}) {
  const disabled = off || setBy !== undefined;
  const level = stops.indexOf(effective ?? "");
  const position = (index: number) => `calc(22px + (100% - 44px) * ${index / Math.max(1, stops.length - 1)})`;
  return <div className="tc-fader" data-set-by={setBy}>
    <div className="tc-fader-title">Thinking{setBy ? <strong>Set by {setBy}</strong> : label && <strong>{label}</strong>}</div>
    {level >= 0 && <div className="tc-fader-scale" data-many={stops.length > 5} style={{ "--tc-fill": position(level) } as CSSProperties}>
      {stops.length === 1 ? <div className="tc-single-stop"><span data-slot="slider-track" />
        <span id={id} role="slider" aria-label="Thinking" aria-disabled="true" tabIndex={0} aria-valuemin={0} aria-valuemax={0}
          aria-valuenow={0} aria-valuetext={label} /></div> : <Slider id={id} aria-label="Thinking" aria-describedby={describedBy}
        min={0} max={stops.length - 1} step={1} value={[level]} formatValue={index => name(stops[index]!)} disabled={disabled}
        onValueChange={([next]) => choose(stops[next!]!)} />}
      <div className="tc-stops" aria-hidden>{stops.map((stop, i) =>
        <span key={stop} style={{ left: position(i) }} data-filled={i < level} />)}</div>
      <div className="tc-stop-labels">{stops.map((stop, i) =>
        <button key={stop} type="button" tabIndex={-1} style={{ left: position(i) }} disabled={stops.length === 1 || disabled}
          data-chosen={i === level} onClick={() => choose(stop)}>{name(stop)}</button>)}</div>
    </div>}
    {estimate && <small>{estimate}</small>}
    <small role="status">{setBy ? undefined : notice}</small>
  </div>;
}

/** The levels as words on one line. Many of them, or long ones, take the line under the word "Thinking". */
export function ThinkingLevels({ stops, effective, notice, name, choose, setBy, disabled, id, "aria-describedby": describedBy }: ThinkingState & {
  /** The mode that sets the thinking for now, such as "Persistent". The levels come back when it is off. */
  setBy?: string;
  disabled?: boolean; id?: string; "aria-describedby"?: string;
}) {
  if (effective === undefined) return null;
  return <div className="tc-levels" {...inertAttribute(Boolean(disabled))}>
    <span aria-hidden>Thinking</span>
    {setBy ? <strong>Set by {setBy}</strong> : <SegmentedControl id={id} size="lg" aria-label="Thinking" aria-describedby={describedBy} value={effective} onValueChange={choose}
      options={stops.map(stop => ({ value: stop, label: name(stop) }))} />}
    <span role="status" className="sr-only">{notice}</span>
  </div>;
}

export type ThinkingPickerProps = ThinkingChoice & {
  modelLabel: string;
  disabled?: boolean;
  id?: string;
  "aria-describedby"?: string;
};

/** How hard an agent thinks, in a form: the line the composer's panel has. It is not there for a model without levels. */
export function ThinkingLine({ modelLabel, disabled, id, "aria-describedby": describedBy, ...thinking }: ThinkingPickerProps) {
  return <ThinkingLevels {...useThinking(thinking, modelLabel)} disabled={disabled} id={id} aria-describedby={describedBy} />;
}

/** @deprecated Use {@link ThinkingLine}. */
export function ThinkingPicker({ modelLabel, disabled, id, "aria-describedby": describedBy, ...thinking }: ThinkingPickerProps) {
  return <ThinkingScale {...useThinking(thinking, modelLabel)} disabled={disabled} id={id} aria-describedby={describedBy} />;
}
