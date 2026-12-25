import type { OpenUIAction } from "../openui/openui-artifact-renderer";
import type { GroupedMessage } from "../types/run";
import type { SessionPart } from "../types/parts";
import type { SessionMessage } from "../types/message";
import type { AgentBranding } from "../types/branding";
import type { CustomToolRenderer } from "../types/tool-display";
import { RunGroup } from "../run/run-group";
import { TRANSCRIPT_TEXT } from "./transcript-text";
import { useState, type CSSProperties, type ReactNode } from "react";
import {
  AlertTriangle,
  CircleDot,
  Info,
} from "lucide-react";
import { Sprite, spriteFor } from "../primitives/sprite";
import { WorkHandoff } from "./work-handoff";
import { cn } from "../lib/utils";
import { type MessageRole } from "./chat-message";
import { MessageAuthor } from "./message-author";
import { UserMessage } from "./user-message";
import { Markdown } from "../markdown/markdown";
import { ThinkingIndicator } from "./thinking-indicator";
import { type ToolCallData, type ToolCallFeedProps } from "../run/tool-call-feed";
import { ToolCallGroup, ToolCallStep } from "../run/tool-call-step";
import { statusMeta } from "../run/status-meta";
import { RunRowShell } from "../run/run-row-shell";
import { getToolDisplayMetadata } from "../utils/tool-display";
import { TextShimmer } from "../primitives/text-shimmer";
import type { ChatAuthor } from "../types/message";
import type { ToolPart } from "../types/parts";

export interface MessageListProps {
  groups: GroupedMessage[];
  partMap: Record<string, SessionPart[]>;
  isCollapsed: (runId: string) => boolean;
  onToggleCollapse: (runId: string) => void;
  branding?: AgentBranding;
  onOpenUIAction?: (action: OpenUIAction) => void;
  enableOpenUI?: boolean;
  renderToolDetail?: CustomToolRenderer;
  renderRunActions?: (group: Extract<GroupedMessage, { type: "run" }>["run"]) => ReactNode;
  renderUserMessageActions?: (message: SessionMessage, parts: SessionPart[]) => ReactNode;
  renderToolActions?: (
    part: ToolPart,
    options: {
      run: Extract<GroupedMessage, { type: "run" }>["run"];
      messageId: string;
      partIndex: number;
    },
  ) => ReactNode;
}

export type AgentTimelineTone = "default" | "info" | "success" | "warning" | "error";

export interface AgentTimelineMessageItem {
  id: string;
  kind: "message";
  role: MessageRole;
  content: string;
  toolCalls?: ReactNode;
  isStreaming?: boolean;
  /** Complete SHA-256 hex values from this message's supporting records.
   * Supply [] before they arrive to preserve selections in the message. */
  compactChecksums?: readonly string[];
  /** A user bubble longer than this many lines shows them with a fade and a
   *  "Show more" inside the bubble; omit to show the whole message. */
  collapsedLines?: number;
  /** Shown beside a user bubble on hover. Assistant prose carries no
   *  timestamp of its own — the turn's user message dates the exchange. */
  timestamp?: Date;
  after?: ReactNode;
  /**
   * Who wrote the message, when more than one person shares the transcript.
   * A person's message is compared with the timeline's `viewerId`; an agent's
   * author line opens its turn and is not repeated after each tool row.
   */
  author?: ChatAuthor;
}

export interface AgentTimelineToolItem {
  id: string;
  kind: "tool";
  call: ToolCallData;
  /** Source tool part, so a consumer's `renderToolActions` gets the real
   *  input/output (the flat `call` is display-only). */
  part?: ToolPart;
}

export interface AgentTimelineToolGroupItem {
  id: string;
  kind: "tool_group";
  /** Accessible name of the group. Not drawn — the rows are the label. */
  title?: string;
  calls: ToolCallData[];
  /** Source tool parts, parallel to `calls`. */
  parts?: ToolPart[];
}

/**
 * A run of steps folded into one quiet row that names what they did ("Read 6
 * files · Ran 2 commands") and opens to the rows themselves, as an agent app
 * folds a settled multi-step turn. A failed call keeps the fold in the failure
 * ink with its error under the row, so a failure never hides behind it.
 */
