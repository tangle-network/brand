import { memo, useState, type ReactNode } from "react";
import { IntegrationMark } from "../primitives/integration-mark";
import { Sprite, spriteFor, type WorkKind } from "../primitives/sprite";
import {
  getToolDisplayMetadata,
  getToolErrorText,
  getToolCategory,
} from "../utils/tool-display";
import type { ToolPart } from "../types/parts";
import type { ToolCategory } from "../types/run";
import type { CustomToolRenderer } from "../types/tool-display";
import { TextShimmer } from "../primitives/text-shimmer";
import { ExpandedToolDetail } from "./expanded-tool-detail";
import { RunRowShell, type RunRowStatus } from "./run-row-shell";

const toolWork = {
  command: "terminal", write: "document", read: "document", search: "snapshot",
  edit: "code", task: "run", web: "play", todo: "log", other: "unknown",
} as const satisfies Record<ToolCategory, WorkKind>;

export interface InlineToolItemProps {
  part: ToolPart;
  renderToolDetail?: CustomToolRenderer;
  groupPosition?: "single" | "first" | "middle" | "last";
  className?: string;
  contentClassName?: string;
  actions?: ReactNode;
  /** Override the derived title (default: from `getToolDisplayMetadata`). */
  title?: string;
  /** Override the derived inline description. */
  description?: string;
}

/** Map the tool part status onto the shared row status vocabulary. */
function toRowStatus(status: ToolPart["state"]["status"]): RunRowStatus {
  if (status === "pending" || status === "running") return "running";
  if (status === "error") return "error";
  return "success";
}

/**
 * Compact single-line tool call display: a category glyph or the app's logo, the tool verb, and
 * the path or command it acted on. While the call runs the verb shimmers;
 * once it completes the row goes quiet (duration on hover, a red dot only on
 * error). Expands on click to show ExpandedToolDetail. Rendered through the
 * shared RunRowShell so it stays consistent with the reasoning row.
 */
export const InlineToolItem = memo(
  ({
    part,
    renderToolDetail,
    groupPosition = "single",
    className,
    contentClassName,
    actions,
    title: titleOverride,
    description: descriptionOverride,
  }: InlineToolItemProps) => {
    const meta = getToolDisplayMetadata(part);
    const title = titleOverride ?? meta.title;
    const description = descriptionOverride ?? meta.description;
    const errorText = getToolErrorText(part);

    const startTime = part.state.time?.start;
    const endTime = part.state.time?.end;
    const durationMs =
      startTime != null && endTime != null ? endTime - startTime : undefined;

    const category = getToolCategory(part.tool);
    const sprite = meta.targetPath ? spriteFor({ filename: meta.targetPath }) : spriteFor(toolWork[category]);
    const glyph = <Sprite name={sprite} size={40} />;
    const status = toRowStatus(part.state.status);

    const [manualOpen, setOpen] = useState<boolean>();
    const liveOutput = status === "running" && part.state.output != null;

    return (
      <RunRowShell
        open={manualOpen ?? liveOutput}
        onOpenChange={setOpen}
        icon={meta.app ? (
          <span data-app-logo="" className="grid size-10 place-items-center text-foreground">
            <IntegrationMark id={meta.app} fallback={glyph} className="size-6" imageClassName="size-6 object-contain" />
          </span>
        ) : glyph}
        title={status === "running" ? <TextShimmer>{title}</TextShimmer> : title}
        description={description}
        descriptionMono={!meta.prose}
        wrapDescription={meta.prose}
        wrapCommand={category === "command" && title === meta.title && description === meta.description}
        status={status}
        // How long a person took to answer says nothing about the work.
        durationMs={meta.prose ? undefined : durationMs}
        groupPosition={groupPosition}
        collapsedError={errorText ?? undefined}
        actions={actions}
        className={className}
        contentClassName={contentClassName}
      >
        {renderToolDetail?.(part) ?? <ExpandedToolDetail part={part} />}
      </RunRowShell>
    );
  },
);
InlineToolItem.displayName = "InlineToolItem";
