"use client";

import * as React from "react";
import type { ControlSize } from "../lib/control-presentation";

interface FieldContextValue {
  id: string;
  size: ControlSize;
  labelId: string;
  messageId?: string;
  invalid?: boolean;
}

export const FieldContext = React.createContext<FieldContextValue | null>(null);

/** Keep an explicitly named secondary control independent of the main field. */
export function useFieldContext(id?: string) {
  const field = React.useContext(FieldContext);
  return id && id !== field?.id ? null : field;
}

/** Preserve caller order and avoid reading a hint twice when a caller already names it. */
export function descriptionIds(...ids: Array<string | undefined>) {
  return [...new Set(ids.join(" ").split(/\s+/).filter(Boolean))].join(" ") || undefined;
}
