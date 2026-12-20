import type { OpenUIComponentNode } from "./openui-artifact-renderer";
import type { ValidateFunction } from "ajv";
import { OPENUI_NODE_TYPES } from "./schema-data";
import * as validators from "./schema-compiled";

export { OPENUI_NODE_JSON_SCHEMA, OPENUI_NODE_TYPES } from "./schema-data";
export type { OpenUIComponentNode } from "./openui-artifact-renderer";

export interface OpenUISchemaIssue {
  path: string;
  message: string;
}

type OpenUISchemaCheck =
  | { ok: true }
  | { ok: false; issue: OpenUISchemaIssue };

export type OpenUISchemaValidation<T> =
  | { ok: true; value: T }
  | { ok: false; issue: OpenUISchemaIssue };

const nodeTypes: ReadonlySet<string> = new Set(OPENUI_NODE_TYPES);

/** Find an unsupported node at any depth before the renderer can omit it. */
export function findUnsupportedOpenUINode(value: unknown): OpenUISchemaIssue | null {
  const seen = new WeakSet<object>();
  let count = 0;

  function visit(candidate: unknown, path: string, depth: number): OpenUISchemaIssue | null {
    if (depth > 32 || ++count > 1000) {
      return { path, message: "OpenUI exceeds the 32-level or 1000-node limit." };
    }
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      return { path, message: "Expected an OpenUI node object." };
    }
    if (seen.has(candidate)) return { path, message: "OpenUI nodes must not contain cycles." };
    seen.add(candidate);
    const record = candidate as Record<string, unknown>;
    if (typeof record.type !== "string" || !nodeTypes.has(record.type)) {
      return { path, message: `Unsupported OpenUI node type: ${String(record.type)}.` };
    }
    if (record.type === "chart" || record.type === "sources" || record.type === "form") {
      const result = validateNode(record, path, depth);
      return result.ok ? null : result.issue;
    }
    if (record.type === "stack" || record.type === "grid" || record.type === "card") {
      // The model-facing schema cannot express this minimum without a required
      // recursive loop (see schema-data.ts), so the gate enforces it here.
      if (Array.isArray(record.children) && record.children.length === 0) {
        return { path: `${path}.children`, message: "OpenUI containers need at least one child." };
      }
      if (Array.isArray(record.children)) {
        for (const [index, child] of record.children.entries()) {
          const issue = visit(child, `${path}.children[${index}]`, depth + 1);
          if (issue) return issue;
        }
      }
    }
    if (record.type === "card" && record.badge !== undefined) {
      return visit(record.badge, `${path}.badge`, depth + 1);
    }
    return null;
  }

  if (Array.isArray(value)) {
    for (const [index, candidate] of value.entries()) {
      const issue = visit(candidate, `$[${index}]`, 0);
      if (issue) return issue;
    }
    return null;
  }
  return visit(value, "$", 0);
}

/** Validate one model-authored JSON node before a product persists or spends on it. */
export function validateOpenUIJsonNode(value: unknown): OpenUISchemaValidation<OpenUIComponentNode> {
  if (Array.isArray(value)) {
    return { ok: false, issue: { path: "$", message: "Expected one OpenUI node object; use validateOpenUIJsonArtifact for arrays." } };
  }
  const unsupported = findUnsupportedOpenUINode(value);
  if (unsupported) return { ok: false, issue: unsupported };
  const result = validateNode(value as Record<string, unknown>, "$", 0);
  return result.ok ? { ok: true, value: value as OpenUIComponentNode } : result;
}

/** Validate the renderer's single-node or nonempty node-array artifact shape. */
export function validateOpenUIJsonArtifact(value: unknown): OpenUISchemaValidation<OpenUIComponentNode | OpenUIComponentNode[]> {
  if (!Array.isArray(value)) return validateOpenUIJsonNode(value);
  if (value.length === 0) {
    return { ok: false, issue: { path: "$", message: "An OpenUI artifact needs at least one node." } };
  }
  const unsupported = findUnsupportedOpenUINode(value);
  if (unsupported) return { ok: false, issue: unsupported };
  for (const [index, node] of value.entries()) {
    const result = validateOpenUIJsonNode(node);
    if (!result.ok) {
      return {
        ok: false,
        issue: { ...result.issue, path: `$[${index}]${result.issue.path.slice(1)}` },
      };
    }
  }
  return { ok: true, value: value as OpenUIComponentNode[] };
}

