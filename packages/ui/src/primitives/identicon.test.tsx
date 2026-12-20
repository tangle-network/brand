import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { creatureFor, Identicon } from "./identicon";

const fixtures = [
  ["Research lead", "..abba../.bbbbbb./bebbbbeb/.bbbbbb./.abaaba./bb.bb.bb/b.b..b.b/.b.bb.b.", "red", "paper"],
  ["Research lead 2", "...aa.../bbbbbbbb/bbbbbbbb/bebbbbeb/.bbaabb./bbbbbbbb/.b....b./bb....bb", "amber", "blue"],
  ["ap_research", ".b.bb.b./.bbbbbb./bebbbbeb/bbbbbbbb/.bbaabb./bb.bb.bb/b.bbbb.b/b..bb..b", "blue", "glint"],
  ["Disco", "ab....ba/.bbbbbb./bebbbbeb/bbbbbbbb/bbbbbbbb/bbbbbbbb/b..bb..b/bb....bb", "brass", "blue"],
  ["Lead", "...aa.../..bbbb../.bbbbbb./.bebbeb./.abaaba./.bbbbbb./b.b..b.b/.b.bb.b.", "amber", "glint"],
  ["Scout", "a..aa..a/bbbbbbbb/.bbbbbb./bbebbebb/b.bbbb.b/..bbbb../.b....b./..b..b..", "violet", "paper"],
  ["Critic", "ab....ba/.bbbbbb./bebbbbeb/bbbbbbbb/b.bbbb.b/bba..abb/.b....b./bb....bb", "blue", "paper"],
  ["李 小龍", "...aa.../..bbbb../bebbbbeb/.bbbbbb./bbbbbbbb/.abbbba./.b.bb.b./.b....b.", "paper", "brass"],
  ["🦊", "..abba../.bbbbbb./bbbbbbbb/bebbbbeb/.bbbbbb./.bbbbbb./.b....b./..b..b..", "red", "blue"],
  ["", "a..aa..a/bbbbbbbb/.bbbbbb./.bebbeb./.bbaabb./.bb..bb./.bbbbbb./bb....bb", "blue", "brass"],
] as const;

describe("Identicon", () => {
  it.each(fixtures)("preserves the exact cells and coat for %j", (seed, grid, body, accent) => {
    expect(creatureFor(seed)).toEqual({ rows: grid.split("/"), body, accent });
    // Read the painted cells back from the actual server-rendered SVG. Later
    // paths paint over earlier ones, including the eyes over their eyelids.
    const picture = document.createElement("div");
    picture.innerHTML = renderToStaticMarkup(<Identicon seed={seed} />);
    const cells = Array.from({ length: 8 }, () => Array<string>(8).fill("."));
    const inks = ["b", "a", "e"];
    picture.querySelectorAll("path").forEach((path, index) => {
      for (const match of path.getAttribute("d")!.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
        cells[Number(match[2]) - 2][Number(match[1]) - 2] = inks[index];
      }
    });
    expect(cells.map(row => row.join("")).join("/")).toBe(grid);
  });

  it("draws at least 990 different pictures for 1,000 agent ids", () => {
    const pictures = new Set(Array.from({ length: 1000 }, (_, i) =>
      creatureFor(`agent-${i}`).rows.join("/")));
    expect(pictures.size).toBeGreaterThanOrEqual(990);
  });

  it("gives two nearly identical names different outlines", () => {
    const outline = (seed: string) => creatureFor(seed).rows.join("").replace(/[abe]/g, "x");
    expect(outline("Research lead")).not.toBe(outline("Research lead 2"));
  });
});

it("spreads 1,000 ids across eight coats and separates the two reviewers", () => {
  const counts = new Map<string, number>();
  for (let i = 0; i < 1000; i++) {
    const { body } = creatureFor(`agent-${i}`);
    counts.set(body, (counts.get(body) ?? 0) + 1);
  }
  expect([...counts.values()].filter(count => count >= 80)).toHaveLength(8);
  expect(creatureFor("Research lead").body).not.toBe(creatureFor("Mathematical reviewer").body);
  expect(creatureFor("ap_research").body).not.toBe(creatureFor("ap_maths").body);
});
