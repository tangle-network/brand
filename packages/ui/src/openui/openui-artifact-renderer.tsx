import { Fragment, useState, type FormEvent, type ReactNode } from "react";
import { ChevronDown, FileText } from "lucide-react";
import { Input } from "../primitives/input";
import { MetricChart } from "../primitives/metric-chart";
import { focusRing } from "../lib/focus";
import { Sprite } from "../primitives/sprite";
import { cn } from "../lib/utils";
import { Badge } from "../primitives/badge";
import { Button } from "../primitives/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../primitives/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../primitives/table";
import { CodeBlock } from "../primitives/code-block";
import { Markdown, type MarkdownProps } from "../markdown/markdown";
import { findUnsupportedOpenUINode, type OPENUI_NODE_TYPES } from "./schema";

export type OpenUIPrimitive = string | number | boolean | null | undefined;

export interface OpenUIAction {
  id: string;
  label: string;
  tone?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  disabled?: boolean;
  onPress?: () => void;
  /** Values returned by a form, keyed by its field names. */
  answers?: Record<string, string>;
}

interface OpenUIBaseNode {
  id?: string;
}

export interface OpenUIHeadingNode extends OpenUIBaseNode {
  type: "heading";
  text: string;
  level?: 1 | 2 | 3 | 4;
  kicker?: string;
  meta?: string;
}

export interface OpenUITextNode extends OpenUIBaseNode {
  type: "text";
  text: string;
  tone?: "default" | "muted" | "success" | "warning" | "error";
  mono?: boolean;
}

export interface OpenUIBadgeNode extends OpenUIBaseNode {
  type: "badge";
  label: string;
  tone?: "default" | "secondary" | "success" | "warning" | "error" | "info" | "sandbox";
}

export interface OpenUIStatNode extends OpenUIBaseNode {
  type: "stat";
  label: string;
  value: string;
  change?: string;
  tone?: "default" | "success" | "warning" | "error" | "info";
}

export interface OpenUIKeyValueNode extends OpenUIBaseNode {
  type: "key_value";
  items: Array<{
    id?: string;
    label: string;
    value: ReactNode | OpenUIPrimitive;
    tone?: "default" | "muted";
  }>;
}

export interface OpenUICodeNode extends OpenUIBaseNode {
  type: "code";
  code: string;
  language?: string;
  title?: string;
  showLineNumbers?: boolean;
}

export interface OpenUIMarkdownNode extends OpenUIBaseNode {
  type: "markdown";
  content: string;
}

export interface OpenUITableNode extends OpenUIBaseNode {
  type: "table";
  columns: Array<{
    key: string;
    header: string;
    align?: "left" | "right";
  }>;
  rows: Array<Record<string, ReactNode | OpenUIPrimitive>>;
  caption?: string;
}

export interface OpenUIActionsNode extends OpenUIBaseNode {
  type: "actions";
  actions: OpenUIAction[];
}

export interface OpenUISeparatorNode extends OpenUIBaseNode {
  type: "separator";
  label?: string;
}

export interface OpenUIStackNode extends OpenUIBaseNode {
  type: "stack";
  direction?: "row" | "column";
  gap?: "sm" | "md" | "lg";
  align?: "start" | "center" | "end" | "stretch";
  wrap?: boolean;
  children: OpenUIComponentNode[];
}

export interface OpenUIGridNode extends OpenUIBaseNode {
  type: "grid";
  columns?: 1 | 2 | 3 | 4;
  gap?: "sm" | "md" | "lg";
  children: OpenUIComponentNode[];
}

export interface OpenUICardNode extends OpenUIBaseNode {
  type: "card";
  mark?: "clock" | "keyboard" | "cabinet";
  title?: string;
  description?: string;
  eyebrow?: string;
  badge?: OpenUIBadgeNode;
  actions?: OpenUIAction[];
  children?: OpenUIComponentNode[];
}

export interface OpenUIChartNode extends OpenUIBaseNode {
  type: "chart";
  title: string;
  unit: string;
  timeScale?: "date" | "time";
  decimals?: 0 | 1 | 2 | 3 | 4;
  /** UTC epoch milliseconds. A null value breaks the line at a missing observation. */
  points: Array<{ at: number; value: number | null }>;
}

export interface OpenUISourcesNode extends OpenUIBaseNode {
  type: "sources";
  items: Array<{ title: string; detail?: string; content: string }>;
}

export interface OpenUIFormNode extends OpenUIBaseNode {
  type: "form";
  action: Pick<OpenUIAction, "id" | "label">;
  fields: Array<{
    name: string;
    label: string;
    kind?: "text" | "email" | "number";
    optional?: boolean;
    initial?: string;
    placeholder?: string;
    min?: number;
    max?: number;
  }>;
}

