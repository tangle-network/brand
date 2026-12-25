import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

// Chrome checks a `:has()` on a bare element against the whole page on every change, so apps refuse to ship one.
const BARE_SUBJECT = /(?:^|[\s>+~,])(?:[a-z][\w-]*|\*)?(?::not\()?:has\(/;

it("puts every :has() on a class or an attribute", () => {
  const styles = join(process.cwd().replace(/\/packages\/ui$/, ""), "packages/ui/src/styles");
  const bare = readdirSync(styles).filter((name) => name.endsWith(".css")).flatMap((name) =>
    readFileSync(join(styles, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").split("\n")
      .filter((line) => BARE_SUBJECT.test(line)).map((line) => `${name}: ${line.trim()}`));
  expect(bare).toEqual([]);
});
