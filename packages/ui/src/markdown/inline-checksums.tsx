import { ChevronsLeftRight, ChevronsRightLeft } from "lucide-react";
import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Button } from "../primitives/button";
import { CopyButton } from "./code-block";

export interface ChecksumOptions {
  /** Full SHA-256 hex strings identified by the caller, without a scheme.
   * Pass [] while evidence is loading to keep the same text nodes. */
  values: readonly string[];
  /** Omit if the surrounding view already offers an exact source copy. */
  copyLabel?: string;
}

const Display = createContext<{ compact: ReadonlySet<string>; full: boolean } | null>(null);
const tokens = /\b([a-f\d]{64})\b/gi;
const pending: readonly string[] = [];

function unambiguous(source: string, values: readonly string[]) {
  if (!values.length) return new Set<string>();
  const known = new Set(values);
  const unique = new Map<string, string | null>();
  for (const [value] of source.matchAll(tokens)) {
    const short = value.slice(0, 8) + value.slice(-6);
    const prior = unique.get(short);
    unique.set(short, prior === undefined || prior === value ? value : null);
  }
  const result = new Set<string>();
  for (const value of unique.values()) if (value && known.has(value)) result.add(value);
  return result;
}

export function ChecksumView({ source, options, streaming, children }: {
  source: string; options: ChecksumOptions; streaming?: boolean; children: ReactNode;
}) {
  const [full, showFull] = useState(false);
  const reply = useRef<HTMLDivElement>(null);
  const activated = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    // Expanding a long reply can move its controls below the reader.
    // Only follow an explicit toggle, never new output or the initial render.
    activated.current?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" });
    activated.current = null;
  }, [full]);
  // Keep a selection made while the last words were arriving. The reply
  // and its text nodes stay mounted as evidence for a checksum arrives.
  const values = streaming ? pending : options.values;
  const compact = useMemo(() => unambiguous(source, values), [source, values]);
  useLayoutEffect(() => {
    // Reflow can put a previously wrapped space into a native selection
    // in WebKit. Leave the selected reply expanded when evidence arrives.
    const root = reply.current;
    if (!root || !compact.size) return;
    const selection = root.ownerDocument.getSelection();
    if (selection?.rangeCount && !selection.isCollapsed && selection.getRangeAt(0).intersectsNode(root)) {
      showFull(true);
    }
  }, [compact.size]);
  const Icon = full ? ChevronsRightLeft : ChevronsLeftRight;
  return (
    <div ref={reply} className="group/checksums min-w-0">
      <Display.Provider value={{ compact, full }}>{children}</Display.Provider>
      {compact.size > 0 && <div className="mt-2 hidden flex-wrap items-center gap-1 group-has-[[data-checksum]]/checksums:flex">
        <Button type="button" size="sm" variant="ghost" className="scroll-my-2" aria-pressed={full}
          onClick={(event) => {
            activated.current = event.currentTarget;
            showFull(!full);
          }}>
          <Icon aria-hidden className="size-4" />Full checksums
        </Button>
        {options.copyLabel && (
          <CopyButton text={source} aria-label={options.copyLabel} title={options.copyLabel} />
        )}
      </div>}
    </div>
  );
}

// Clip the prefix visually. Neither the original text nor the selection
// contains an ellipsis, and expanding does not replace either text node.
// Keep both pieces on one inline line. A flex boundary inserts a newline
// into native text selections between the prefix and the final six digits.
// Gate clipping and controls on the same selector. Without :has() the
// reader still gets the complete original value, wrapped at either edge.
export function InlineChecksums({ text }: { text: string }) {
  const view = useContext(Display);
  if (!view || text.length < 64 || text.includes("://")) return text;
  return text.split(tokens).map((part, i) => {
    if (i % 2 === 0) return part;
    const known = view.compact.has(part);
    const shorten = known && !view.full;
    return (
      <span key={i} data-checksum={known ? "" : undefined} className={shorten ? "max-w-full group-has-[[data-checksum]]/checksums:inline-block group-has-[[data-checksum]]/checksums:whitespace-nowrap" : undefined}>
        <span className={shorten ? "w-[9.1ch] max-w-[calc(100%-6ch)] group-has-[[data-checksum]]/checksums:inline-block group-has-[[data-checksum]]/checksums:align-bottom group-has-[[data-checksum]]/checksums:truncate" : undefined}>{part.slice(0, -6)}</span>
        <span>{part.slice(-6)}</span>
      </span>
    );
  });
}
