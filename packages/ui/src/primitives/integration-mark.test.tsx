import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { integrationArtwork } from "../product-marks/integrations";
import { IntegrationMark } from "./integration-mark";

const plug = <i data-testid="plug" />;
const draw = (id: string, src?: string) => render(<IntegrationMark id={id} src={src} fallback={plug} />);

describe("IntegrationMark", () => {
  it.each([["whatsapp-business", "whatsapp"], ["Google_Drive", "google-drive"], ["reddit", "reddit"], ["email", "email"]])(
    "draws %s from the package", (id, mark) => {
      const { container, queryByTestId } = draw(id);
      expect(container.querySelector(`[data-product-mark="${mark}"]`)).toBeTruthy();
      expect(container.innerHTML).not.toContain("https://");
      expect(queryByTestId("plug")).toBeNull();
    });

  it("carries the first letter for a logo that is only a word", () => {
    const { container } = draw("zapier");
    expect(container.querySelector(".tangle-wordmark")?.getAttribute("data-letter")).toBe("Z");
    expect(container.querySelector('[data-product-mark="zapier"]')).toBeTruthy();
  });

  it("holds the fallback until a remote picture loads, and tries the next address when one fails", () => {
    const { container, queryByTestId } = draw("attio");
    const img = () => container.querySelector("img");
    expect(queryByTestId("plug")).toBeTruthy();
    const first = img()!.src;
    fireEvent.error(img()!);
    expect(img()!.src).not.toBe(first);
    fireEvent.load(img()!);
    expect(queryByTestId("plug")).toBeNull();
    fireEvent.error(img()!);
    expect(img()).toBeNull();
    expect(queryByTestId("plug")).toBeTruthy();
  });

  it("tries the host's picture first, then the shared logo", () => {
    const { container } = draw("slack", "https://host.test/slack.png");
    expect(container.querySelector("img")!.src).toBe("https://host.test/slack.png");
    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector('[data-product-mark="slack"]')).toBeTruthy();
  });

  it("asks no server for an integration without a logo", () => {
    for (const id of ["plaid", "", "  "]) expect(integrationArtwork(id)).toEqual({ urls: [] });
    expect(draw("plaid").container.querySelector("img")).toBeNull();
  });

  it("keeps a maker's connector on its catalog picture", () => {
    expect(integrationArtwork("anthropic").urls).toEqual(["https://cdn.activepieces.com/pieces/claude.png"]);
    expect(integrationArtwork("constructor").urls[0]).toContain("constructor.png");
  });
});
