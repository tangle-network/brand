import { Shelf, type Held } from "./folders";
import { FileError, type OpenBytes } from "./source";

/** One file that really comes out of a zip, at most. */
const LIMIT = 64 << 20;
const MANY = 50_000;
interface ZipEntry { name: string; size: number; packed: number; at: number; method: number; sum: number }
const unreadable = (why?: string) => new FileError("unreadable", why);
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** A zip keeps its list of files at the end, so a long one opens by reading its last few kilobytes. */
async function zipEntries(file: OpenBytes): Promise<ZipEntry[]> {
  const { size } = file, data = await file.read(Math.max(0, size - 66_000), size), view = viewOf(data);
  let end = data.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw unreadable();
  let count = view.getUint16(end + 10, true), length = view.getUint32(end + 12, true), start = view.getUint32(end + 16, true);
  if (end >= 20 && view.getUint32(end - 20, true) === 0x07064b50) {
    const at = Number(view.getBigUint64(end - 12, true)), long = viewOf(await file.read(at, at + 56));
    count = Number(long.getBigUint64(32, true)); length = Number(long.getBigUint64(40, true)); start = Number(long.getBigUint64(48, true));
  }
  if (length > 64 << 20 || start + length > size || count > MANY) throw unreadable();
  const list = await file.read(start, start + length), rows = viewOf(list), names = new TextDecoder(), out: ZipEntry[] = [];
  for (let at = 0; out.length < count && at + 46 <= list.length && rows.getUint32(at, true) === 0x02014b50;) {
    const name = rows.getUint16(at + 28, true), extra = rows.getUint16(at + 30, true), note = rows.getUint16(at + 32, true);
    const entry = { name: names.decode(list.subarray(at + 46, at + 46 + name)), method: rows.getUint16(at + 10, true), sum: rows.getUint32(at + 16, true),
      packed: rows.getUint32(at + 20, true), size: rows.getUint32(at + 24, true), at: rows.getUint32(at + 42, true) };
    // Sizes past 4 GB sit in an extra field, only the ones that need it, in this order.
    for (let e = at + 46 + name; e + 4 <= at + 46 + name + extra; e += 4 + rows.getUint16(e + 2, true)) {
      if (rows.getUint16(e, true) !== 1) continue;
      let field = e + 4;
      for (const key of ["size", "packed", "at"] as const) if (entry[key] === 0xffffffff) { entry[key] = Number(rows.getBigUint64(field, true)); field += 8; }
    }
    // A locked file is named and cannot be read.
    if (rows.getUint16(at + 8, true) & 1) entry.method = -1;
    out.push(entry);
    at += 46 + name + extra + note;
  }
  return out;
}

/** One file from the zip. What it says it holds is a claim: stop at the limit of bytes that really come out. */
async function zipFile(file: OpenBytes, entry: ZipEntry): Promise<Uint8Array> {
  if (entry.method === -1) throw unreadable("This file is locked with a password.");
  if (entry.size > LIMIT || entry.packed > LIMIT) throw unreadable("This file is too long to open from inside a zip.");
  const head = viewOf(await file.read(entry.at, entry.at + 30));
  if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) throw unreadable();
  const from = entry.at + 30 + head.getUint16(26, true) + head.getUint16(28, true), packed = await file.read(from, from + entry.packed);
  if (entry.method === 0) return packed;
  if (entry.method !== 8) throw unreadable();
  const reader = new Blob([packed as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), parts: BlobPart[] = [];
  let size = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) {
    size += next.value.length;
    if (size > LIMIT) { void reader.cancel(); throw unreadable("This file is too long to open from inside a zip."); }
    parts.push(next.value as BlobPart);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/** Every file in the zip by path, each unpacked when it is opened. Nothing when this is not a zip after all, or an empty one. */
export async function openZip(file: OpenBytes): Promise<ReadonlyMap<string, Held> | undefined> {
  const entries = await zipEntries(file).catch((error: unknown) => { if (error instanceof RangeError || error instanceof FileError && error.trouble === "unreadable") return []; throw error; });
  const shelf = new Shelf<Held>();
  for (const entry of entries) if (!/[/\\]$/.test(entry.name)) shelf.add(entry.name, { size: entry.size, sum: `${entry.sum}:${entry.size}`, read: zip => zipFile(zip, entry) });
  return shelf.files.size ? shelf.files : undefined;
}