export type OpenUIComponentNode =
  | OpenUIChartNode
  | OpenUIFormNode
  | OpenUISourcesNode
  | OpenUIActionsNode
  | OpenUIBadgeNode
  | OpenUICardNode
  | OpenUICodeNode
  | OpenUIGridNode
  | OpenUIHeadingNode
  | OpenUIKeyValueNode
  | OpenUIMarkdownNode
  | OpenUISeparatorNode
  | OpenUIStackNode
  | OpenUIStatNode
  | OpenUITableNode
  | OpenUITextNode;

export interface OpenUIArtifactRendererProps {
  schema: OpenUIComponentNode | OpenUIComponentNode[];
  /** A host presentation choice. Saved/model-authored nodes stay portable. */
  appearance?: "spring" | "ink" | "desk" | "lamp";
  /** True while this artifact is receiving new data. */
  streaming?: boolean;
  onAction?: (action: OpenUIAction) => void;
  className?: string;
  urlTransform?: MarkdownProps["urlTransform"];
}

type RendererNodeTypesMatchSchema =
  Exclude<OpenUIComponentNode["type"], (typeof OPENUI_NODE_TYPES)[number]> extends never
    ? Exclude<(typeof OPENUI_NODE_TYPES)[number], OpenUIComponentNode["type"]> extends never
      ? true
      : never
    : never;
const rendererNodeTypesMatchSchema: RendererNodeTypesMatchSchema = true;
void rendererNodeTypesMatchSchema;

const GAP_STYLES = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-6",
} as const;

const GRID_STYLES = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-3",
  4: "grid-cols-1 md:grid-cols-2 xl:grid-cols-4",
} as const;

const ALIGN_STYLES = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
} as const;

