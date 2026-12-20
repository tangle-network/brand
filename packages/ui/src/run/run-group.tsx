import { memo, useMemo, type ReactNode } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import workstation from "./workstation.webp";
import { ProductMark, productMarkId } from "../primitives/product-mark";
import { cn } from "../lib/utils";
import { formatDuration } from "../utils/format";
import type { Run } from "../types/run";
import type { SessionPart, ToolPart, ReasoningPart } from "../types/parts";
import type { AgentBranding } from "../types/branding";
import type { CustomToolRenderer } from "../types/tool-display";
import { InlineToolItem } from "./inline-tool-item";
import { InlineThinkingItem } from "./inline-thinking-item";
import { RunStatusIcon, statusMeta, runStateLabel, type RunStatus } from "./status-meta";
import { Markdown } from "../markdown/markdown";
import { SyntheticText } from "../chat/synthetic-text";

import {
  OpenUIArtifactRenderer,
  type OpenUIComponentNode,
} from "../openui/openui-artifact-renderer";
import { TRANSCRIPT_TEXT } from "../chat/transcript-text";

// ---------------------------------------------------------------------------
// Default branding
// ---------------------------------------------------------------------------

const DEFAULT_BRANDING: AgentBranding = {
  label: "Agent",
  accentClass: "text-primary",
  bgClass: "bg-[var(--accent-surface-soft)]",
  containerBgClass: "bg-muted",
  borderClass: "border-border",
  iconClass: "",
  textClass: "text-primary",
};

const ASSISTANT_SHELL =
  "min-w-0 flex-1 space-y-3 rounded-[var(--radius-panel)] border border-[var(--border-subtle)] bg-[color:color-mix(in_srgb,var(--bg-card)_94%,transparent)] px-5 py-4 shadow-[var(--shadow-card)]";

