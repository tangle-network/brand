import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { SessionMessage } from "../types/message";
import type { ReasoningPart, SessionPart, TextPart, ToolPart, ToolStatus } from "../types/parts";

export interface SdkSessionAttachment {
  name: string;
  size?: number;
}

export interface SdkSessionSeed {
  id: string;
  role: SessionMessage["role"];
  createdAt?: number | string | Date;
  content?: string;
  attachments?: SdkSessionAttachment[];
  parts?: SessionPart[];
}

export interface SdkSessionEvent {
  type: string;
  data?: Record<string, unknown>;
}

export interface BeginAssistantMessageOptions {
  id?: string;
  role?: Extract<SessionMessage["role"], "assistant" | "system">;
  createdAt?: number | string | Date;
}

export interface AppendUserMessageOptions {
  id?: string;
  role?: Extract<SessionMessage["role"], "user" | "system">;
  content: string;
  createdAt?: number | string | Date;
  attachments?: SdkSessionAttachment[];
}

export interface CompleteAssistantMessageOptions {
  messageId?: string;
  finalText?: string;
}

export interface ApplySdkEventOptions {
  messageId?: string;
}

export interface UseSdkSessionOptions {
  initialMessages?: SdkSessionSeed[];
}

export interface UseSdkSessionReturn {
  messages: SessionMessage[];
  partMap: Record<string, SessionPart[]>;
  isStreaming: boolean;
  activeAssistantMessageId: string | null;
  replaceHistory: (messages: SdkSessionSeed[]) => void;
  appendUserMessage: (message: AppendUserMessageOptions) => string;
  beginAssistantMessage: (options?: BeginAssistantMessageOptions) => string;
  applySdkEvent: (event: SdkSessionEvent, options?: ApplySdkEventOptions) => void;
  completeAssistantMessage: (options?: CompleteAssistantMessageOptions) => void;
  failAssistantMessage: (error: string, options?: { messageId?: string }) => void;
  setStreaming: (value: boolean) => void;
  reset: () => void;
}

interface ConversationState {
  messages: SessionMessage[];
  partMap: Record<string, SessionPart[]>;
}

type GatewayPart = Record<string, unknown>;

