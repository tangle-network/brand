/** Colours 16 and up, from 16, for a story terminal: a diff's added and removed lines (256-colour 22, 28, 52 and 88, which
 * agents draw behind white text) become a quiet tint, so a diff reads as text and never flashes solid green or red.
 * Unset entries keep xterm's own colours. */
export const DIFF_TINTS: string[] = Object.assign(new Array<string>(), { [22 - 16]: '#173a2b', [28 - 16]: '#1d4a33', [52 - 16]: '#3a1519', [88 - 16]: '#45191f' });
