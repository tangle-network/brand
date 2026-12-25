import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductMark, modelMaker, productMarkId } from "./product-mark";
import { productArtwork } from "../product-marks/registry";

describe("ProductMark", () => {
  it("resolves the display name and catalog id for every bundled asset", () => {
    for (const art of productArtwork) {
      expect(productMarkId(art.id)).toBe(art.id);
      expect(productMarkId(art.label)).toBe(art.id);
      expect(art.src).toBeTruthy();
    }
  });

  it("names the product and keeps the requested box for an alias or an unknown id", () => {
    const { rerender } = render(<ProductMark name="deepseek_ai" size={22} />);
    expect(screen.getByRole("img", { name: "DeepSeek" })).toHaveStyle({ width: "22px", height: "22px" });
    rerender(<ProductMark name="Local Runner" size={22} />);
    expect(screen.getByRole("img", { name: "Local Runner" }).querySelector("svg[data-identicon]")).toBeTruthy();
    rerender(<ProductMark name="Local Runner" decorative />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it.each([
    ["openrouter/anthropic/claude-sonnet-4.5", "anthropic"],
    ["moonshotai/kimi-k2", "moonshot"], ["meta-llama/llama-3.3", "meta"],
    ["deepseek_ai/private-model", "deepseek"], ["GLM-5.3", "zai"],
    ["x-ai/grok-4", "xai"], ["GPT-4.1", "openai"], ["Gemini 2.5 Pro", "google"],
    ["local/custom", "local/custom"],
  ])("resolves the maker of %s", (model, expected) => {
    expect(modelMaker(model)).toBe(expected);
  });

  it("carries the first letter for a logo that is only a word", () => {
    const { container } = render(<ProductMark name="Zapier" size={14} />);
    expect(container.querySelector('[data-product-mark="zapier"]')?.getAttribute("data-letter")).toBe("Z");
  });
});