function AssistantShell({
  branding,
  isStreaming,
  children,
}: {
  branding: AgentBranding;
  isStreaming: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2 px-1 font-medium text-muted-foreground text-[13px]">
        <span>{branding.label}</span>
        {isStreaming ? (
          <span className="inline-flex items-center gap-1.5">
            <RunStatusIcon status="running" aria-hidden className="size-3" />
            Thinking
          </span>
        ) : null}
      </div>
      <div className={ASSISTANT_SHELL}>{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface RunGroupProps {
  run: Run;
  /** Explicit state from the run owner, including approval and interruption. */
  status?: RunStatus | "passed";
  partMap: Record<string, SessionPart[]>;
  collapsed: boolean;
  onToggle: () => void;
  branding?: AgentBranding;
  renderToolDetail?: CustomToolRenderer;
  headerActions?: ReactNode;
  renderToolActions?: (
    part: ToolPart,
    options: {
      run: Run;
      messageId: string;
      partIndex: number;
    },
  ) => ReactNode;
}

const OPENUI_NODE_TYPES = new Set([
  "heading",
  "text",
  "badge",
  "stat",
  "key_value",
  "code",
  "markdown",
  "table",
  "actions",
  "separator",
  "stack",
  "grid",
  "card",
]);

function isOpenUINode(value: unknown): value is OpenUIComponentNode {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    typeof (value as Record<string, unknown>).type === "string" &&
    OPENUI_NODE_TYPES.has((value as Record<string, unknown>).type as string)
  );
}

function extractOpenUISchema(output: unknown): OpenUIComponentNode[] | null {
  if (output == null) return null;
  if (isOpenUINode(output)) return [output];
  if (Array.isArray(output) && output.length > 0 && output.every(isOpenUINode)) {
    return output as OpenUIComponentNode[];
  }

  if (typeof output === "object" && !Array.isArray(output)) {
    const obj = output as Record<string, unknown>;
    for (const key of ["openui", "schema", "ui"]) {
      if (obj[key] == null) continue;
      const inner = obj[key];
      if (typeof inner === "string") {
        try {
          const parsed = JSON.parse(inner);
          return extractOpenUISchema(parsed);
        } catch {
          continue;
        }
      }
      const nested = extractOpenUISchema(inner);
      if (nested) return nested;
    }
  }

  if (typeof output === "string") {
    try {
      return extractOpenUISchema(JSON.parse(output));
    } catch {
      return null;
    }
  }

  return null;
}

function getOpenUISummary(output: unknown) {
  if (!output || typeof output !== "object" || Array.isArray(output)) {
    return null;
  }
  const summary = (output as Record<string, unknown>).summary;
  return typeof summary === "string" && summary.trim() ? summary.trim() : null;
}

function isOpenUITool(part: ToolPart) {
  const normalized = part.tool.toLowerCase().replace(/^tool:/, "");
  return normalized.includes("openui");
}

// ---------------------------------------------------------------------------
function renderSummary(run: Run) {
  const parts: string[] = [];

  if (run.stats.toolCount > 0) {
    parts.push(`${run.stats.toolCount} tool${run.stats.toolCount === 1 ? "" : "s"}`);
  }

  if (run.stats.textPartCount > 0) {
    parts.push(`${run.stats.textPartCount} response${run.stats.textPartCount === 1 ? "" : "s"}`);
  }

  if (run.stats.thinkingDurationMs > 0) {
    parts.push(`${formatDuration(run.stats.thinkingDurationMs)} thinking`);
  }

  return parts.join(", ");
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

/**
 * Collapsible container for a consecutive group of assistant messages (a "run").
 * Shows a summary header with stats and renders tool/thinking/text parts.
 */
export const RunGroup = memo(
  ({
    run,
    status: suppliedStatus,
    partMap,
    collapsed,
    onToggle,
    branding = DEFAULT_BRANDING,
    renderToolDetail,
    headerActions,
    renderToolActions,
  }: RunGroupProps) => {
    // Flatten all parts from all messages in this run
    const allParts = useMemo(() => {
      const parts: Array<{
        part: SessionPart;
        msgId: string;
        index: number;
      }> = [];
      for (const msg of run.messages) {
        const msgParts = partMap[msg.id] ?? [];
        msgParts.forEach((part, index) => {
          parts.push({ part, msgId: msg.id, index });
        });
      }
      return parts;
    }, [run.messages, partMap]);

    const { isStreaming } = run;
    const lastCall = allParts.filter(({ part }) => part.type === "tool").at(-1)?.part;
    const toolError = lastCall?.type === "tool" && lastCall.state.status === "error";
    const explicitStatus = suppliedStatus ?? run.status;
    const status = explicitStatus ?? (isStreaming ? "running" : toolError ? "failed" : run.isComplete ? "done" : "waiting");
    const state = statusMeta(status);
    const hasRenderableParts = allParts.some(({ part }) => {
      if (part.type === "tool" || part.type === "reasoning") {
        return true;
      }

      return part.type === "text" && part.text.trim().length > 0;
    });

    const pendingResponse = (
      <AssistantShell branding={branding} isStreaming={true}>
        <div className="flex items-center gap-2 px-0.5 py-0.5 text-sm text-[var(--text-muted)]">
          <span className="flex gap-1">
            <span className="h-2 w-2 animate-[tangle-breathe_var(--motion-ambient)_infinite] motion-reduce:animate-none rounded-full bg-[var(--brand-glow)]" />
            <span className="h-2 w-2 animate-[tangle-breathe_var(--motion-ambient)_infinite] motion-reduce:animate-none rounded-full bg-[var(--brand-glow)]" style={{ animationDelay: "200ms" }} />
            <span className="h-2 w-2 animate-[tangle-breathe_var(--motion-ambient)_infinite] motion-reduce:animate-none rounded-full bg-[var(--brand-glow)]" style={{ animationDelay: "400ms" }} />
          </span>
        </div>
      </AssistantShell>
    );

    if (!hasRenderableParts && !explicitStatus) return isStreaming ? pendingResponse : null;

    const showTraceChrome = allParts.some(({ part }) => {
      if (part.type === "reasoning") {
        return true;
      }

      if (part.type === "tool") {
        return !isOpenUITool(part as ToolPart);
      }

      return false;
    });

    if (!showTraceChrome && !explicitStatus) {
      // Notes split authored blocks rather than living inside an Agent bubble.
      // Original message/part indices remain available for keys and callbacks.
      const segments: Array<
        | { kind: "note"; key: string; text: string }
        | { kind: "source"; key: string; entries: typeof allParts }
      > = [];
      let lastSourceSegment = -1;
      for (const entry of allParts) {
        const { part, msgId, index } = entry;
        if (part.type === "text" && !part.text.trim()) continue;
        const key = `${msgId}-${index}`;
        if (part.type === "text" && part.synthetic) {
          segments.push({ kind: "note", key, text: part.text });
        } else {
          const previous = segments[segments.length - 1];
          if (previous?.kind === "source") {
            previous.entries.push(entry);
          } else {
            segments.push({ kind: "source", key, entries: [entry] });
          }
          lastSourceSegment = segments.length - 1;
        }
      }
      return (
        <div className="space-y-3">
          {segments.map((segment, segmentIndex) => segment.kind === "note" ? (
            <SyntheticText key={segment.key} text={segment.text} />
          ) : (
            <AssistantShell
              key={segment.key}
              branding={branding}
              isStreaming={isStreaming && segmentIndex === lastSourceSegment}
            >
              {segment.entries.map(({ part, msgId, index }) => {
                const key = `${msgId}-${index}`;

                if (part.type === "tool" && isOpenUITool(part as ToolPart)) {
                  const toolPart = part as ToolPart;
                  const schema = extractOpenUISchema(toolPart.state.output);
                  const summary = getOpenUISummary(toolPart.state.output);

                  if (toolPart.state.status === "completed" && schema) {
                    return (
                      <div
                        key={key}
                        className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--md3-surface-container)]"
                      >
                        {summary ? (
                          <div className="border-b border-[var(--border-subtle)] px-4 py-3 text-sm leading-6 text-foreground">
                            {summary}
                          </div>
                        ) : null}
                        <div className="p-4">
                          <OpenUIArtifactRenderer schema={schema} />
                        </div>
                      </div>
                    );
                  }

                  if (toolPart.state.status === "running") {
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--md3-surface-container)] px-4 py-3 text-sm text-muted-foreground"
                      >
                        <RunStatusIcon status="running" aria-hidden />
                        Building view…
                      </div>
                    );
                  }
                }

                if (part.type === "text" && !part.synthetic && part.text.trim()) {
                  return (
                    <div key={key} className="px-0.5">
                      <Markdown className={`tangle-prose ${TRANSCRIPT_TEXT} text-[var(--text-primary)]`}>
                        {part.text}
                      </Markdown>
                    </div>
                  );
                }

                return null;
              })}
            </AssistantShell>
          ))}
          {isStreaming && lastSourceSegment === -1 ? pendingResponse : null}
        </div>
      );
    }

    // Keep notes in source order; response statistics still count authored text only.
    const rows = allParts.filter(({ part }) => {
      if (part.type === "tool" || part.type === "reasoning") return true;
      return part.type === "text" && part.text.trim().length > 0;
    });

    const mark = productMarkId(branding.label);
    return (
      <Collapsible.Root open={!collapsed} onOpenChange={onToggle} className="run-group" data-state-name={status}>
        <div className="run-group-head">
          <Collapsible.Trigger asChild>
            <button type="button" className="run-group-trigger">
              {mark ? <ProductMark name={mark} size={48} decorative /> : <img src={workstation} className="run-group-art" alt="" />}
              <span className="run-group-title">
                <strong className={cn(branding !== DEFAULT_BRANDING && branding.textClass)}>{run.title ?? branding.label}</strong>
                <span>{[run.title && branding.label, renderSummary(run)].filter(Boolean).join(" · ")}</span>
              </span>
              <span className="run-group-state" style={{ color: `var(${state.token})` }}>
                <RunStatusIcon status={status} aria-hidden />{runStateLabel(status)}
              </span>
              {collapsed ? <ChevronRight size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
            </button>
          </Collapsible.Trigger>
          {headerActions && <div className="run-group-actions">{headerActions}</div>}
        </div>
        {collapsed && run.summaryText && <p className="run-group-preview">{run.summaryText}</p>}
        <Collapsible.Content className="run-group-body">
          {rows.map(({ part, msgId, index }) => {
            const key = `${msgId}-${index}`;
            let node: ReactNode = null;

            if (part.type === "tool") {
              if (isOpenUITool(part as ToolPart)) {
                const toolPart = part as ToolPart;
                const schema = extractOpenUISchema(toolPart.state.output);
                const summary = getOpenUISummary(toolPart.state.output);

                if (toolPart.state.status === "completed" && schema) {
                  node = (
                    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--md3-surface-container)]">
                      {summary ? (
                        <div className="border-b border-[var(--border-subtle)] px-4 py-3 text-sm leading-6 text-foreground">
                          {summary}
                        </div>
                      ) : null}
                      <div className="p-4">
                        <OpenUIArtifactRenderer schema={schema} />
                      </div>
                    </div>
                  );
                } else if (toolPart.state.status === "running") {
                  node = (
                    <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--md3-surface-container)] px-4 py-3 text-sm text-muted-foreground">
                      <RunStatusIcon status="running" aria-hidden />
                      Building view…
                    </div>
                  );
                }
              }

              if (node === null) {
                node = (
                  <InlineToolItem
                    part={part as ToolPart}
                    renderToolDetail={renderToolDetail}
                    actions={renderToolActions?.(part as ToolPart, {
                      run,
                      messageId: msgId,
                      partIndex: index,
                    })}
                  />
                );
              }
            } else if (part.type === "reasoning") {
              node = (
                <InlineThinkingItem part={part as ReasoningPart} defaultOpen={isStreaming} />
              );
            } else if (part.type === "text" && part.text.trim()) {
              node = part.synthetic ? (
                <SyntheticText text={part.text} />
              ) : (
                <div className="px-1 py-0.5">
                  <Markdown className={`tangle-prose ${TRANSCRIPT_TEXT}`}>{part.text}</Markdown>
                </div>
              );
            }

            if (!node) return null;
            return <div key={key} className="min-w-0">{node}</div>;
          })}
        </Collapsible.Content>
      </Collapsible.Root>
    );
  },
);
RunGroup.displayName = "RunGroup";
