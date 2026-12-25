import type { OpenBytes } from "./source";

const CHUNK = 1 << 20;
const NEWLINE = 10;
/** Lines longer than this are cut on the screen. Copying and downloading give the whole line. */
export const LONGEST_LINE = 20_000;

export interface TextHit { line: number; at: number; column: number }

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
  async lines(line: number, many: number): Promise<{ from: number; exact: boolean; rows: string[] }> {
    const start = await this.offsetOf(line);
    const rows: string[] = [], decoder = new TextDecoder();
    let at = start.at, rest: Uint8Array | undefined;
    while (rows.length < many && at < this.file.size) {
      const bytes = await this.file.read(at, at + 65536);
      at += bytes.length;
      let from = 0;
      for (let found = bytes.indexOf(NEWLINE); found >= 0 && rows.length < many; found = bytes.indexOf(NEWLINE, from)) {
        rows.push(cut(decoder, rest, bytes.subarray(from, found)));
        rest = undefined;
        from = found + 1;
      }
      if (rows.length < many && from < bytes.length) rest = rest && rest.length > LONGEST_LINE * 4 ? rest : join(rest, bytes.subarray(from));
    }
    if (rows.length < many && at >= this.file.size) rows.push(rest ? cut(decoder, undefined, rest) : "");
    return { from: start.line, exact: start.exact, rows };
  }

  /** Every place the words stand, in order, without holding the file. */
  async search(words: string, signal: AbortSignal, tell: (hits: TextHit[], readTo: number) => void) {
    const needle = words.toLowerCase();
    if (!needle) return;
    const overlap = new TextEncoder().encode(needle).length + 4;
    let line = 0, counted = 0, carry = new Uint8Array(), found: TextHit[] = [], last = 0;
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
        }
        found.push({ line, at: base + hit, column: hit - (bytes.lastIndexOf(NEWLINE, hit - 1) + 1) });
      }
      for (let next = bytes.indexOf(NEWLINE, counted); next >= 0 && next < end; next = bytes.indexOf(NEWLINE, counted)) { line++; counted = next + 1; }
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

const latinDecoder = new TextDecoder("latin1");
const latin = (bytes: Uint8Array) => latinDecoder.decode(bytes);

function join(a: Uint8Array | undefined, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array((a?.length ?? 0) + b.length);
  if (a) out.set(a);
  out.set(b, a?.length ?? 0);
  return out;
}

function cut(decoder: TextDecoder, before: Uint8Array | undefined, bytes: Uint8Array): string {
  const line = before ? join(before, bytes) : bytes;
  const text = decoder.decode(line.length > LONGEST_LINE * 4 ? line.subarray(0, LONGEST_LINE * 4) : line);
  const end = text.endsWith("\r") ? -1 : undefined;
  return text.length > LONGEST_LINE ? text.slice(0, LONGEST_LINE) : end ? text.slice(0, end) : text;
}