export interface AgentTimelineFoldItem {
  id: string;
  kind: "fold";
  /** The folded rows in order: tool calls, reasoning and other run rows. */
  items: AgentTimelineItem[];
  /** The row's words; by default what its tool calls did (`foldSummary`). */
  summary?: string;
  /** Start open, e.g. when a link points at one of its steps. */
  defaultOpen?: boolean;
}

export interface AgentTimelineStatusItem {
  id: string;
  kind: "status";
  label: string;
  detail?: string;
  tone?: AgentTimelineTone;
}

export interface AgentTimelineArtifactItem {
  id: string;
  kind: "artifact";
  title: string;
  description?: string;
  meta?: ReactNode;
  icon?: ReactNode;
  tone?: AgentTimelineTone;
  action?: ReactNode;
  onClick?: () => void;
}

export interface AgentTimelineCustomItem {
  id: string;
  kind: "custom";
  layout?: "user" | "prose";
  /** Laid out as a run row: it takes the same horizontal bleed as tool rows,
   *  so a `RunRowShell`-based row (reasoning) aligns its glyph with the prose
   *  edge. */
  content: ReactNode;
}

export type AgentTimelineItem =
  | AgentTimelineMessageItem
  | AgentTimelineToolItem
  | AgentTimelineToolGroupItem
  | AgentTimelineFoldItem
  | AgentTimelineStatusItem
  | AgentTimelineArtifactItem
  | AgentTimelineCustomItem;

export interface AgentTimelineProps {
  items: AgentTimelineItem[];
  isThinking?: boolean;
  emptyState?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Optional actions rendered beside each tool item (e.g. "open in artifacts").
   *  Receives the source tool part carried on the item. */
  renderToolActions?: (part: ToolPart) => ReactNode;
  /** When set, collapse the timeline to the first N step rows (every item
   *  except user messages) behind a "Show N more steps" toggle. Omit to always
   *  show every row. */
  collapseAfter?: number;
  /**
   * The reader's participant id. A user message whose `author` has another
   * id is someone else's: it sits at the start, on a card, under its author.
   */
  viewerId?: string;
}

const TONE_STYLES: Record<AgentTimelineTone, { card: string; text: string; supportingText: string; icon: typeof Info }> = {
  default: {
    card: "border-border bg-card",
    text: "text-foreground",
    supportingText: "text-muted-foreground",
    icon: CircleDot,
  },
  info: {
    card: "border-[var(--surface-info-border)] bg-[var(--surface-info-bg)]",
    text: "text-[var(--surface-info-text)]",
    supportingText: "text-[var(--surface-info-text)]",
    icon: Info,
  },
  success: {
    card: "border-[var(--surface-success-border)] bg-[var(--surface-success-bg)]",
    text: "text-[var(--surface-success-text)]",
    supportingText: "text-[var(--surface-success-text)]",
    icon: statusMeta("done").icon,
  },
  warning: {
    card: "border-[var(--surface-warning-border)] bg-[var(--surface-warning-bg)]",
    text: "text-[var(--surface-warning-text)]",
    supportingText: "text-[var(--surface-warning-text)]",
    icon: AlertTriangle,
  },
  error: {
    card: "border-[var(--surface-danger-border)] bg-[var(--surface-danger-bg)]",
    text: "text-[var(--surface-danger-text)]",
    supportingText: "text-[var(--surface-danger-text)]",
    // Failed is always the failed glyph; the triangle is for warnings.
    icon: statusMeta("failed").icon,
  },
};

/**
 * Vertical rhythm. Rows are grouped by what they are, and the gap between two
 * neighbours follows from the pair: a turn boundary (user message) separates
 * most, a tool sequence — and prose beside it — sits tightest, cards and
 * consecutive paragraphs fall between.
 */
export type AgentTimelineStepKind = "user" | "prose" | "tool" | "card";
type StepKind = AgentTimelineStepKind;

