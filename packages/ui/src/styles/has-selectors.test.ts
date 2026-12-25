import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import postcss from "postcss";
import { expect, it } from "vitest";

const STYLES = import.meta.dirname;

/** The compound that `:has()` at `at` is written on, without what stands in its own brackets. */
function subject(selector: string, at: number): string {
  let text = "";
  let depth = 0;
  for (let i = at - 1; i >= 0; i--) {
    const c = selector[i]!;
    if (c === ")" || c === "]") depth++;
    else if (c === "(") depth = Math.max(0, depth - 1); // Unmatched: `:not(:has())` tests the element outside.
    else if (c === "[") {
      depth--;
      if (depth === 0) text = c + text;
    } else if (depth === 0) {
      if (/[\s>+~,]/.test(c)) break;
      text = c + text;
    }
  }
  return text;
}

const bare = (css: string) => {
  const found: string[] = [];
  postcss.parse(css).walkRules(/:has\(/, (rule) => {
    for (const selector of rule.selectors)
      for (const match of selector.matchAll(/:has\(/g))
        if (!/[.#[]/.test(subject(selector, match.index))) found.push(selector);
  });
  return found;
};

// Chrome checks `pre:has(...)` against every `pre` on the page at each change, and the Sandbox web build refuses it.
it("writes every :has() on a named element", () => {
  // The data table still writes four on its bare `tr` and `td`. Lower this once its rows carry a name; never raise it.
  const left: Record<string, number> = { "presentation.css": 4 };
  for (const file of readdirSync(STYLES).filter((name) => name.endsWith(".css"))) {
    const found = bare(readFileSync(join(STYLES, file), "utf8"));
    expect(found.length, `${file}: ${found.join(" | ")}`).toBe(left[file] ?? 0);
  }
});

it("finds a bare :has(), also inside :not()", () => {
  expect(bare(".block pre:not(:has([aria-current=location])) > .tools { top: 0 }")).toHaveLength(1);
  expect(bare("html:has(.docs) { top: 0 } .a > :has(> .b) { top: 0 } pre:not(.x):has(b) { top: 0 }")).toHaveLength(3);
  expect(bare('.a:where(:has(> .b)):has(> .c) { top: 0 } tr[data-x="a b"]:has(td) { top: 0 }')).toEqual([]);
});
