import { Check } from "lucide-react";
import type { ToolPart } from "../types/parts";
import { isDesktopTool } from "../utils/tool-display";
import { cn } from "../lib/utils";
import { NeedsYou } from "../primitives/needs-you";
import { TRANSCRIPT_TEXT } from "./transcript-text";

export interface HandOverItem {
  label: string;
  /** What the agent filled in, or what is left to do. */
  value?: string;
  /** done: the agent did it. yours: the person does it. next: it follows once the person has. */
  state: "done" | "yours" | "next";
  hint?: string;
}

/** Work an agent hands to a person part done, such as a form that needs their one-time code. */
export interface HandOver {
  /** What the person does, in a few words. */
  ask: string;
  items: HandOverItem[];
  /** What has not happened yet. */
  outcome?: string;
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : undefined);
const STATES: readonly unknown[] = ["done", "yours", "next"] satisfies HandOverItem["state"][];

/** What a `hand_over` call on a sandbox's desktop asks of a person. Undefined for any other call, and for one that failed. */
export function handOverOf({ tool, state }: Pick<ToolPart, "tool" | "state">): HandOver | undefined {
  if (state.status !== "completed" || !isDesktopTool(tool) || !tool.endsWith("hand_over")) return undefined;
  const { ask, items, outcome } = (state.input ?? {}) as Record<string, unknown>;
  const asked = text(ask);
  if (!asked) return undefined;
  return {
    ask: asked,
    items: (Array.isArray(items) ? items : []).flatMap((item: Partial<HandOverItem> | null) => {
      const label = text(item?.label);
      return item && label && STATES.includes(item.state)
        ? [{ label, value: text(item.value), state: item.state as HandOverItem["state"], hint: text(item.hint) }]
        : [];
    }),
    outcome: text(outcome),
  };
}

/** What the agent did, what is left for the person, and what has not happened yet. */
export function HandOverCard({ ask, items, outcome }: HandOver) {
  const rows = items.some(({ state }) => state === "yours") ? items : [...items, { label: ask, state: "yours" as const }];
  return (
    <div className={cn("rounded-[var(--radius-lg)] bg-muted px-4 py-3.5", TRANSCRIPT_TEXT)} data-hand-over="">
      <ul className="m-0 grid list-none gap-2.5 p-0">
        {rows.map(({ label, value, state, hint }: HandOverItem, index) => (
          <li key={index} className="grid grid-cols-[20px_minmax(0,1fr)] items-start gap-x-2">
            <span className="flex h-[1lh] items-center">
              {state === "done" ? (
                <Check aria-label="Done" className="size-5 text-[var(--run-pass)]" strokeWidth={1.75} />
              ) : state === "yours" ? (
                <span role="img" aria-label="Yours to do">
                  <NeedsYou size={20} />
                </span>
              ) : (
                <i role="img" aria-label="Next" className="m-[3px] block size-3.5 rounded-full border-2 border-muted-foreground" />
              )}
            </span>
            <span className={cn("flex flex-wrap justify-between gap-x-4", state === "yours" && "font-semibold")}>
              <span className={state === "yours" ? undefined : "text-muted-foreground"}>{label}</span>
              {value && <span className="min-w-0 break-words">{value}</span>}
            </span>
            {hint && <span className="col-start-2 text-muted-foreground">{hint}</span>}
          </li>
        ))}
      </ul>
      {outcome && <p className="m-0 mt-3.5 border-t border-border pt-3 font-semibold">{outcome}</p>}
    </div>
  );
}
