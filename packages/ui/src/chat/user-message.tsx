import { toneFor } from "../primitives/tone";
import { formatUtcTime } from "../utils/format";
import { TRANSCRIPT_TEXT } from "./transcript-text";
import { memo, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { ChatAuthor, SessionMessage } from "../types/message";
import type { SessionPart } from "../types/parts";
import { isViewerMessage, MessageAuthor } from "./message-author";
import { SyntheticText, userTextSegments } from "./synthetic-text";

export interface UserMessageProps {
  /** Session-model input: text is derived from these parts. */
  message?: SessionMessage;
  parts?: SessionPart[];
  /** Direct-content input (e.g. AgentTimeline): explicit text + timestamp. */
  content?: string;
  timestamp?: Date;
  actions?: ReactNode;
  /**
   * Who wrote the message, when more than one person shares the transcript.
   * Omit it in a two-party chat: the message renders as the reader's.
   */
  author?: ChatAuthor;
  /**
   * The reader's participant id. A message whose `author` has another id is
   * someone else's: it sits at the start, on a card, under its author.
   */
  viewerId?: string;
  /**
   * Show a long message's first lines with a fade and a "Show more" inside the
   * bubble, which opens it in place. Omit to show the whole message.
   */
  collapsedLines?: number;
}


function MessageActions({ children, align = "end" }: { children: ReactNode; align?: "start" | "end" }) {
  return (
    <div className={`flex flex-wrap items-center ${align === "end" ? "justify-end" : "justify-start"} gap-1.5 text-sm text-muted-foreground`}>
      {children}
    </div>
  );
}

/**
 * A message body that can fold to its first `lines` lines: the last shown line
 * fades out and a "Show more" inside the bubble opens the rest in place. The
 * button appears only when the text overflows.
 */
function BubbleText({ text, lines }: { text: string; lines?: number }) {
  const body = useRef<HTMLDivElement>(null);
  const bodyId = useId();
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const element = body.current;
    if (!element || !lines || open) return;
    const measure = () => setOver(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [lines, open, text]);
  const folded = Boolean(lines) && !open;
  return (
    <>
      <div
        ref={body}
        id={lines ? bodyId : undefined}
        className={`break-words whitespace-pre-wrap ${TRANSCRIPT_TEXT}`}
        style={folded ? {
          maxHeight: `${lines}lh`,
          overflow: "hidden",
          ...(over ? { maskImage: "linear-gradient(to bottom, #000 calc(100% - 1.5lh), transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000 calc(100% - 1.5lh), transparent)" } : {}),
        } : undefined}
      >
        {text}
      </div>
      {lines && (over || open) ? (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={() => setOpen(!open)}
          className="mt-1.5 text-sm font-medium underline-offset-2 opacity-75 transition-opacity hover:underline hover:opacity-100"
        >
          {open ? "Show less" : "Show more"}
        </button>
      ) : null}
    </>
  );
}

/** Give the clock a gutter only when the transcript itself has room. A
 * desktop window can still contain a phone-width chat beside an artifact.
 * Keep time in reading order and visible without a hover on touch screens. */
function BubbleTime({ timestamp, mine = false }: { timestamp: Date; mine?: boolean }) {
  const side = mine
    ? "text-end @4xl/speech:right-full @4xl/speech:mr-3"
    : "text-start @4xl/speech:left-full @4xl/speech:ml-3";
  return (
    <time
      data-user-message-time=""
      dateTime={Number.isFinite(timestamp.valueOf()) ? timestamp.toISOString() : undefined}
      className={`mt-1.5 block text-sm tabular-nums text-muted-foreground @4xl/speech:absolute @4xl/speech:top-1/2 @4xl/speech:mt-0 @4xl/speech:-translate-y-1/2 @4xl/speech:whitespace-nowrap @4xl/speech:[@media(hover:hover)]:opacity-0 @4xl/speech:transition-opacity @4xl/speech:group-hover:opacity-100 @4xl/speech:group-focus-within:opacity-100 motion-reduce:transition-none ${side}`}
    >
      {formatUtcTime(timestamp)}
    </time>
  );
}

function UserBubble({ text, timestamp, actions, lines }: {
  text: string;
  timestamp?: Date;
  actions?: ReactNode;
  lines?: number;
}) {
  return (
    <div className={timestamp ? "@container/speech flex justify-end" : "flex justify-end"}>
      <div className="group flex min-w-0 max-w-[78%] flex-col items-end gap-2">
        <div className="relative w-full min-w-0 rounded-2xl bg-primary/15 px-4 py-3 text-foreground">
          <BubbleText text={text} lines={lines} />
          {timestamp ? <BubbleTime timestamp={timestamp} mine /> : null}
        </div>
        {actions ? <MessageActions>{actions}</MessageActions> : null}
      </div>
    </div>
  );
}

/**
 * Another person's speech: start-aligned under its author, on a card rather
 * than the reader's inverse fill, so "mine" and "theirs" differ before the
 * names are read. Its timestamp follows the text.
 */
function OtherPersonBubble({ text, timestamp, actions, author, headed, lines }: {
  text: string;
  timestamp?: Date;
  actions?: ReactNode;
  lines?: number;
  author: ChatAuthor;
  headed: boolean;
}) {
  return (
    <div className="@container/speech flex justify-start">
      <div className="group flex min-w-0 max-w-full flex-col items-start gap-1.5 @sm/speech:max-w-[85%]">
        <div data-tone={toneFor(author.id)} data-participant-message="" className="relative min-w-0 max-w-full rounded-2xl bg-card px-4 py-3 text-foreground" style={{ backgroundColor: "color-mix(in srgb, var(--tone-icon) 18%, hsl(var(--card)))" }}>
          {headed && <MessageAuthor author={author} className="mb-1.5" />}
          <BubbleText text={text} lines={lines} />
          {timestamp ? <BubbleTime timestamp={timestamp} /> : null}
        </div>
        {actions ? <MessageActions align="start">{actions}</MessageActions> : null}
      </div>
    </div>
  );
}

/**
 * User speech retains the inverse-theme bubble and direct-content contract.
 * Application notes interrupt the bubble in source order, outside its attribution.
 */
export const UserMessage = memo(
  ({ message: _message, parts, content, timestamp, actions, author, viewerId, collapsedLines }: UserMessageProps) => {
    const other = isViewerMessage(author, viewerId) ? undefined : author;
    // `headed` puts the author line on the first spoken segment only.
    const bubble = (text: string, bubbleActions?: ReactNode, headed = true, key?: number) =>
      other ? (
        <OtherPersonBubble key={key} text={text} timestamp={timestamp} actions={bubbleActions} author={other} headed={headed} lines={collapsedLines} />
      ) : (
        <UserBubble key={key} text={text} timestamp={timestamp} actions={bubbleActions} lines={collapsedLines} />
      );
    // Explicit direct content (including empty content) still overrides parts.
    if (content != null) {
      return content.trim() ? bubble(content, actions) : null;
    }
    const segments = userTextSegments(parts ?? []);
    if (segments.length === 0) return null;
    if (segments.length === 1 && !segments[0].synthetic) {
      return bubble(segments[0].text, actions);
    }
    const firstSpoken = segments.find((segment) => !segment.synthetic);
    return (
      <div className="space-y-2">
        {segments.map((segment) => segment.synthetic ? (
          <SyntheticText key={segment.index} text={segment.text} />
        ) : (
          bubble(segment.text, undefined, segment === firstSpoken, segment.index)
        ))}
        {actions ? <MessageActions align={other ? "start" : "end"}>{actions}</MessageActions> : null}
      </div>
    );
  },
);
UserMessage.displayName = "UserMessage";