/** What a row is, for the gap above the next one. */
export function agentTimelineStepKind(item: AgentTimelineItem): AgentTimelineStepKind {
  if (item.kind === "custom" && item.layout) return item.layout;
  if (item.kind === "message") return item.role === "user" ? "user" : "prose";
  if (item.kind === "status" || item.kind === "artifact") return "card";
  return "tool";
}

function spacingBefore(prev: StepKind | undefined, next: StepKind): string {
  if (prev === undefined) return "";
  if (prev === "user" || next === "user") return "mt-4";
  if (prev === "card" || next === "card") return "mt-2";
  if (prev === "tool" || next === "tool") return "mt-2";
  return "mt-3";
}

// The streaming caret ends the last line of text. It is drawn as the `::after`
// of the prose's last block (the last item of a trailing list), so it follows
// the final word instead of starting a line of its own below the paragraph.
const STREAMING_CARET =
  "[&>:last-child:not(ul,ol)]:after:ml-0.5 [&>:last-child:not(ul,ol)]:after:inline-block [&>:last-child:not(ul,ol)]:after:h-[1em] [&>:last-child:not(ul,ol)]:after:w-0.5 [&>:last-child:not(ul,ol)]:after:animate-pulse [&>:last-child:not(ul,ol)]:after:rounded-full [&>:last-child:not(ul,ol)]:after:bg-muted-foreground [&>:last-child:not(ul,ol)]:after:align-text-bottom [&>:last-child:not(ul,ol)]:after:content-[''] " +
  "[&>:is(ul,ol):last-child>li:last-child]:after:ml-0.5 [&>:is(ul,ol):last-child>li:last-child]:after:inline-block [&>:is(ul,ol):last-child>li:last-child]:after:h-[1em] [&>:is(ul,ol):last-child>li:last-child]:after:w-0.5 [&>:is(ul,ol):last-child>li:last-child]:after:animate-pulse [&>:is(ul,ol):last-child>li:last-child]:after:rounded-full [&>:is(ul,ol):last-child>li:last-child]:after:bg-muted-foreground [&>:is(ul,ol):last-child>li:last-child]:after:align-text-bottom [&>:is(ul,ol):last-child>li:last-child]:after:content-['']";

function AssistantMessage({ item, author }: { item: AgentTimelineMessageItem; author?: ChatAuthor }) {
  return (
    <div>
      {author && <MessageAuthor agent author={author} className="mb-1.5" />}
      {item.content && (
        <Markdown
          streaming={item.isStreaming}
          compactChecksums={item.compactChecksums
            ? { values: item.isStreaming ? [] : item.compactChecksums, copyLabel: "Copy original reply" } : undefined}
          className={cn(
            "tangle-prose",
            TRANSCRIPT_TEXT,
            item.isStreaming && STREAMING_CARET,
          )}
        >
          {item.content}
        </Markdown>
      )}
      {item.isStreaming && !item.content && (
        <span
          aria-hidden
          data-streaming-caret=""
          className="ml-0.5 inline-block h-[1em] w-0.5 animate-pulse rounded-full bg-muted-foreground align-text-bottom"
        />
      )}
      {item.toolCalls && <div className="mt-1">{item.toolCalls}</div>}
      {item.after && (
        <div className="mt-3 border-t border-border pt-3">
          {item.after}
        </div>
      )}
    </div>
  );
}

function StatusCard({ item }: { item: AgentTimelineStatusItem }) {
  const tone = TONE_STYLES[item.tone ?? "default"];
  const Icon = tone.icon;

  return (
    <div className={cn("rounded-[var(--radius-lg)] border px-4 py-3", tone.card)}>
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", tone.text)} />
        <div className="min-w-0">
          <div className={cn("text-sm font-medium", tone.text)}>{item.label}</div>
          {item.detail && (
            <div className={cn("mt-0.5 text-sm", tone.supportingText)}>{item.detail}</div>
          )}
        </div>
      </div>
    </div>
  );
}

