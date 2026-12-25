import { said } from "./rows";
import type { OpenBytes } from "./source";

const NEWLINE = 10, QUOTE = 34;
/** One start is kept for every group of rows, so an index of a million rows is a few kilobytes. */
const GROUP = 64;
const LONGEST = 1 << 20;
/** A table with more columns than this is as wide as anyone can use, and looking for more only takes time. */
const WIDEST = 5000;

const trim = (text: string) => text.endsWith("\r\n") ? text.slice(0, -2) : text.endsWith("\n") ? text.slice(0, -1) : text;

/** Finds where each row starts. `record` is a table row, which can hold line breaks inside quotes. `object` is one line. */
class Rows {
  /** Byte where the first row of each group starts. */
  private marks = [0];
  count = 0;
  /** Everything before this byte is counted. */
  at = 0;
  done = false;
  constructor(private bytes: OpenBytes, readonly cut: "object" | "record") {}

  /** Starts of the rows in `data`, which begins at a row. Returns the first byte of a last row that may not be finished. */
  private split(data: Uint8Array, final: boolean, each: (start: number) => void): number {
    const end = data.length;
    let start = 0;
    while (start < end) {
      let next = 0;
      if (this.cut === "object") {
        next = data.indexOf(NEWLINE, start) + 1;
        if (!next || next - start > LONGEST) {
          if (end - start <= LONGEST) { if (!final) return start; next = end; }
          else {
            next = start + LONGEST;
            // Never cut a letter in two.
            while (next > start && (data[next]! & 0xc0) === 0x80) next--;
          }
        }
      } else {
        let quoted = false;
        for (let i = start; i < end; i++) {
          const byte = data[i];
          if (byte === QUOTE) quoted = !quoted;
          else if (byte === NEWLINE && (!quoted || i - start > LONGEST)) { next = i + 1; break; }
        }
        if (!next) { if (!final) return start; next = end; }
      }
      each(start);
      start = next;
    }
    return start;
  }

  /** Counts the next megabyte or so. */
  async advance() {
    const { size } = this.bytes;
    if (this.done) return;
    if (!size) { this.done = true; return; }
    const step = this.count ? 1 << 20 : 1 << 18;
    let to = Math.min(size, this.at + step), data = await this.bytes.read(this.at, to);
    for (;;) {
      const final = this.at + data.length >= size, base = this.at;
      const rest = this.split(data, final, start => {
        if (this.count % GROUP === 0) this.marks[this.count / GROUP] = base + start;
        this.count++;
      });
      this.at += rest;
      if (final) this.done = true;
      if (rest || final) return;
      // One row longer than the piece. Read on until it ends.
      to = Math.min(size, to + step);
      data = await this.bytes.read(this.at, to);
    }
  }

  private async open(index: number) {
    const from = this.marks[index]!, data = await this.bytes.read(from, this.marks[index + 1] ?? this.at), starts: number[] = [];
    this.split(data, true, start => starts.push(start));
    return { data, starts };
  }

  /** Rows `from` up to `to`, as text. */
  async read(from: number, to: number) {
    const rows: string[] = [], decoder = new TextDecoder();
    for (let index = Math.floor(from / GROUP); index * GROUP < Math.min(to, this.count); index++) {
      const { data, starts } = await this.open(index);
      starts.forEach((start, i) => { const row = index * GROUP + i; if (row >= from && row < to) rows.push(trim(decoder.decode(data.subarray(start, starts[i + 1] ?? data.length)))); });
    }
    return rows;
  }

  /** Rows around a byte that has not been counted yet, so a person can read the end of a long file at once. */
  async near(at: number, most: number) {
    const { size } = this.bytes, half = 128 << 10, rows: { text: string; at: number }[] = [], decoder = new TextDecoder();
    const from = Math.max(0, Math.min(at, size - half) - half), to = Math.min(size, Math.max(at, half) + half);
    const data = await this.bytes.read(from, to), first = from ? data.indexOf(NEWLINE) + 1 : 0, body = data.subarray(first), starts: number[] = [];
    const rest = this.split(body, to >= size, start => starts.push(start));
    starts.forEach((start, i) => {
      const end = starts[i + 1] ?? (to >= size ? body.length : rest);
      if (end > start) rows.push({ text: trim(decoder.decode(body.subarray(start, end))), at: from + first + start });
    });
    if (rows.length <= most) return rows;
    // Keep the rows on both sides of the byte that was asked for.
    const middle = to >= size && at >= size - half ? rows.length : rows.findIndex(row => row.at >= at);
    const start = Math.max(0, Math.min(rows.length - most, (middle < 0 ? rows.length : middle) - Math.floor(most / 2)));
    return rows.slice(start, start + most);
  }

  /** Which row holds this byte. */
  async rowAt(at: number) {
    let low = 0, high = this.marks.length - 1;
    while (low < high) { const middle = Math.ceil((low + high) / 2); if (this.marks[middle]! <= at) low = middle; else high = middle - 1; }
    const { starts } = await this.open(low), inside = at - this.marks[low]!;
    let row = 0;
    while (row + 1 < starts.length && starts[row + 1]! <= inside) row++;
    return low * GROUP + row;
  }

