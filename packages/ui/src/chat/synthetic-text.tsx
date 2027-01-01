import type { SessionPart } from "../types/parts";

/** A note the app wrote, never attributed to a user or model. Its words are the whole note: a name would only say what `role="note"` already says. */
export function SyntheticText({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <div
      role="note"
      data-synthetic-text=""
      className="min-w-0 rounded-md border border-dashed border-border bg-muted/30 px-3 py-2 text-sm break-words whitespace-pre-wrap text-muted-foreground"
    >
      {/* Plain React text: receipts are not Markdown or executable OpenUI. */}
      {text}
    </div>
  );
}

export interface UserTextSegment {
  /** Original part index, so subsequent streamed parts do not change keys. */
  index: number;
  synthetic: boolean;
  text: string;
}

/** Keep the existing joined user bubble, splitting only at the app’s notes. */
export function userTextSegments(parts: SessionPart[]): UserTextSegment[] {
  const segments: UserTextSegment[] = [];
  let pending: string[] = [];
  let start = 0;
  const flush = () => {
    const text = pending.join("\n");
    if (text.trim()) segments.push({ index: start, synthetic: false, text });
    pending = [];
  };
  parts.forEach((part, index) => {
    if (part.type !== "text") return;
    if (part.synthetic) {
      flush();
      if (part.text.trim()) {
        segments.push({ index, synthetic: true, text: part.text });
      }
    } else {
      if (pending.length === 0) start = index;
      pending.push(part.text);
    }
  });
  flush();
  return segments;
}
