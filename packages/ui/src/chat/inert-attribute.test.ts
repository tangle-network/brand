import { expect, it } from "vitest";
import { inertAttribute } from "./inert-attribute";

it("gives React 18 the empty string it renders and React 19 a boolean", () => {
  expect(inertAttribute(true, 18)).toEqual({ inert: "" });
  expect(inertAttribute(true, 19)).toEqual({ inert: true });
  expect(inertAttribute(false, 18)).toEqual({});
  expect(inertAttribute(false, 19)).toEqual({});
});