  /** Looks for any of `words` through the groups from `index`, up to a few megabytes at a time. `seen` says whether a row that holds them shows them. */
  async search(index: number, words: readonly string[], seen: (text: string) => boolean) {
    const rows: number[] = [], decoder = new TextDecoder();
    const holds = (data: Uint8Array) => { const text = decoder.decode(data), low = text.toLowerCase(); return words.some(word => low.includes(word)) ? text : undefined; };
    // The last group can still grow while the file is being counted.
    const limit = this.done ? this.marks.length : this.marks.length - 1;
    let next = index, bytes = 0;
    while (next < limit && bytes < 1 << 20) {
      const from = this.marks[next]!;
      let last = next;
      while (last + 1 < limit && this.marks[last + 1]! - from < 1 << 20) last++;
      const to = this.marks[last + 1] ?? this.at;
      if (to > from) {
        const data = await this.bytes.read(from, to);
        bytes += data.length;
        if (holds(data) !== undefined) for (let group = next; group <= last; group++) {
          const piece = data.subarray(this.marks[group]! - from, (this.marks[group + 1] ?? to) - from);
          if (holds(piece) === undefined) continue;
          const starts: number[] = [];
          this.split(piece, true, start => starts.push(start));
          starts.forEach((start, i) => { const text = holds(piece.subarray(start, starts[i + 1] ?? piece.length)); if (text !== undefined && seen(trim(text))) rows.push(group * GROUP + i); });
        }
      }
      next = last + 1;
    }
    return { rows, next };
  }
}

/** One table row. A quoted cell can hold the separator, a line break, or two quotes that stand for one. */
export function cellsOf(row: string, mark: string): string[] {
  const out: string[] = [];
  for (let at = 0; ;) {
    let text = "";
    if (row[at] === '"') {
      let from = at + 1;
      for (;;) {
        const quote = row.indexOf('"', from);
        if (quote < 0) { text += row.slice(from); at = row.length; break; }
        text += row.slice(from, quote);
        if (row[quote + 1] !== '"') { at = quote + 1; break; }
        text += '"';
        from = quote + 2;
      }
    }
    const next = row.indexOf(mark, at);
    out.push(text + row.slice(at, next < 0 ? undefined : next));
    if (next < 0) return out;
    at = next + 1;
  }
}

/** The ways a program writes these words inside a JSON string. Many write every letter past z as a number. */
function spelled(needle: string) {
  const quoted = JSON.stringify(needle).slice(1, -1);
  return [...new Set([needle, quoted, quoted.replace(/[\u0080-\uffff]/g, letter => `\\u${letter.charCodeAt(0).toString(16).padStart(4, "0")}`)])];
}

const fieldsOf = (text: string): Record<string, unknown> => {
  let value: unknown;
  // The digits as written. A browser that cannot hand them over rounds a very long number.
  try { value = JSON.parse(text, ((_key: string, value: unknown, token?: { source?: string }) => typeof value === "number" ? token?.source ?? value : value) as (key: string, value: unknown) => unknown); } catch { value = text; }
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : { value };
};

/** Rows and columns of a file of any length, read a screenful at a time. */
export class LongTable {
  /** A field first seen far down joins at the end. */
  columns: string[] = [];
  private known = new Set<string>();
  private rows: Rows;
  /** The first row names the columns. */
  private head: number;
  private constructor(private file: OpenBytes, private mark?: string) { this.rows = new Rows(file, mark ? "record" : "object"); this.head = mark ? 1 : 0; }

  /** `mark` stands between two cells. Without one, every line is a JSON value. */
  static async open(file: OpenBytes, mark?: string): Promise<LongTable> {
    const table = new LongTable(file, mark);
    await table.advance();
    if (mark) { const [head] = await table.rows.read(0, 1); table.columns = head === undefined ? [] : cellsOf(head.replace(/^\uFEFF/, ""), mark); }
    return table;
  }

  get count() { return Math.max(0, this.rows.count - this.head); }
  /** Bytes counted so far, and whether that is all of them. */
  get at() { return this.rows.at; }
  get done() { return this.rows.done; }

  async advance() {
    const from = this.rows.at;
    await this.rows.advance();
    if (this.mark || this.known.size >= WIDEST) return;
    const more: string[] = [];
    for (const line of new TextDecoder().decode(await this.file.read(from, this.rows.at)).split("\n")) {
      if (!line.trim()) continue;
      let value: unknown;
      try { value = JSON.parse(line); } catch { value = line; }
      for (const key in value && typeof value === "object" && !Array.isArray(value) ? value : { value }) if (!this.known.has(key) && this.known.size < WIDEST) { this.known.add(key); more.push(key); }
    }
    if (more.length) this.columns = [...this.columns, ...more];
  }

  split = (text: string): string[] => {
    if (this.mark) return cellsOf(text, this.mark);
    const value = fieldsOf(text);
    return this.columns.map(key => said(value[key]));
  };
  async read(from: number, to: number) { return (await this.rows.read(from + this.head, to + this.head)).map(this.split); }
  async near(at: number, most: number) { return (await this.rows.near(at, most)).map(row => ({ at: row.at, cells: this.split(row.text) })); }
  async rowAt(at: number) { return Math.max(0, await this.rows.rowAt(at) - this.head); }

  /** Every row that shows these words, a stretch at a time. A row counts only when a cell holds them, not the name of a field. */
  async *search(needle: string): AsyncGenerator<{ rows: number[]; at: number }> {
    const words = this.mark ? [needle, needle.replaceAll('"', '""')] : spelled(needle), seen = (text: string) => this.split(text).some(cell => cell.toLowerCase().includes(needle));
    for (let group = 0; ;) {
      const { rows, next } = await this.rows.search(group, words, seen);
      const waiting = next === group;
      yield { rows: rows.flatMap(row => row >= this.head ? [row - this.head] : []), at: Math.min(this.rows.at, next * GROUP / Math.max(1, this.rows.count) * this.rows.at) };
      if (waiting && this.done) return;
      if (waiting) await new Promise(done => setTimeout(done, 30));
      group = next;
    }
  }
}