function validateNode(record: Record<string, unknown>, path: string, depth: number): OpenUISchemaCheck {
  if (depth > 32) return { ok: false, issue: { path, message: "OpenUI exceeds the 32-level limit." } };
  if (record.type === "stack" || record.type === "grid" || record.type === "card") {
    if (Array.isArray(record.children)) {
      for (const [index, child] of record.children.entries()) {
        const result = validateNode(child as Record<string, unknown>, `${path}.children[${index}]`, depth + 1);
        if (!result.ok) return result;
      }
    }
  }
  if (record.type === "card" && record.badge && typeof record.badge === "object") {
    const result = validateNode(record.badge as Record<string, unknown>, `${path}.badge`, depth + 1);
    if (!result.ok) return result;
  }

  const validator = validators[record.type as (typeof OPENUI_NODE_TYPES)[number]] as ValidateFunction;
  if (!validator(record)) {
    const error = validator.errors?.[0];
    const field = error?.keyword === "required"
      ? String(error.params.missingProperty)
      : error?.keyword === "additionalProperties"
        ? String(error.params.additionalProperty)
        : null;
    const suffix = `${error?.instancePath ?? ""}${field ? `/${field}` : ""}`
      .replaceAll(/\/(\d+)/g, "[$1]")
      .replaceAll("/", ".");
    return { ok: false, issue: { path: `${path}${suffix}`, message: error?.message ?? "Invalid OpenUI node." } };
  }
  if (record.type === "form") {
    const names = new Set<string>();
    const fields = record.fields as Array<{ name: string; min?: number; max?: number }>;
    for (const [index, field] of fields.entries()) {
      if (names.has(field.name)) return {
        ok: false, issue: { path: `${path}.fields[${index}].name`, message: "Each answer needs its own field name." },
      };
      if (field.min !== undefined && field.max !== undefined && field.min > field.max) return {
        ok: false, issue: { path: `${path}.fields[${index}].max`, message: "The maximum is below the minimum." },
      };
      names.add(field.name);
    }
  }
  if (record.type === "table") {
    const columns = new Set((record.columns as Array<{ key: string }>).map((column) => column.key));
    for (const [index, row] of (record.rows as Array<Record<string, unknown>>).entries()) {
      for (const key of Object.keys(row)) {
        if (!columns.has(key)) {
          return { ok: false, issue: { path: `${path}.rows[${index}].${key}`, message: `Table cell ${key} has no displayed column.` } };
        }
      }
    }
  }
  return { ok: true };
}

/** Read legacy tool envelopes, JSON text, or a direct node using the model's catalog. */
export function extractOpenUISchema(output: unknown, streaming = false): OpenUIComponentNode[] | null {
  const seen = new WeakSet<object>();

  function isNode(value: unknown): value is OpenUIComponentNode {
    return typeof value === "object" && value !== null && "type" in value
      && typeof value.type === "string" && nodeTypes.has(value.type);
  }

  function unwrap(value: unknown, depth: number): OpenUIComponentNode[] | null {
    if (depth > 32) return null;
    if (typeof value === "string") {
      try {
        return unwrap(JSON.parse(value), depth + 1);
      } catch {
        return null;
      }
    }
    if (!value || typeof value !== "object" || seen.has(value)) return null;
    seen.add(value);
    if (isNode(value)) return [value];
    if (Array.isArray(value)) return value.length && value.every(isNode) ? value : null;

    for (const key of ["openui", "schema", "ui"] as const) {
      if (!Object.hasOwn(value, key)) continue;
      const nodes = unwrap((value as Record<string, unknown>)[key], depth + 1);
      if (nodes) return nodes;
    }
    return null;
  }

  const nodes = unwrap(output, 0);
  // A running tool may be partway through a required field. Wait for a complete
  // snapshot. Completed typed inputs still support React cells and callbacks.
  return streaming && nodes && !validateOpenUIJsonArtifact(nodes).ok ? null : nodes;
}

/**
 * Decode newline-delimited complete artifact snapshots as soon as each arrives.
 * Keep node IDs stable across frames. Breaking the loop releases the upstream
 * iterator. The host can keep the last valid frame if a later record fails.
 */
export async function* readOpenUIStream(chunks: AsyncIterable<string>) {
  let pending = "";
  let line = 0;
  function decode(record: string) {
    let value: unknown;
    try {
      value = JSON.parse(record);
    } catch {
      throw new Error(`Invalid JSON on line ${line}.`);
    }
    const result = validateOpenUIJsonArtifact(value);
    if (!result.ok) throw new Error(`Line ${line}, ${result.issue.path}: ${result.issue.message}`);
    return result.value;
  }
  for await (const chunk of chunks) {
    const pieces = chunk.split("\n");
    for (const [index, piece] of pieces.entries()) {
      if (pending.length + piece.length > 1024 * 1024) throw new Error(`Line ${line + 1} exceeds the snapshot size limit.`);
      pending += piece;
      if (index === pieces.length - 1) break;
      line++;
      if (pending.trim()) yield decode(pending);
      pending = "";
    }
  }
  if (pending.trim()) {
    line++;
    yield decode(pending);
  }
}
