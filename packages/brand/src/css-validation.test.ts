import postcss from "postcss";
import { describe, expect, it } from "vitest";
import { assertScopedHasSelectors } from "./css-validation.mjs";

const check = (selector: string) => () => assertScopedHasSelectors(postcss.parse(`@media (width < 64rem) { ${selector} { color: red } }`));

describe("the element a :has() is on", () => {
  it.each([":has(.a)", "html:has(.a)", "body.b:has(.a)", ":root:has(.a)", ".b > p:has(.a)", ".b pre:not(:has(.a)) > .c", ".b:nth-child(2 of :has(> .a))"])("is refused when it is the page or bare: %s", (selector) => {
    expect(check(selector)).toThrow(/Unscoped :has/);
  });
  it.each([".b:has(.a)", ".b:not(:has(.a)) > .c", "tr[data-open]:has(> td)", "#b:has(.a)", ":is(.b, .c):has(.a)"])("is accepted with a name of its own: %s", (selector) => {
    expect(check(selector)).not.toThrow();
  });
});
