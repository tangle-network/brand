import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Metric, MetricStrip } from "./metric-strip";

afterEach(cleanup);

describe("MetricStrip", () => {
  it("pairs labels, values and qualifiers as native described terms", () => {
    const { container } = render(
      <MetricStrip>
        <Metric label="Balance" value="$248.55" hint="Personal wallet" />
        <Metric label="Runs" value="41" />
      </MetricStrip>,
    );
    expect(screen.getByText("Balance").closest("dt")).not.toBeNull();
    expect(screen.getByText("$248.55").tagName).toBe("DD");
    expect(screen.getByText("Personal wallet").tagName).toBe("DD");
    const dl = container.querySelector("dl")!;
    const permitted = new Set(["DT", "DD", "SCRIPT", "TEMPLATE", "DIV"]);
    for (const child of Array.from(dl.children)) expect(permitted).toContain(child.tagName);
    expect(dl.querySelectorAll("dt")).toHaveLength(2);
    expect(dl.querySelectorAll("dd")).toHaveLength(3);
  });

  it("omits absent qualifiers but preserves a numeric zero qualifier inside dd", () => {
    const { container } = render(
      <MetricStrip>
        <Metric label="Unknown" value="—" />
        <Metric label="Known zero" value={0} hint={0} />
        <Metric label="Unavailable" value={null} hint={false} />
        <Metric label="Empty hint" value="" hint="" />
      </MetricStrip>,
    );
    expect(container.querySelectorAll("dd")).toHaveLength(5);
    expect(screen.getByText("Unknown").closest("div")!.querySelector("dd")!.textContent).toBe("—");
    const zero = screen.getByText("Known zero").closest("div")!;
    expect(Array.from(zero.querySelectorAll("dd")).map((node) => node.textContent)).toEqual(["0", "0"]);
    expect(Array.from(zero.childNodes).every((node) => node.nodeType === Node.ELEMENT_NODE)).toBe(true);
    expect(screen.getByText("Unavailable").closest("div")!.querySelector("dd")!.textContent).toBe("");
  });

  it("renders an optional icon before the label without naming the term", () => {
    render(
      <MetricStrip>
        <Metric label="Steps" value="4/5" icon={<svg data-testid="steps-icon" />} />
        <Metric label="Cost" value="$0.12" />
      </MetricStrip>,
    );
    const icon = screen.getByTestId("steps-icon");
    const dt = screen.getByText("Steps").closest("dt")!;
    expect(dt.contains(icon)).toBe(true);
    expect(icon.parentElement!.getAttribute("aria-hidden")).toBe("true");
    expect(dt.firstElementChild).toBe(icon.parentElement);
    expect(screen.getByText("Cost").closest("dt")!.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
