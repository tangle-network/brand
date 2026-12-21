import { Fragment, memo, useMemo, type ReactNode } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Sprite, spriteFor } from "../primitives/sprite";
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

import { extractOpenUISchema } from "../openui/schema";
import {
  OpenUIArtifactRenderer,
  type OpenUIAction,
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
      <div className="flex items-center gap-2 px-1 font-medium text-muted-foreground text-[length:calc(13px*var(--sheet-type,1))]">
        <span>{branding.label}</span>
        {isStreaming ? (
          <span className="inline-flex items-center gap-1.5">
            <RunStatusIcon status="running" aria-hidden className="size-3" />
            Thinking
          </span>
        ) : null}
      </div>
      <div className="min-w-0 flex-1 space-y-3">{children}</div>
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
  onOpenUIAction?: (action: OpenUIAction) => void;
  enableOpenUI?: boolean;
  renderToolActions?: (
    part: ToolPart,
    options: {
      run: Run;
      messageId: string;
      partIndex: number;
    },
  ) => ReactNode;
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
  return normalized.includes("openui") || normalized === "render_ui";
}

function renderOpenUITool(part: ToolPart, onAction?: (action: OpenUIAction) => void) {
  const { status, output } = part.state;
  if (status !== "running" && status !== "completed") return null;
  const schema = extractOpenUISchema(output, status === "running");
  if (schema) {
    const summary = getOpenUISummary(output);
    return (
      <div className="min-w-0 space-y-2">
        {summary && <p className="text-sm leading-6 text-muted-foreground">{summary}</p>}
        <OpenUIArtifactRenderer schema={schema} streaming={status === "running"} onAction={onAction} />
      </div>
    );
  }
  return status === "running" ? (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <RunStatusIcon status="running" aria-hidden />
      Building view…
    </div>
  ) : null;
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
    onOpenUIAction,
    enableOpenUI = true,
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
        return !enableOpenUI || !isOpenUITool(part);
      }

      return false;
    });

    function renderTool(part: ToolPart, messageId: string, partIndex: number) {
      const artifact = enableOpenUI && isOpenUITool(part) ? renderOpenUITool(part, onOpenUIAction) : null;
      return artifact ?? <InlineToolItem part={part} renderToolDetail={renderToolDetail}
        actions={renderToolActions?.(part, { run, messageId, partIndex })} />;
    }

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

                if (part.type === "tool") {
                  return <Fragment key={key}>{renderTool(part, msgId, index)}</Fragment>;
                }

                if (part.type === "text" && !part.synthetic && part.text.trim()) {
                  return (
                    <div key={key} className="px-0.5">
                      <Markdown streaming={isStreaming} className={`tangle-prose ${TRANSCRIPT_TEXT} text-[var(--text-primary)]`}>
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
              {mark ? <ProductMark name={mark} size={48} decorative /> : <Sprite name={spriteFor("run")} size={64} className="run-group-art" />}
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
              node = renderTool(part, msgId, index);
            } else if (part.type === "reasoning") {
              node = (
                <InlineThinkingItem part={part as ReasoningPart} defaultOpen={isStreaming} />
              );
            } else if (part.type === "text" && part.text.trim()) {
              node = part.synthetic ? (
                <SyntheticText text={part.text} />
              ) : (
                <div className="px-1 py-0.5">
                  <Markdown streaming={isStreaming} className={`tangle-prose ${TRANSCRIPT_TEXT}`}>{part.text}</Markdown>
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
