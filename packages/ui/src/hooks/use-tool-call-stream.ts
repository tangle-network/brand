/**
 * useToolCallStream — parses SSE events into ToolCallFeed segments.
 *
 * Takes raw SSE event data from the orchestrator stream and produces
 * structured FeedSegments that ToolCallFeed can render.
 */

import { useState, useCallback } from "react";
import { useFrameBuffer } from "./use-sdk-session";
import type { FeedSegment } from "../run/tool-call-feed";
import { parseToolEvent } from "../run/tool-call-feed";

export interface UseToolCallStreamReturn {
  /** Current feed segments (text + tool calls interleaved) */
  segments: FeedSegment[];
  /** Push a raw SSE event into the stream */
  pushEvent: (event: { type: string; data: Record<string, unknown> }) => void;
  /** Push a text delta (from message.part.updated) */
  pushText: (delta: string) => void;
  /** Mark a tool call as complete */
  completeToolCall: (id: string, result: { output?: string; error?: string; duration?: number }) => void;
  /** Reset the stream */
  reset: () => void;
}

export function useToolCallStream(): UseToolCallStreamReturn {
  const [segments, setSegments] = useState<FeedSegment[]>([]);
  const publish = useCallback((changes: Array<(previous: FeedSegment[]) => FeedSegment[]>) => {
    setSegments(previous => changes.reduce((value, change) => change(value), previous));
  }, []);
  const { queue, cancel } = useFrameBuffer(publish);

  const pushText = useCallback((delta: string) => {
    queue(previous => {
      const last = previous[previous.length - 1];
      if (last?.kind === "text") {
        return [...previous.slice(0, -1), { kind: "text", content: last.content + delta }];
      }
      return [...previous, { kind: "text", content: delta }];
    });
  }, [queue]);

  const completeToolCall = useCallback<UseToolCallStreamReturn["completeToolCall"]>((id, result) => {
    queue(previous => previous.map(segment => segment.kind === "tool_call" && segment.call.id === id
      ? { kind: "tool_call", call: { ...segment.call, status: result.error ? "error" : "success",
          output: result.output || result.error, duration: result.duration } }
      : segment));
  }, [queue]);

  const pushEvent = useCallback<UseToolCallStreamReturn["pushEvent"]>(event => {
    const call = parseToolEvent(event);
    if (!call) return;
    if (call.status === "running") queue(previous => [...previous, { kind: "tool_call", call }]);
    else completeToolCall(call.id, { output: call.output, error: call.status === "error" ? String(event.data.error) : undefined, duration: call.duration });
  }, [queue, completeToolCall]);

  const reset = useCallback(() => {
    cancel();
    setSegments([]);
  }, [cancel]);

  return { segments, pushEvent, pushText, completeToolCall, reset };
}
