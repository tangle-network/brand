export type LookName = "spring" | "ink" | "desk" | "lamp";
export type Mode = "light" | "dark";
export type Pair = string | [string, string];
export interface DesignSheet {
  extends?: LookName;
  color?: Partial<
    Record<
      | "page"
      | "rail"
      | "panel"
      | "raised"
      | "overlay"
      | "edge"
      | "current"
      | "text"
      | "secondary"
      | "muted"
      | "dim"
      | "brand"
      | "mark"
      | "accent"
      | "focus"
      | "success"
      | "warning"
      | "danger"
      | "working"
      | "cable"
      | "pulse",
      Pair
    >
  >;
  type?: { sans?: string; mono?: string; base?: number; ratio?: number; weight?: number };
  shape?: { radius?: number };
  space?: { density?: number };
  depth?: { step?: number; shadow?: number; highlight?: number };
  motion?: { speed?: number; spring?: number };
  finish?: Partial<Record<"lift" | "shadow", Pair>>;
}
export type Settings = { [K in keyof Required<DesignSheet>]: Required<NonNullable<DesignSheet[K]>> };
export interface CompiledSheet {
  dark: Record<string, string>;
  light: Record<string, string>;
  warnings: string[];
  metrics: Record<Mode, { body: number; mark: number; steps: number[] }>;
}
export const LOOKS: LookName[];
export const defaults: Omit<Settings, "extends" | "color" | "finish">;
export const ranges: Record<string, [number, number, number]>;
export function compileSheet(sheet?: DesignSheet): CompiledSheet;
export function sheetSettings(sheet: DesignSheet): Settings;
export function sheetStyles(sheet: CompiledSheet, selectors?: Record<Mode, string>): string;
