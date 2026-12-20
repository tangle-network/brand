import { memo, useState } from "react";
import { Sprite } from "../primitives/sprite";
import { plainTextFromMarkdown, truncateText } from "../utils/format";
import type { ReasoningPart } from "../types/parts";
import { Markdown } from "../markdown/markdown";
import { TextShimmer } from "../primitives/text-shimmer";
import { RunRowShell } from "./run-row-shell";
import { cn } from "../lib/utils";

export interface InlineThinkingItemProps {
  part: ReasoningPart;
  defaultOpen?: boolean;
  autoCollapse?: boolean;
  /**
   * Open the row while the model is still thinking. A product that keeps
   * deliberation out of the reader's way passes false: the row stays as
   * `defaultOpen` left it, with its one-line preview, until the reader opens it.
   */
  openWhileActive?: boolean;
  className?: string;
  contentClassName?: string;
}

export const InlineThinkingItem = memo(
  ({
    part,
    defaultOpen = false,
    autoCollapse = true,
    openWhileActive = true,
    className,
    contentClassName,
  }: InlineThinkingItemProps) => {
    const startTime = part.time?.start;
    const endTime = part.time?.end;
    const durationMs =
      startTime != null && endTime != null ? endTime - startTime : undefined;
    const isActive = startTime != null && endTime == null;
    const [manualOpen, setOpen] = useState<boolean>();
    const [wasActive, setWasActive] = useState(isActive);
    if (wasActive !== isActive) {
      setWasActive(isActive);
      if (!isActive && manualOpen == null) setOpen(!autoCollapse && (openWhileActive || defaultOpen));
    }
    const open = manualOpen ?? ((isActive && openWhileActive) || defaultOpen);
    const preview = !open && part.text ? truncateText(plainTextFromMarkdown(part.text), 120) : undefined;

    return (
      <RunRowShell
        icon={<Sprite name="lamp" size={40} idle={isActive} />}
        title={isActive ? <TextShimmer>Thinking…</TextShimmer> : "Reasoning"}
        description={preview}
        status={isActive ? "running" : "idle"}
        durationMs={durationMs}
        open={open}
        onOpenChange={setOpen}
        className={cn("tangle-thinking-row", className)}
        contentClassName={contentClassName}
      >
        {part.text ? (
          <Markdown className="tangle-transcript-text" streaming={isActive}>{part.text}</Markdown>
        ) : (
          <div className="text-muted-foreground">
            No reasoning text provided.
          </div>
        )}
      </RunRowShell>
    );
  },
);
InlineThinkingItem.displayName = "InlineThinkingItem";
