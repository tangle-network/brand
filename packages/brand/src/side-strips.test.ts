import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import { sideStrips } from "./side-strips.mjs";

it("finds a strip down one side, and leaves hairlines, underlines and kept lines", () => {
  expect(sideStrips(`a { border-left: 2px solid red }
b { border-inline-start: .2rem solid }
c { box-shadow: 0 0 0 1px red, inset 3px 0 0 red }
<i className="border-l-2" />
d { border-left: 1px solid red }
e { box-shadow: inset 0 -2px red }
/* edge: keep (a text cursor) */
f { border-left: 2px solid }`)).toEqual([1, 2, 3, 4]);
});

it("keeps strips out of Brand and UI", () => {
  const root = path.resolve(import.meta.dirname, "../..");
  const found = globSync("{brand,ui}/src/**/*.{css,tsx,ts}", { cwd: root })
    .filter((file) => !/\.test\.|CHANGELOG/.test(file))
    .flatMap((file) => sideStrips(readFileSync(path.join(root, file), "utf8")).map((line) => `${file}:${line}`));
  expect(found).toEqual([]);
});