function uid(): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    try {
      return globalThis.crypto.randomUUID();
    } catch {
      // Fall through to the local fallback below.
    }
  }

  return `sdk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function toMillis(value: number | string | Date | undefined): number | undefined {
  if (value == null) return undefined;
  if (typeof value === "number") return value;
  if (value instanceof Date) return value.getTime();

  const millis = new Date(value).getTime();
  return Number.isFinite(millis) ? millis : undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function textPartsFromContent(
  content: string,
  attachments?: SdkSessionAttachment[],
): SessionPart[] {
  const attachmentText = attachments?.length
    ? `\n\nAttachments:\n${attachments
        .map((attachment) => `- ${attachment.name}`)
        .join("\n")}`
    : "";
  const text = `${content}${attachmentText}`.trim();

  return text ? [{ type: "text", text } satisfies TextPart] : [];
}

function normalizeTime(value: unknown): ToolPart["state"]["time"] | undefined {
  const record = asRecord(value);
  if (!record) return undefined;

  const start = Number(record.start ?? record.startedAt ?? record.started_at);
  const end = Number(record.end ?? record.completedAt ?? record.completed_at);

  if (!Number.isFinite(start) && !Number.isFinite(end)) {
    return undefined;
  }

  return {
    start: Number.isFinite(start) ? start : undefined,
    end: Number.isFinite(end) ? end : undefined,
  };
}

function normalizeStatus(value: unknown, output: unknown, error: unknown): ToolStatus {
  if (value === "pending" || value === "running" || value === "completed" || value === "error") {
    return value;
  }

  if (typeof error === "string" && error.length > 0) {
    return "error";
  }

  if (output !== undefined) {
    return "completed";
  }

  return "running";
}

function resolveToolIdentity(rawPart: GatewayPart): string {
  return String(
    rawPart.id ??
      rawPart.callID ??
      rawPart.callId ??
      rawPart.toolUseId ??
      rawPart.toolCallId ??
      rawPart.tool ??
      rawPart.name ??
      "tool",
  );
}

function normalizePart(rawPart: GatewayPart): SessionPart | null {
  const type = String(rawPart.type ?? "");

  if (type === "text") {
    return {
      type: "text",
      text: asString(rawPart.text) ?? asString(rawPart.content) ?? "",
    };
  }

  if (type === "reasoning") {
    return {
      type: "reasoning",
      text: asString(rawPart.text) ?? asString(rawPart.content) ?? "",
      time: normalizeTime(rawPart.time),
    } satisfies ReasoningPart;
  }

  if (type === "tool") {
    const stateRecord = asRecord(rawPart.state);
    const input = stateRecord?.input ?? rawPart.input;
    const output = stateRecord?.output ?? rawPart.output;
    const error = stateRecord?.error ?? rawPart.error;

    return {
      type: "tool",
      id: resolveToolIdentity(rawPart),
      tool: String(rawPart.tool ?? rawPart.name ?? "tool"),
      callID:
        rawPart.callID != null || rawPart.callId != null
          ? String(rawPart.callID ?? rawPart.callId)
          : undefined,
      state: {
        status: normalizeStatus(stateRecord?.status ?? rawPart.status, output, error),
        input,
        output,
        error: typeof error === "string" ? error : undefined,
        metadata: asRecord(stateRecord?.metadata) ?? asRecord(rawPart.metadata),
        time: normalizeTime(stateRecord?.time ?? rawPart.time),
      },
    } satisfies ToolPart;
  }

  return null;
}

interface PartUpdate {
  messageId: string;
  id?: string;
  part: SessionPart | null;
  delta?: string;
  field?: string;
}

function applyParts(previous: ConversationState, updates: PartUpdate[]): ConversationState {
  const partMap = { ...previous.partMap };
  const copied = new Set<string>();
  for (const { messageId, id, part, delta, field } of updates) {
    if (!copied.has(messageId)) {
      partMap[messageId] = [...(partMap[messageId] ?? [])];
      copied.add(messageId);
    }
    const parts = partMap[messageId];
    const last = parts[parts.length - 1];
    // Without an upstream ID only contiguous updates to an unfinished part
    // can be associated. A new start time or completed thought is a boundary.
    let continues = part && last && !last.id && last.type === part.type;
    if (continues && last.type === "reasoning" && part?.type === "reasoning") {
      const newStart = part.time?.start != null && last.time?.start != null && part.time.start !== last.time.start;
      const newSnapshot = !delta && part.text && !part.text.startsWith(last.text);
      continues = last.time?.end == null && !newStart && !newSnapshot;
    }
    const index = id != null
      ? parts.findIndex(item => item.id === id && (!part || item.type === part.type))
      : continues ? parts.length - 1 : -1;
    const existing = parts[index];
    const next = part ?? existing;
    if (!next) continue;
    let merged: SessionPart;
    if (next.type === "tool") {
      const prior = existing?.type === "tool" ? existing.state : undefined;
      const state = { ...prior, ...Object.fromEntries(Object.entries(next.state).filter(([, value]) => value !== undefined)) };
      if (delta !== undefined && (!field || field === "output")) {
        state.output = (typeof prior?.output === "string" ? prior.output : "") + delta;
      }
      merged = { ...next, state: { ...next.state, ...state } };
    } else {
      const prevText = existing && existing.type !== "tool" ? existing.text : "";
      // A part update can carry both the latest snapshot and its last delta.
      // A delta-only event instead appends to the last published text.
      let text = next.text;
      if (delta !== undefined) {
        const snapshot = part && part.type !== "tool" ? part.text : "";
        text = snapshot.length > prevText.length && snapshot.startsWith(prevText) ? snapshot : prevText + delta;
      }
      merged = { ...next, id, text };
      if (merged.type === "reasoning" && existing?.type === "reasoning") {
        merged.time = { ...existing.time, ...Object.fromEntries(Object.entries(merged.time ?? {}).filter(([, value]) => value !== undefined)) };
      }
    }
    if (index < 0) parts.push(merged);
    else parts[index] = merged;
  }
  return { ...previous, partMap };
}

function mapSeeds(messages: SdkSessionSeed[]): ConversationState {
  return {
    messages: messages.map((message, index) => ({
      id: message.id,
      role: message.role,
      _insertionIndex: index,
      time: {
        created: toMillis(message.createdAt) ?? Date.now(),
      },
    })),
    partMap: Object.fromEntries(
      messages.map((message) => [
        message.id,
        message.parts ?? textPartsFromContent(message.content ?? "", message.attachments),
      ]),
    ),
  };
}

/** Publish the arrivals from one paint together. A terminal event may drain them synchronously. */
export function useFrameBuffer<T>(publish: (updates: T[]) => void) {
  const pending = useRef<T[]>([]);
  const frame = useRef<number | null>(null);
  const cancel = useCallback(() => {
    if (frame.current != null) cancelAnimationFrame(frame.current);
    frame.current = null;
    pending.current = [];
  }, []);
  const flush = useCallback(() => {
    const updates = pending.current;
    cancel();
    if (updates.length) publish(updates);
  }, [cancel, publish]);
  useEffect(() => cancel, [cancel]);
  const queue = useCallback((update: T) => {
    pending.current.push(update);
    if (frame.current == null) frame.current = requestAnimationFrame(() => flushSync(flush));
  }, [flush]);
  return { queue, flush, cancel };
}

export function useSdkSession({
  initialMessages = [],
}: UseSdkSessionOptions = {}): UseSdkSessionReturn {
  const initialConversation = useMemo(
    () => mapSeeds(initialMessages),
    [initialMessages],
  );
  const [conversation, setConversation] = useState<ConversationState>(initialConversation);
  const [isStreaming, setIsStreaming] = useState(false);
  const activeAssistantIdRef = useRef<string | null>(null);
  const insertionIndexRef = useRef(initialConversation.messages.length);
  const publish = useCallback((updates: PartUpdate[]) =>
    setConversation(prev => applyParts(prev, updates)), []);
  const { queue, flush, cancel } = useFrameBuffer(publish);

  const replaceHistory = useCallback((messages: SdkSessionSeed[]) => {
    const next = mapSeeds(messages);
    setConversation(next);
    setIsStreaming(false);
    activeAssistantIdRef.current = null;
    insertionIndexRef.current = next.messages.length;
    cancel();
  }, [cancel]);

  const appendUserMessage = useCallback(
    ({
      id = uid(),
      role = "user",
      content,
      createdAt,
      attachments,
    }: AppendUserMessageOptions) => {
      setConversation((prev) => ({
        messages: [
          ...prev.messages,
          {
            id,
            role,
            _insertionIndex: insertionIndexRef.current++,
            time: {
              created: toMillis(createdAt) ?? Date.now(),
            },
          },
        ],
        partMap: {
          ...prev.partMap,
          [id]: textPartsFromContent(content, attachments),
        },
      }));

      return id;
    },
    [],
  );

  const beginAssistantMessage = useCallback(
    ({
      id = uid(),
      role = "assistant",
      createdAt,
    }: BeginAssistantMessageOptions = {}) => {
      setConversation((prev) => ({
        messages: [
          ...prev.messages,
          {
            id,
            role,
            _insertionIndex: insertionIndexRef.current++,
            time: {
              created: toMillis(createdAt) ?? Date.now(),
            },
          },
        ],
        partMap: {
          ...prev.partMap,
          [id]: prev.partMap[id] ?? [],
        },
      }));

      activeAssistantIdRef.current = id;
      setIsStreaming(true);
      return id;
    },
    [],
  );

  const completeAssistantMessage = useCallback(
    ({ messageId, finalText }: CompleteAssistantMessageOptions = {}) => {
      flush();
      const targetId = messageId ?? activeAssistantIdRef.current;
      if (!targetId) {
        setIsStreaming(false);
        return;
      }

      if (finalText) {
        setConversation((prev) => {
          const existingParts = prev.partMap[targetId] ?? [];
          const nextParts = [...existingParts];
          const textIndex = nextParts.findIndex((part) => part.type === "text");

          if (textIndex === -1) {
            nextParts.push({ type: "text", text: finalText });
          } else {
            nextParts[textIndex] = { ...nextParts[textIndex], type: "text", text: finalText };
          }

          return {
            ...prev,
            partMap: {
              ...prev.partMap,
              [targetId]: nextParts,
            },
          };
        });
      }

      if (activeAssistantIdRef.current === targetId) {
        activeAssistantIdRef.current = null;
      }
      setIsStreaming(false);
    },
    [flush],
  );

  const failAssistantMessage = useCallback(
    (error: string, options?: { messageId?: string }) => {
      flush();
      const targetId = options?.messageId ?? activeAssistantIdRef.current;
      if (!targetId) {
        setIsStreaming(false);
        return;
      }

      setConversation((prev) => ({
        ...prev,
        partMap: {
          ...prev.partMap,
          [targetId]: [{ type: "text", text: `Error: ${error}` }],
        },
      }));

      if (activeAssistantIdRef.current === targetId) {
        activeAssistantIdRef.current = null;
      }
      setIsStreaming(false);
    },
    [flush],
  );

  const applySdkEvent = useCallback(
    (event: SdkSessionEvent, options?: ApplySdkEventOptions) => {
      const eventData = asRecord(event.data) ?? {};

      if (event.type === "message.updated") {
        const id =
          asString(eventData.id) ??
          asString(eventData.messageId) ??
          options?.messageId;
        const role = (asString(eventData.role) ?? "assistant") as SessionMessage["role"];

        if (!id) {
          return;
        }

        setConversation((prev) => {
          if (prev.messages.some((message) => message.id === id)) {
            return prev;
          }

          return {
            ...prev,
            messages: [
              ...prev.messages,
              {
                id,
                role,
                _insertionIndex: insertionIndexRef.current++,
                time: { created: Date.now() },
              },
            ],
            partMap: {
              ...prev.partMap,
              [id]: prev.partMap[id] ?? [],
            },
          };
        });

        if (role === "assistant" || role === "system") {
          activeAssistantIdRef.current = id;
          setIsStreaming(true);
        }
        return;
      }

      if (event.type === "message.part.updated" || event.type === "message.part.delta") {
        const raw = asRecord(eventData.part) ?? eventData;
        const messageId = options?.messageId ?? asString(raw.messageID ?? raw.messageId) ?? activeAssistantIdRef.current;
        const part = normalizePart(raw);
        const delta = asString(eventData.delta);
        if (!messageId || (!part && !delta)) return;
        const identity = part?.type === "tool" ? part.id : raw.id ?? raw.partID ?? raw.partId ?? raw.index;
        queue({ messageId, id: identity == null ? undefined : String(identity), part, delta, field: asString(eventData.field) });
        activeAssistantIdRef.current = messageId;
        setIsStreaming(true);
        return;
      }

      if (event.type === "result") {
        completeAssistantMessage({
          messageId: options?.messageId,
          finalText: asString(eventData.finalText),
        });
        return;
      }

      if (event.type === "done") {
        completeAssistantMessage({ messageId: options?.messageId });
        return;
      }

      if (event.type === "error") {
        failAssistantMessage(
          asString(eventData.message) ?? "Agent error",
          { messageId: options?.messageId },
        );
      }
    },
    [completeAssistantMessage, failAssistantMessage, queue],
  );

  const reset = useCallback(() => {
    setConversation({ messages: [], partMap: {} });
    setIsStreaming(false);
    activeAssistantIdRef.current = null;
    insertionIndexRef.current = 0;
    cancel();
  }, [cancel]);

  return {
    messages: conversation.messages,
    partMap: conversation.partMap,
    isStreaming,
    activeAssistantMessageId: activeAssistantIdRef.current,
    replaceHistory,
    appendUserMessage,
    beginAssistantMessage,
    applySdkEvent,
    completeAssistantMessage,
    failAssistantMessage,
    setStreaming: setIsStreaming,
    reset,
  };
}