function ArtifactCard({ item }: { item: AgentTimelineArtifactItem }) {
  const tone = TONE_STYLES[item.tone ?? "default"];
  return <WorkHandoff title={item.title} description={item.description} meta={item.meta}
    icon={item.icon} action={item.action}
    onOpen={item.onClick} className={tone.text} />;
}

const FOLD_VERBS: Record<ToolCallData["type"], (n: number) => string> = {
  read: (n) => `Read ${n} ${n === 1 ? "file" : "files"}`,
  write: (n) => `Wrote ${n} ${n === 1 ? "file" : "files"}`,
  edit: (n) => `Edited ${n} ${n === 1 ? "file" : "files"}`,
  bash: (n) => `Ran ${n} ${n === 1 ? "command" : "commands"}`,
  grep: (n) => `Searched ${n} ${n === 1 ? "time" : "times"}`,
  glob: (n) => `Matched ${n} ${n === 1 ? "pattern" : "patterns"}`,
  list: (n) => `Listed ${n} ${n === 1 ? "folder" : "folders"}`,
  download: (n) => `Downloaded ${n} ${n === 1 ? "file" : "files"}`,
  inspect: (n) => `Inspected ${n} ${n === 1 ? "item" : "items"}`,
  audit: (n) => `Audited ${n} ${n === 1 ? "item" : "items"}`,
  desktop: (n) => `${n} ${n === 1 ? "step" : "steps"} on the desktop`,
  unknown: (n) => `Used ${n} ${n === 1 ? "tool" : "tools"}`,
};

/** The tool calls inside a fold, in order (a tool group's calls included). */
function foldCalls(items: readonly AgentTimelineItem[]): { call: ToolCallData; part?: ToolPart }[] {
  return items.flatMap((item) =>
    item.kind === "tool"
      ? [{ call: item.call, part: item.part }]
      : item.kind === "tool_group"
        ? item.calls.map((call, i) => ({ call, part: item.parts?.[i] }))
        : item.kind === "fold"
          ? foldCalls(item.items)
          : [],
  );
}

/**
 * What a fold's tool calls did, by verb in the order they first ran:
 * "Read 6 files · Ran 2 commands". A fold without tool calls reads by its
 * row count.
 */
export function foldSummary(items: readonly AgentTimelineItem[]): string {
  const counts = new Map<ToolCallData["type"], number>();
  for (const { call } of foldCalls(items)) counts.set(call.type, (counts.get(call.type) ?? 0) + 1);
  if (!counts.size) return `${items.length} ${items.length === 1 ? "step" : "steps"}`;
  const phrases = [...counts].map(([type, n]) => FOLD_VERBS[type](n));
  return phrases.length > 3 ? `${phrases.slice(0, 3).join(" · ")} · ${phrases.length - 3} more` : phrases.join(" · ");
}

function FoldStep({ item, renderToolActions, viewerId }: { item: AgentTimelineFoldItem; renderToolActions?: (part: ToolPart) => ReactNode; viewerId?: string }) {
  const calls = foldCalls(item.items);
  const failed = calls.filter(({ call }) => call.status === "error");
  const running = calls.some(({ call }) => call.status === "running");
  const firstError = failed.map(({ part }) => (part?.state.status === "error" ? part.state.error : undefined)).find(Boolean);
  const total = calls.reduce((sum, { call }) => sum + (call.duration ?? 0), 0);
  const title = item.summary ?? foldSummary(item.items);
  // What the calls acted on, in order and once each: the row's quiet second half.
  const targets = [...new Set(calls.map(({ call }) => call.detail).filter((detail): detail is string => Boolean(detail)))];
  const prose = calls.length > 0 && calls.every(({ part }) => part && getToolDisplayMetadata(part).prose);
  return (
    <RunRowShell
      icon={<Sprite name={spriteFor("run")} size={40} />}
      title={running ? <TextShimmer>{title}</TextShimmer> : title}
      description={targets.join(", ") || undefined}
      descriptionMono={!prose}
      wrapDescription={prose}
      status={failed.length ? "error" : running ? "running" : "success"}
      durationMs={total > 0 && !running ? total : undefined}
      collapsedError={failed.length ? `${failed.length} failed${firstError ? `: ${firstError}` : ""}` : undefined}
      defaultOpen={item.defaultOpen}
      className="tangle-run-fold"
      contentClassName="py-2"
    >
      <div data-timeline-fold="" className="flex flex-col">
        {item.items.map((inner, index) => (
          <AgentTimelineStep
            key={inner.id}
            item={inner}
            previous={index > 0 ? agentTimelineStepKind(item.items[index - 1]) : undefined}
            renderToolActions={renderToolActions}
            viewerId={viewerId}
          />
        ))}
      </div>
    </RunRowShell>
  );
}

