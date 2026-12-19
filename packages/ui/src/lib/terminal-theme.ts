import { terminalPalette } from "@tangle-network/brand";

/** The one xterm theme for every Tangle terminal: Brand's --terminal-* roles, resolved, because xterm paints a canvas and
 * cannot read CSS variables. Pass it as `theme` to TerminalReplay or to a live xterm. The cursor takes the ground, so a
 * replay shows no cursor block; a live terminal that wants one passes its own `cursor`. */
const { selection, ...colors } = terminalPalette;
export const terminalTheme = { ...colors, selectionBackground: selection } as const;