function formatValue(value: ReactNode | OpenUIPrimitive) {
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return value;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

const pressFeedback = "motion-safe:transition-[scale,background-color,box-shadow] motion-safe:duration-[140ms] motion-safe:active:scale-[.96]";

function renderActions(actions: OpenUIAction[], onAction?: (action: OpenUIAction) => void) {
  if (actions.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {actions.map((action) => (
        <Button
          key={action.id}
          type="button"
          size="lg"
          className={pressFeedback}
          variant={action.tone ?? "outline"}
          disabled={action.disabled}
          onClick={() => {
            action.onPress?.();
            onAction?.(action);
          }}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}

type ArtifactAction = OpenUIArtifactRendererProps["onAction"];

function ArtifactForm({ node, onAction }: { node: OpenUIFormNode; onAction?: ArtifactAction }) {
  const [errors, setErrors] = useState<Map<string, string>>(() => new Map());
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const controls = Array.from(event.currentTarget.querySelectorAll("input"));
    const next = new Map<string, string>();
    for (const input of controls) {
      if (!input.validity.valid) next.set(input.name, input.validationMessage);
      else if (input.required && !input.value.trim()) next.set(input.name, "Enter an answer.");
    }
    setErrors(next);
    if (next.size) {
      controls.find((control) => next.has(control.name))?.focus();
      return;
    }
    onAction?.({ ...node.action, answers: Object.fromEntries(controls.map((input) => [input.name, input.value])) });
  }
  return <form noValidate onSubmit={submit} className="grid gap-5">
    {node.fields.map((field) => <Input key={field.name} name={field.name}
      label={field.optional ? field.label + " (optional)" : field.label} type={field.kind ?? "text"}
      size="lg" defaultValue={field.initial} required={!field.optional} placeholder={field.placeholder}
      min={field.min} max={field.max} step={field.kind === "number" ? "any" : undefined}
      error={errors.get(field.name)}
      onChange={() => { if (errors.has(field.name)) setErrors((previous) => {
        const next = new Map(previous);
        next.delete(field.name);
        return next;
      }); }} />)}
    <div><Button type="submit" size="lg" className={pressFeedback} disabled={!onAction}>{node.action.label}</Button>
      {!onAction && <p className="mt-2 text-sm text-muted-foreground">Answers can only be returned in an interactive view.</p>}
    </div>
  </form>;
}

const appearanceClasses = {
  spring: "[--artifact-plate:var(--chat-field)]",
  ink: "[--chat-panel:var(--ink-work-plate)] [--chat-field:var(--ink-work-field)]",
  desk: "[--chat-panel:var(--desk-console)] [--chat-field:var(--desk-switch)]",
  lamp: "[--chat-panel:var(--lamp-work-plate)] [--chat-field:var(--lamp-work-field)]",
} as const;

function workMark(nodes: OpenUIComponentNode[] | undefined): OpenUICardNode["mark"] {
  for (const child of nodes ?? []) {
    if (child.type === "form") return "keyboard";
    if (child.type === "chart") return "clock";
    if (child.type === "stat" || child.type === "key_value" || child.type === "table") return "cabinet";
    if ((child.type === "stack" || child.type === "grid") && Array.isArray(child.children)) {
      const nested = workMark(child.children);
      if (nested) return nested;
    }
  }
}

export function ArtifactCard({ node, onAction, children }: {
  node: OpenUICardNode; onAction?: ArtifactAction; children?: ReactNode;
}) {
  const mark = node.mark ?? (node.title ? workMark(asArray(node.children)) : undefined);
  const header = node.title || node.description || node.eyebrow || node.badge || mark;
  return <Card data-artifact-card="" className="min-w-0 overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--artifact-plate,var(--chat-panel))] text-[var(--chat-ink)] shadow-[var(--edge-highlight),var(--chat-shadow)]">
    {header && <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 px-5 pt-5 pb-0 sm:gap-6 sm:px-7 sm:pt-6">
      <div className="min-w-0 space-y-2 break-words">
        {node.title && <CardTitle className="text-[length:var(--font-size-2xl,24px)] leading-[1.25] font-[650] tracking-[-.02em] text-inherit">{node.title}</CardTitle>}
        {node.eyebrow && <p className="text-sm text-[var(--chat-muted)]">{node.eyebrow}</p>}
        {node.description && <CardDescription className="line-clamp-none text-[length:var(--type-secondary,15px)] leading-[1.46667] text-[var(--chat-secondary)]">{node.description}</CardDescription>}
        {node.badge && <Badge variant={node.badge.tone ?? "outline"}>{node.badge.label}</Badge>}
      </div>
      {mark && <span aria-hidden="true" className="relative inline-grid shrink-0 place-items-center [[data-artifact-look=lamp]:focus-within_&]:drop-shadow-[0_0_12px_var(--lamp-working-light)] [[data-artifact-look=lamp][aria-busy=true]_&]:drop-shadow-[0_0_12px_var(--lamp-working-light)]">
        <Sprite name={mark} size={96} className="max-sm:max-w-16 max-sm:max-h-16" />
        <svg viewBox="0 0 16 16" className="absolute right-0 bottom-0 hidden size-[14px] text-[var(--ink-work-line)] motion-safe:animate-[spin_1.4s_linear_infinite] [[data-artifact-look=ink][aria-busy=true]_&]:block">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" opacity=".28" />
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray="30 70" strokeLinecap="round" />
        </svg>
      </span>}
    </CardHeader>}
    <CardContent className="grid min-w-0 gap-5 p-5 sm:p-7 [&:not(:first-child)]:pt-5">
      {children}
      {renderActions(asArray<OpenUIAction>(node.actions), onAction)}
    </CardContent>
  </Card>;
}

type Leaf = Exclude<OpenUIComponentNode, OpenUICardNode | OpenUIGridNode | OpenUIStackNode>;
export function ArtifactLeaf({ node, onAction, urlTransform }: {
  node: Leaf; onAction?: ArtifactAction; urlTransform?: MarkdownProps["urlTransform"];
}): ReactNode {
  switch (node.type) {
    case "chart": {
      const time = new Intl.DateTimeFormat("en", node.timeScale === "time"
        ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" }
        : { month: "short", day: "numeric", timeZone: "UTC" });
      return <figure className="m-0 min-w-0 rounded-[14px] bg-[var(--chat-field)] p-3 sm:p-4">
        <figcaption className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 px-1">
          <strong className="text-base font-semibold">{node.title}</strong>
          <span className="text-sm text-[var(--chat-muted)]">{node.unit}{node.timeScale === "time" && " · UTC"}</span>
        </figcaption>
        <MetricChart title={node.title} unit={node.unit} decimals={node.decimals} points={node.points} formatTime={(at) => time.format(at)} />
      </figure>;
    }
    case "form":
      return <ArtifactForm node={node} onAction={onAction} />;
    case "sources":
      return <div className="min-w-0 divide-y divide-border border-y border-border">{node.items.map((source, i) =>
        <details key={source.title + i} className="group">
          <summary className={cn("flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-sm py-2 text-[length:var(--type-secondary,15px)] hover:bg-[var(--state-hover)] [&::-webkit-details-marker]:hidden", focusRing)}>
            <FileText aria-hidden="true" className="size-5 shrink-0 text-[var(--chat-muted)]" />
            <span className="min-w-0 flex-1 font-medium">{source.title}
              {source.detail && <small className="block text-sm font-normal text-[var(--chat-muted)]">{source.detail}</small>}
            </span>
            <ChevronDown aria-hidden="true" className="me-1 size-4 shrink-0 group-open:rotate-180" />
          </summary>
          <p className="mb-3 rounded-lg bg-[var(--chat-field)] p-4 text-[length:var(--type-secondary,15px)] leading-6 whitespace-pre-wrap break-words tabular-nums [[data-artifact-look=desk]_&]:bg-[var(--work-slip)] [[data-artifact-look=desk]_&]:text-[var(--work-slip-ink)] [[data-artifact-look=desk]_&]:shadow-[inset_0_0_0_1px_var(--work-slip-edge),var(--shadow-overlay)]">{source.content}</p>
        </details>)}</div>;
    case "heading": {
      const level = node.level ?? 2;
      const HeadingTag = `h${level}` as const;

      return (
        <div className="space-y-1">
          <HeadingTag
            className={cn(
              "font-semibold tracking-tight text-foreground",
              level === 1 && "text-2xl",
              level === 2 && "text-xl",
              level === 3 && "text-lg",
              level === 4 && "text-base",
            )}
          >
            {node.text}
          </HeadingTag>
          {node.kicker && <p className="text-sm text-muted-foreground">{node.kicker}</p>}
          {node.meta && <p className="text-sm text-muted-foreground">{node.meta}</p>}
        </div>
      );
    }

    case "text":
      return (
        <p
          className={cn(
            "text-[length:var(--type-secondary,15px)] leading-[1.46667] text-[var(--chat-ink)]",
            node.tone === "muted" && "text-muted-foreground",
            node.tone === "success" && "text-[var(--surface-success-text)]",
            node.tone === "warning" && "text-[var(--surface-warning-text)]",
            node.tone === "error" && "text-[var(--surface-danger-text)]",
            node.mono && "font-mono",
          )}
        >
          {node.text}
        </p>
      );

    case "badge":
      return <Badge variant={node.tone ?? "outline"}>{node.label}</Badge>;

    case "stat":
      return (
        <div className="rounded-[14px] bg-[var(--chat-field)] px-4 py-3">
            <div className="text-sm text-[var(--chat-muted)]">
              {node.label}
            </div>
            <div key={node.value} className="my-1 text-[length:calc(28px*var(--sheet-type,1))] leading-8 font-bold tracking-[-.02em] tabular-nums motion-safe:animate-[tangle-breathe_var(--motion-stream)_1]">
              {node.value}
            </div>
            {node.change && (
              <div
                className={cn(
                  "text-sm",
                  node.tone === "success" && "text-[var(--surface-success-text)]",
                  node.tone === "warning" && "text-[var(--surface-warning-text)]",
                  node.tone === "error" && "text-[var(--surface-danger-text)]",
                  node.tone === "info" && "text-[var(--surface-info-text)]",
                  !node.tone || node.tone === "default" ? "text-muted-foreground" : undefined,
                )}
              >
                {node.change}
              </div>
            )}
        </div>
      );

    case "key_value":
      if (asArray(node.items).length === 0) {
        return null;
      }
      return (
        <dl className="divide-y divide-border border-y border-border">
          {asArray<OpenUIKeyValueNode["items"][number]>(node.items).map((item, index) => (
            <div
              key={item.id ?? `${item.label}-${index}`}
              className="flex min-h-11 items-baseline justify-between gap-4 py-3 break-words"
            >
              <dt className="text-[length:var(--type-secondary,15px)] text-[var(--chat-muted)]">
                {item.label}
              </dt>
              <dd
                className={cn(
                  "min-w-0 text-right text-[length:var(--type-secondary,15px)] font-medium tabular-nums",
                  item.tone === "muted" && "text-muted-foreground",
                )}
              >
                {formatValue(item.value)}
              </dd>
            </div>
          ))}
        </dl>
      );

    case "code":
      return (
        <div className="space-y-2">
          {node.title && (
            <div className="text-xs text-muted-foreground">
              {node.title}
            </div>
          )}
          <CodeBlock
            code={node.code}
            language={node.language}
            showLineNumbers={node.showLineNumbers}
            className="border-border bg-background"
          />
        </div>
      );

    case "markdown":
      return (
        <Markdown className="max-w-prose" urlTransform={urlTransform}>
          {node.content}
        </Markdown>
      );

    case "table":
      if (asArray(node.columns).length === 0) {
        return null;
      }
      return (
        <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                {asArray<OpenUITableNode["columns"][number]>(node.columns).map((column) => (
                  <TableHead
                    key={column.key}
                    className={cn(
                      "h-10 text-xs text-muted-foreground",
                      column.align === "right" && "text-right",
                    )}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {asArray<OpenUITableNode["rows"][number]>(node.rows).map((row, rowIndex) => (
                <TableRow key={rowIndex} className="border-border">
                  {asArray<OpenUITableNode["columns"][number]>(node.columns).map((column) => (
                    <TableCell
                      key={column.key}
                      className={cn(
                        "py-3 text-sm text-foreground",
                        column.align === "right" && "text-right tabular-nums",
                      )}
                    >
                      {formatValue(Object.prototype.hasOwnProperty.call(row, column.key) ? row[column.key] : undefined)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {node.caption && (
            <div className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
              {node.caption}
            </div>
          )}
        </div>
      );

    case "actions":
      return renderActions(asArray<OpenUIAction>(node.actions), onAction);

    case "separator":
      return (
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          {node.label && (
            <span className="text-xs text-muted-foreground">
              {node.label}
            </span>
          )}
          <div className="h-px flex-1 bg-border" />
        </div>
      );

  }
}

function renderNode(node: OpenUIComponentNode, onAction?: ArtifactAction, urlTransform?: MarkdownProps["urlTransform"]): ReactNode {
  switch (node.type) {
    case "stack":
      if (asArray(node.children).length === 0) {
        return null;
      }
      return (
        <div
          className={cn(
            "flex",
            node.direction === "row" ? "flex-row" : "flex-col",
            GAP_STYLES[node.gap ?? "md"],
            ALIGN_STYLES[node.align ?? "stretch"],
            node.wrap && "flex-wrap",
          )}
        >
          {asArray<OpenUIComponentNode>(node.children).map((child, index) => (
            <Fragment key={child.id ?? `${child.type}-${index}`}>
              {renderNode(child, onAction, urlTransform)}
            </Fragment>
          ))}
        </div>
      );

    case "grid":
      if (asArray(node.children).length === 0) {
        return null;
      }
      return (
        <div className={cn("grid", GRID_STYLES[node.columns ?? 2], GAP_STYLES[node.gap ?? "md"])}>
          {asArray<OpenUIComponentNode>(node.children).map((child, index) => (
            <Fragment key={child.id ?? `${child.type}-${index}`}>
              {renderNode(child, onAction, urlTransform)}
            </Fragment>
          ))}
        </div>
      );

    case "card":
      return <ArtifactCard node={node} onAction={onAction}>
        {asArray<OpenUIComponentNode>(node.children).map((child, index) =>
          <Fragment key={child.id ?? `${child.type}-${index}`}>{renderNode(child, onAction, urlTransform)}</Fragment>)}
      </ArtifactCard>;
    default:
      return <ArtifactLeaf node={node} onAction={onAction} urlTransform={urlTransform} />;
  }
}

/**
 * OpenUIArtifactRenderer — contained renderer for OpenUI-like structured
 * artifact payloads using sandbox-ui primitives and theme tokens. This is an
 * extension surface for generated inspectors/results, not a replacement for
 * the sandbox shell.
 */
export function OpenUIArtifactRenderer({
  schema,
  appearance = "spring",
  streaming = false,
  onAction,
  className,
  urlTransform,
}: OpenUIArtifactRendererProps) {
  const issue = findUnsupportedOpenUINode(schema);
  if (issue) {
    return (
      <div role="alert" className={cn("rounded-[16px] bg-[var(--chat-panel)] p-5 text-[length:var(--type-secondary,15px)] text-[var(--chat-ink)] shadow-[var(--chat-shadow)]", className)}>
        Cannot display this saved view. {issue.message} Path: {issue.path}.
      </div>
    );
  }
  const nodes = Array.isArray(schema) ? schema : [schema];

  if (nodes.length === 0) {
    return (
      <div
        className={cn(
          "flex min-h-[6rem] items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-border bg-card p-5 text-center",
          className,
        )}
      >
        <p className="text-[length:var(--type-secondary,15px)] text-[var(--chat-muted)]">No view was generated.</p>
      </div>
    );
  }

  return (
    <div data-artifact-look={appearance} aria-busy={streaming || undefined} className={cn("space-y-4", appearanceClasses[appearance], className)}>
      {nodes.map((node, index) => (
        <Fragment key={node.id ?? `${node.type}-${index}`}>
          {renderNode(node, onAction, urlTransform)}
        </Fragment>
      ))}
    </div>
  );
}
