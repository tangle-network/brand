import type { OpenBytes } from "./source";

const CHUNK = 1 << 20;
const NEWLINE = 10;
/** The page shows this much of a line at a time, in every reader. Finding, copying and downloading always work on the whole line. */
export const LINE_PART = 16_384;
/** For any code or diff renderer. A longer line gets a button that opens all of it, and keeps one colour: colouring one very long line stops the page for minutes. */
export const longLineOptions = { tokenizeMaxLineLength: LINE_PART } as const;
/** The `lang` for a code or diff renderer: plain when much of the text stands on long lines, as in minified code, because a screen of those takes seconds to colour. */
export function longLineLanguage(...texts: string[]): "text" | undefined {
  for (const text of texts) {
    let long = 0;
    for (let at = 0; at < text.length;) {
      const next = text.indexOf("\n", at), end = next < 0 ? text.length : next;
      if (end - at > 1000 && (long += end - at) > 100_000) return "text";
      at = end + 1;
    }
  }
  return undefined;
}

/** Where some words stand. Both numbers are bytes: from the start of the file and of the line. */
export interface TextHit { line: number; at: number; column: number }
/** A line, or as much of a long one as the page shows. `at` is the byte the line starts at, `from` how far into it the text begins. */
export interface TextRow { text: string; at: number; from: number; to: number; more: boolean }

/** Lets the page draw and answer the keyboard between slices of a long read. */
const breathe = () => new Promise<void>(done => {
  if (typeof MessageChannel === "undefined") { setTimeout(done); return; }
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => { port1.close(); done(); };
  port2.postMessage(0);
});

function countNewlines(bytes: Uint8Array): number {
  let count = 0;
  for (let at = bytes.indexOf(NEWLINE); at >= 0; at = bytes.indexOf(NEWLINE, at + 1)) count++;
  return count;
}

/**
 * Line numbers for a file that is never held whole. One number is kept per megabyte, so a gigabyte needs a thousand.
 * Until a part is counted its lines are placed by proportion, and `exact` says which is which.
 */
export class LineIndex {
  /** Newlines before each chunk. `before[n]` is known once chunks 0..n-1 are counted. */
  private before = [0];
  private chunks: number;
  constructor(readonly file: OpenBytes) { this.chunks = Math.ceil(file.size / CHUNK); }

  get done() { return this.before.length > this.chunks; }
  get readTo() { return Math.min(this.file.size, (this.before.length - 1) * CHUNK); }
  /** Lines in the file, or a guess from the part counted so far. */
  get count() {
    const known = this.before.at(-1)!;
    if (this.done) return known + 1;
    return Math.max(1, Math.round(known / Math.max(1, this.readTo) * this.file.size));
  }

  /** Counts every line, telling `progress` as it goes. */
  async build(signal: AbortSignal, progress: () => void) {
    let last = 0;
    while (!this.done && !signal.aborted) {
      const at = (this.before.length - 1) * CHUNK;
      const bytes = await this.file.read(at, at + CHUNK);
      if (signal.aborted) return;
      this.tally(at, bytes);
      if (this.done || performance.now() - last > 200) { last = performance.now(); progress(); }
      await breathe();
    }
    progress();
  }
  /** Counts the next chunk, unless someone else has read it meanwhile. */
  private tally(at: number, bytes: Uint8Array) { if ((this.before.length - 1) * CHUNK === at) this.before.push(this.before.at(-1)! + countNewlines(bytes)); }

  /** The byte where a line starts. `line` counts from 0. */
  async offsetOf(line: number): Promise<{ at: number; line: number; exact: boolean }> {
    if (line <= 0) return { at: 0, line: 0, exact: true };
    const known = this.before.at(-1)!;
    if (line > known && !this.done) return this.near(Math.round(line / this.count * this.file.size), line);
    let low = 0, high = this.before.length - 1;
    while (low < high) { const mid = (low + high + 1) >> 1; if (this.before[mid]! < line) low = mid; else high = mid - 1; }
    let left = line - this.before[low]!, at = low * CHUNK;
    while (at < this.file.size) {
      const bytes = await this.file.read(at, at + CHUNK);
      for (let found = bytes.indexOf(NEWLINE); found >= 0; found = bytes.indexOf(NEWLINE, found + 1))
        if (--left === 0) return { at: at + found + 1, line, exact: true };
      at += CHUNK;
    }
    return { at: this.file.size, line: this.count - 1, exact: true };
  }

  /** The line that holds a byte, once the part before it is counted. */
  async lineAt(at: number): Promise<number | undefined> {
    const chunk = Math.floor(at / CHUNK);
    if (chunk >= this.before.length) return undefined;
    return this.before[chunk]! + countNewlines(await this.file.read(chunk * CHUNK, at));
  }

  private async near(at: number, line: number) {
    const from = Math.max(0, Math.min(at, this.file.size - 1) - 65536);
    const bytes = await this.file.read(from, Math.min(this.file.size, at));
    const found = bytes.lastIndexOf(NEWLINE);
    return { at: found < 0 ? from : from + found + 1, line, exact: false };
  }

