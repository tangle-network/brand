import { describe, expect, it } from "vitest";
import { shortFolder, shortName } from "./file-name";

const upTo = (letters: number) => (words: string) => Array.from(words).length <= letters;

describe("a name with too little room", () => {
  it.each([
    ["report-on-the-harbour-draft-1.md", 20, "report-…r-draft-1.md"],
    ["report-on-the-harbour-draft-1.md", 13, "r…-draft-1.md"],
    ["report-on-the-harbour-draft-1.md", 9, "r…ft-1.md"],
    ["report-on-the-harbour-draft-1.md", 5, "r….md"],
    ["orders-2023-03.csv", 17, "ord…s-2023-03.csv"],
    ["orders-2023-03.csv", 14, "o…-2023-03.csv"],
    ["orders-2023-04.csv", 12, "o…023-04.csv"],
    ["map-04.csv", 9, "m…-04.csv"],
    ["agent-runtime.ts", 12, "agent-ru….ts"],
    ["agent-runtime.ts", 2, "a….ts"],
    ["Makefile", 5, "Make…"],
    [".gitignore", 5, ".git…"],
  ])("%s in %i letters", (name, room, short) => expect(shortName(name, upTo(room))).toBe(short));

  it("cuts a folder at its end, and drops it before one letter", () => {
    expect(shortFolder("src/reading/", upTo(6))).toBe("src/r…");
    expect(shortFolder("src/reading/", upTo(1))).toBe("");
  });
});
