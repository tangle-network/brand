import { Shelf } from "./folders";
import { FileError, OpenBytes, type FileSource } from "./source";

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n; });
function crc(bytes: Uint8Array) { let sum = ~0; for (let i = 0; i < bytes.length; i++) sum = sum >>> 8 ^ TABLE[(sum ^ bytes[i]!) & 255]!; return ~sum >>> 0; }

/** A zip's numbers, low byte first: two bytes each, or four for those written as `[number]`. */
function record(...numbers: (number | [number])[]) {
  const out = new DataView(new ArrayBuffer(numbers.reduce<number>((sum, n) => sum + (typeof n === "number" ? 2 : 4), 0)));
  let at = 0;
  for (const n of numbers) if (typeof n === "number") { out.setUint16(at, n, true); at += 2; } else { out.setUint32(at, n[0], true); at += 4; }
  return new Uint8Array(out.buffer);
}

/** Every file a source lists, in one zip. No path in it leaves the folder it is unpacked to, and two files never share one. */
export async function zipFiles(source: FileSource, { signal = new AbortController().signal }: { signal?: AbortSignal } = {}): Promise<Blob> {
  const shelf = new Shelf<string>(), parts: Uint8Array[] = [], index: Uint8Array[] = [];
  for (const { path } of await source.list({ signal })) if (!path.endsWith("/")) shelf.add(path, path);
  if (shelf.files.size > 0xffff) throw new FileError("unreadable", "A zip holds up to 65,535 files.");
  let at = 0;
  const put = (bytes: Uint8Array) => { parts.push(bytes); at += bytes.length; };
  for (const [name, path] of shelf.files) {
    signal.throwIfAborted();
    const file = await OpenBytes.open(source, path), bytes = await file.read(0, file.size).finally(() => file.close());
    const packed = new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer());
    const smaller = packed.length < bytes.length, body = smaller ? packed : bytes, words = new TextEncoder().encode(name), start = at;
    // Names are UTF-8, and every file has the first date a zip can write.
    const about = [20, 0x800, smaller ? 8 : 0, 0, 0x21, [crc(bytes)], [body.length], [bytes.length], words.length, 0] as const;
    put(record([0x04034b50], ...about as unknown as (number | [number])[]));
    put(words);
    put(body);
    if (at > 0xffffffff) throw new FileError("unreadable", "A zip holds up to 4 GB.");
    index.push(record([0x02014b50], 20, ...about as unknown as (number | [number])[], 0, 0, 0, [0], [start]), words);
  }
  const start = at;
  for (const bytes of index) put(bytes);
  put(record([0x06054b50], 0, 0, shelf.files.size, shelf.files.size, [at - start], [start], 0));
  return new Blob(parts as BlobPart[], { type: "application/zip" });
}