  /** Text of `many` lines from `line` on. */
  async lines(line: number, many: number): Promise<{ from: number; exact: boolean; rows: TextRow[] }> {
    const start = await this.offsetOf(line);
    const rows: TextRow[] = [];
    let at = start.at, begun = start.at, rest: Uint8Array | undefined;
    while (rows.length < many && at < this.file.size) {
      const bytes = await this.file.read(at, at + 65536);
      at += bytes.length;
      let from = 0;
      for (let found = bytes.indexOf(NEWLINE); found >= 0 && rows.length < many; found = bytes.indexOf(NEWLINE, from)) {
        rows.push(shown(join(rest, bytes.subarray(from, found)), begun));
        rest = undefined;
        from = found + 1;
        begun = at - bytes.length + from;
      }
      if (rows.length === many || from === bytes.length) continue;
      if (!rest || rest.length <= LINE_PART) rest = join(rest, bytes.subarray(from));
      // The rest of a line that is already long enough to show is not read, once the count says where the next one starts.
      if (rest.length > LINE_PART && start.exact && this.done) {
        const next = await this.offsetOf(start.line + rows.length + 1);
        if (next.at < this.file.size) { rows.push(shown(rest, begun)); rest = undefined; at = begun = next.at; } else at = this.file.size;
      }
    }
    if (rows.length < many && at >= this.file.size) rows.push(shown(rest ?? new Uint8Array(), begun));
    return { from: start.line, exact: start.exact, rows };
  }

  /** Another part of a long line. */
  async part(row: TextRow, from: number): Promise<TextRow> {
    const start = Math.max(0, from), bytes = await this.file.read(row.at + start, Math.min(this.file.size, row.at + start + LINE_PART + 4));
    const end = bytes.indexOf(NEWLINE), line = end < 0 ? bytes : bytes.subarray(0, end);
    let skip = 0;
    while (start > 0 && skip < 4 && (line[skip]! & 0xc0) === 0x80) skip++;
    return shown(line.subarray(skip), row.at, start + skip);
  }
  /** All of a line, however long. */
  async whole(row: TextRow): Promise<string> {
    const parts: Uint8Array[] = [];
    for (let at = row.at; at < this.file.size;) {
      const bytes = await this.file.read(at, at + CHUNK), end = bytes.indexOf(NEWLINE);
      parts.push(end < 0 ? bytes : bytes.subarray(0, end));
      if (end >= 0) break;
      at += bytes.length;
    }
    return (await new Blob(parts as BlobPart[]).text()).replace(/\r$/, "");
  }

  /** Every place the words stand, in order, without holding the file. */
  async search(words: string, signal: AbortSignal, tell: (hits: TextHit[], readTo: number) => void) {
    const needle = words.toLowerCase();
    if (!needle) return;
    const overlap = new TextEncoder().encode(needle).length + 4;
    let line = 0, start = 0, counted = 0, carry = new Uint8Array(), found: TextHit[] = [], last = 0;
    for (let at = 0; at < this.file.size && !signal.aborted; at += CHUNK) {
      const fresh = await this.file.read(at, at + CHUNK), bytes = join(carry, fresh), base = at - carry.length;
      if (signal.aborted) return;
      // A search must not overtake the count, or it could not go to what it finds.
      this.tally(at, fresh);
      // One character per byte keeps positions exact; words outside ASCII are looked for as the bytes they are stored as.
      const hay = latin(bytes).toLowerCase(), look = /^[\x00-\x7f]*$/.test(needle) ? needle : latin(new TextEncoder().encode(words));
      const body = look === needle ? hay : latin(bytes), end = bytes.length - (at + CHUNK < this.file.size ? overlap : 0);
      for (let hit = body.indexOf(look); hit >= 0; hit = body.indexOf(look, hit + look.length)) {
        if (hit >= end) break;
        while (true) {
          const next = bytes.indexOf(NEWLINE, counted);
          if (next < 0 || next >= hit) break;
          line++;
          counted = next + 1;
          start = base + counted;
        }
        found.push({ line, at: base + hit, column: base + hit - start });
      }
      for (let next = bytes.indexOf(NEWLINE, counted); next >= 0 && next < end; next = bytes.indexOf(NEWLINE, counted)) { line++; counted = next + 1; start = base + counted; }
      carry = bytes.slice(end);
      counted = Math.max(0, counted - end);
      if (performance.now() - last > 120 || at + CHUNK >= this.file.size) {
        last = performance.now();
        tell(found, Math.min(this.file.size, at + CHUNK));
        found = [];
        await breathe();
      }
    }
  }
}

const decoder = new TextDecoder();
const latinDecoder = new TextDecoder("latin1");
const latin = (bytes: Uint8Array) => latinDecoder.decode(bytes);

function join(a: Uint8Array | undefined, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array((a?.length ?? 0) + b.length);
  if (a) out.set(a);
  out.set(b, a?.length ?? 0);
  return out;
}

/** A line's text, as much as the page shows, without half a letter at the end. */
function shown(bytes: Uint8Array, at: number, from = 0): TextRow {
  const more = bytes.length > LINE_PART;
  let end = more ? LINE_PART : bytes.length;
  while (more && end > LINE_PART - 4 && (bytes[end]! & 0xc0) === 0x80) end--;
  if (!more && bytes[end - 1] === 13) end--;
  return { text: decoder.decode(bytes.subarray(0, end)), at, from, to: from + end, more };
}