/** The transcript column every timeline sits in: centred, at the reading width. */
export function AgentTimelineColumn({ className, style, children }: { className?: string; style?: CSSProperties; children?: ReactNode }) {
  return <div style={style} className={cn("mx-auto flex w-full max-w-3xl flex-col px-4 py-4", className)}>{children}</div>;
}

export interface AgentTimelineStepProps {
  item: AgentTimelineItem;
  /** The kind of the row above, which sets the gap; omit for the first row. */
  previous?: AgentTimelineStepKind;
  /** Draw the message's author line (the first prose of a turn). */
  headed?: boolean;
  renderToolActions?: (part: ToolPart) => ReactNode;
  viewerId?: string;
}

/**
 * One row of the timeline with the gap its neighbour pair calls for. A
 * consumer that windows a long transcript renders these inside one
 * `AgentTimelineColumn`, so the rows keep the column's rhythm and edge.
 */
export function AgentTimelineStep({ item, previous, headed, renderToolActions, viewerId }: AgentTimelineStepProps) {
  const kind = agentTimelineStepKind(item);
  return (
    <div data-timeline-step={kind} className={spacingBefore(previous, kind)}>
      <TimelineItem item={item} headed={headed} renderToolActions={renderToolActions} viewerId={viewerId} />
    </div>
  );
}

function TimelineItem({ item, headed, renderToolActions, viewerId }: Omit<AgentTimelineStepProps, "previous">): ReactNode {
  if (item.kind === "message") {
    return item.role === "user" ? (
      <UserMessage content={item.content} timestamp={item.timestamp} author={item.author} viewerId={viewerId} collapsedLines={item.collapsedLines} />
    ) : (
      <AssistantMessage item={item} author={headed ? item.author : undefined} />
    );
  }

  if (item.kind === "tool") {
    return (
      <ToolCallStep
        type={item.call.type}
        label={item.call.label}
        status={item.call.status}
        detail={item.call.detail}
        output={item.call.output}
        duration={item.call.duration}
        part={item.part}
        actions={item.part ? renderToolActions?.(item.part) : undefined}
      />
    );
  }

  if (item.kind === "tool_group") {
    return (
      <ToolCallGroup title={item.title}>
        {item.calls.map((call, callIndex) => {
          const part = item.parts?.[callIndex];
          return (
            <ToolCallStep
              key={call.id}
              type={call.type}
              label={call.label}
              status={call.status}
              detail={call.detail}
              output={call.output}
              duration={call.duration}
              part={part}
              actions={part ? renderToolActions?.(part) : undefined}
            />
          );
        })}
      </ToolCallGroup>
    );
  }

  if (item.kind === "fold") return <FoldStep item={item} renderToolActions={renderToolActions} viewerId={viewerId} />;

  if (item.kind === "status") return <StatusCard item={item} />;
  if (item.kind === "artifact") return <ArtifactCard item={item} />;
  return item.content;
}

