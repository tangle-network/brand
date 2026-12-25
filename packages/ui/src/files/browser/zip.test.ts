// @vitest-environment node
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import { withFolders } from "./folders";
import { FileError, memorySource } from "./source";
import { zipFiles } from "./zip";

it("zips every file with its own bytes, inside its own folder", async () => {
  const words = "long words ".repeat(400), zip = Buffer.from(await (await zipFiles(memorySource("z", { "../../up.md": words, "up.md": "short", "ü/b.bin": new Uint8Array([0, 1, 2]) }))).arrayBuffer());
  const found: Record<string, string> = {};
  let at = zip.readUInt32LE(zip.length - 6);
  for (let n = zip.readUInt16LE(zip.length - 12); n > 0; n--) {
    const size = zip.readUInt32LE(at + 20), name = zip.readUInt16LE(at + 28), start = zip.readUInt32LE(at + 42), body = zip.subarray(start + 30 + zip.readUInt16LE(start + 26), start + 30 + zip.readUInt16LE(start + 26) + size);
    found[zip.toString("utf8", at + 46, at + 46 + name)] = (zip.readUInt16LE(at + 10) ? inflateRawSync(body) : body).toString("latin1");
    at += 46 + name;
  }
  expect(found).toEqual({ "up.md": words, "up (2).md": "short", "ü/b.bin": "\0\x01\x02" });
});

it("opens a zip as a folder, reading only the file that is asked for", async () => {
  const words = "long words ".repeat(400), bytes = new Uint8Array(await (await zipFiles(memorySource("z", { "a/long.md": words, "short.txt": "short" }))).arrayBuffer());
  const source = withFolders(memorySource("outer", { "work.zip": bytes, "not.zip": "words", "cut.zip": bytes.subarray(0, 200) }));
  const { signal } = new AbortController();
  expect(await source.enter!("work.zip")).toBe(true);
  expect(await source.enter!("not.zip")).toBe(false);
  expect(await source.enter!("cut.zip")).toBe(false);
  expect((await source.list({ signal })).map(({ path, size }) => [path, size])).toEqual([["work.zip/a/long.md", words.length], ["work.zip/short.txt", 5], ["not.zip", 5], ["cut.zip", 200]]);
  const read = async (path: string, from = 0, to = 1e6) => { const part = await source.read(path, { from, to }); return [new TextDecoder().decode(part.bytes), part.size]; };
  expect(await read("work.zip/a/long.md")).toEqual([words, words.length]);
  expect(await read("work.zip/a/long.md", 5, 10)).toEqual(["words", words.length]);
  expect(await read("work.zip/short.txt")).toEqual(["short", 5]);
});

it("keeps a stranger's zip inside its folder and its claims in check", async () => {
  const zip = Buffer.from(await (await zipFiles(memorySource("z", { "xx/up.md": "x".repeat(4000), "lock.md": "l".repeat(4000) }))).arrayBuffer());
  const at = zip.readUInt32LE(zip.length - 6), named = zip.indexOf("xx/up.md", at), locked = zip.indexOf("lock.md", at) - 46;
  zip.write("../up.md", named);
  zip.writeUInt16LE(1, locked + 8);
  const source = withFolders(memorySource("outer", { "z.zip": new Uint8Array(zip) }));
  await source.enter!("z.zip");
  expect((await source.list({ signal: new AbortController().signal })).map(entry => entry.path)).toEqual(["z.zip/up.md", "z.zip/lock.md"]);
  await expect(source.read("z.zip/lock.md", { from: 0, to: 9 })).rejects.toBeInstanceOf(FileError);
  // It says it holds 65 MB, so it is not unpacked at all.
  zip.writeUInt32LE(65 << 20, named - 46 + 24);
  const claims = withFolders(memorySource("outer", { "z.zip": new Uint8Array(zip) }));
  await claims.enter!("z.zip");
  await expect(claims.read("z.zip/up.md", { from: 0, to: 9 })).rejects.toBeInstanceOf(FileError);
});
