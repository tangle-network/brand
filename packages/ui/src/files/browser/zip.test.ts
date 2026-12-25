// @vitest-environment node
import { inflateRawSync } from "node:zlib";
import { expect, it } from "vitest";
import { memorySource } from "./source";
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