function transcriptProps(input: AgentTimelineProps | MessageListProps | ToolCallFeedProps): AgentTimelineProps {
  if ("items" in input) return input;
  if ("segments" in input) {
    return {
      className: cn("max-w-none p-0", input.className),
      items: input.segments.flatMap((segment, index): AgentTimelineItem[] => {
        if (segment.kind === "text") return segment.content.trim()
          ? [{ id: `text-${index}`, kind: "message", role: "assistant", content: segment.content }] : [];
        if (segment.kind === "tool_call") return [{ kind: "tool", id: segment.call.id, call: segment.call }];
        return [{ ...segment, id: `group-${index}` }];
      }),
    };
  }
  return {
    className: "max-w-none p-0",
    items: input.groups.map((group) => {
      if (group.type === "user") {
        const { message } = group;
        const parts = input.partMap[message.id] ?? [];
        return { id: message.id, kind: "custom", layout: "user", content:
          <UserMessage message={message} parts={parts} actions={input.renderUserMessageActions?.(message, parts)} /> };
      }
      const { run } = group;
      return { id: run.id, kind: "custom", layout: "prose", content:
        <RunGroup run={run} partMap={input.partMap} collapsed={input.isCollapsed(run.id)}
          onToggle={() => input.onToggleCollapse(run.id)} branding={input.branding}
          onOpenUIAction={input.onOpenUIAction} enableOpenUI={input.enableOpenUI}
          renderToolDetail={input.renderToolDetail} renderToolActions={input.renderToolActions}
          headerActions={input.renderRunActions?.(run)} /> };
    }),
  };
}

/** One transcript for timeline items, grouped messages and streamed tool segments. */
export function AgentTimeline(input: AgentTimelineProps | MessageListProps | ToolCallFeedProps) {
  const { items, isThinking, emptyState, className, style, renderToolActions, collapseAfter, viewerId } = transcriptProps(input);
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0 && !isThinking) {
    return emptyState ? (
      <div className={cn("flex h-full items-center justify-center p-4", className)}>
        {emptyState}
      </div>
    ) : null;
  }

  const renderedItems: AgentTimelineItem[] = isThinking
    ? [...items, { id: "__thinking__", kind: "custom", content: <ThinkingIndicator /> }]
    : items;

  const isUserMessage = (item: AgentTimelineItem) =>
    item.kind === "message" && item.role === "user";

  // Step rows are everything but user messages; the collapse limit counts them.
  const stepItems = renderedItems.filter((item) => !isUserMessage(item));

  const limit = collapseAfter ?? Infinity;
  const collapsible = stepItems.length > limit;
  const collapsed = collapsible && !expanded;

  // While collapsed, keep only the first `limit` step rows (and any user
  // messages that precede them); the rest hides behind the toggle.
  let renderList = renderedItems;
  let hiddenCount = 0;
  if (collapsed) {
    const visible: AgentTimelineItem[] = [];
    let stepCount = 0;
    for (const item of renderedItems) {
      if (stepCount >= limit) break;
      visible.push(item);
      if (!isUserMessage(item)) stepCount += 1;
    }
    renderList = visible;
    hiddenCount = stepItems.length - limit;
  }

  // An agent's turn is often several prose items split by tool rows. Its
  // author line goes on the first of them, and again only when a person
  // speaks or a different agent takes over.
  const headedAgentMessages = new Set<string>();
  let speakingAgent: string | undefined;
  for (const item of renderList) {
    if (item.kind !== "message") continue;
    if (item.role === "user") {
      speakingAgent = undefined;
      continue;
    }
    if (item.author && item.author.id !== speakingAgent) headedAgentMessages.add(item.id);
    speakingAgent = item.author?.id;
  }

  return (
    <AgentTimelineColumn className={className} style={style}>
      {renderList.map((item, index) => (
        <AgentTimelineStep
          key={item.id}
          item={item}
          previous={index > 0 ? agentTimelineStepKind(renderList[index - 1]) : undefined}
          headed={headedAgentMessages.has(item.id)}
          renderToolActions={renderToolActions}
          viewerId={viewerId}
        />
      ))}
      {collapsible ? (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          className="mt-2 self-start text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {collapsed
            ? `Show ${hiddenCount} more step${hiddenCount === 1 ? "" : "s"}`
            : "Show less"}
        </button>
      ) : null}
    </AgentTimelineColumn>
  );
}

/** Compatibility names for the same transcript and its original inputs. */
export const MessageList: (props: MessageListProps) => ReturnType<typeof AgentTimeline> = AgentTimeline;
export const ToolCallFeed: (props: ToolCallFeedProps) => ReturnType<typeof AgentTimeline> = AgentTimeline;
