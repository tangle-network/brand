import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { terminalTheme } from "./terminal-theme";

const source = (file: string) => readFileSync(path.resolve(import.meta.dirname, file), "utf8");
const tokens = source("../../../brand/src/styles/tokens.css");

describe("one terminal palette", () => {
  it("is Brand's --terminal-* tokens, in xterm's keys", () => {
    const name = (key: string) => key === "selectionBackground" ? "selection" : key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    for (const [key, value] of Object.entries(terminalTheme)) expect(tokens, key).toContain(`--terminal-${name(key)}: ${value};`);
    expect(Object.keys(terminalTheme)).toHaveLength(21);
  });

  it("is what the terminal stage and the run timeline hand the replay, and no terminal declares its own colours", () => {
    for (const file of ["../story/run/terminal-stage.tsx", "../story/run/run-timeline.tsx"]) {
      expect(source(file), file).toMatch(/import \{ terminalTheme \} from '\.\.\/\.\.\/lib\/terminal-theme';/);
    }
    // The stage also softens ANSI diff backgrounds. All named colours still come from Brand.
    const stage = source("../story/run/terminal-stage.tsx");
    expect(stage).toMatch(/const STAGE_THEME = \{ \.\.\.terminalTheme, extendedAnsi: DIFF_TINTS \}/);
    expect(stage).toMatch(/<TerminalReplay[^>]*theme=\{STAGE_THEME\}/);
    expect(source("../story/run/run-timeline.tsx")).toMatch(/<TerminalReplay[^>]*theme=\{terminalTheme\}/);
    for (const file of ["../story/run/terminal-stage.tsx", "../story/run/run-timeline.tsx", "../marketing/terminal-replay.tsx"]) {
      expect(source(file), file).not.toMatch(/['"]#[0-9a-fA-F]{3,8}['"]/);
    }
  });
});
