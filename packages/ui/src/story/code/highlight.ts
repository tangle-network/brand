// A small highlighter for the TypeScript and Python programs a story shows: comments, strings, keywords, numbers and
// called names. It colours a line at a time, so a long program costs nothing to re-render as the run lights its lines.
export type CodeLanguage = 'typescript' | 'python';
export interface Token { kind: 'plain' | 'comment' | 'string' | 'keyword' | 'number' | 'call' | 'type'; text: string }

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  typescript: new Set(['import', 'from', 'export', 'const', 'let', 'var', 'await', 'async', 'new', 'try', 'finally', 'catch',
    'return', 'if', 'else', 'for', 'of', 'in', 'type', 'interface', 'as', 'function', 'true', 'false', 'null', 'undefined', 'throw']),
  python: new Set(['import', 'from', 'with', 'as', 'def', 'return', 'try', 'finally', 'except', 'if', 'else', 'elif', 'for',
    'in', 'lambda', 'True', 'False', 'None', 'await', 'async', 'raise', 'not', 'and', 'or']),
};

const PATTERN = {
  typescript: /(\/\/.*$)|(`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g,
  python: /(#.*$)|(f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*')|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_][\w]*)/g,
};

export function tokenize(line: string, language: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  const pattern = new RegExp(PATTERN[language].source, 'g');
  let at = 0;
  for (let match = pattern.exec(line); match; match = pattern.exec(line)) {
    if (match.index > at) tokens.push({ kind: 'plain', text: line.slice(at, match.index) });
    const [text, comment, string, number, word] = match;
    if (comment) tokens.push({ kind: 'comment', text });
    else if (string) tokens.push({ kind: 'string', text });
    else if (number) tokens.push({ kind: 'number', text });
    else if (word && KEYWORDS[language].has(word)) tokens.push({ kind: 'keyword', text });
    else if (word && /^[A-Z]/.test(word)) tokens.push({ kind: 'type', text });
    else if (word && line[pattern.lastIndex] === '(') tokens.push({ kind: 'call', text });
    else tokens.push({ kind: 'plain', text });
    at = pattern.lastIndex;
  }
  if (at < line.length) tokens.push({ kind: 'plain', text: line.slice(at) });
  return tokens;
}

/** 1-based numbers of the lines in `source` that do not appear in `base`, matched in order (a longest common subsequence). */
export function changedLines(source: string, base: string): number[] {
  const a = source.split('\n'), b = base.split('\n');
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const changed: number[] = [];
  let i = 0, j = 0;
  while (i < a.length) {
    if (j < b.length && a[i] === b[j]) { i++; j++; }
    else if (j < b.length && table[i][j + 1] >= table[i + 1][j]) j++;
    else { changed.push(i + 1); i++; }
  }
  return changed;
}
