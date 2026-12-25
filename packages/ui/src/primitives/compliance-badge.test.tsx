import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComplianceBadge } from "./compliance-badge";

describe("ComplianceBadge", () => {
  // The copy rule the component exists to enforce: there is no official HIPAA
  // certification and the launch gate has not closed, so the unqualified claim
  // must never render unless a caller asks for it explicitly.
  it("defaults to HIPAA-Ready", () => {
    render(<ComplianceBadge />);
    expect(screen.getByLabelText("HIPAA-Ready")).toBeInTheDocument();
    expect(screen.queryByText("HIPAA Compliant")).not.toBeInTheDocument();
  });

  it("renders HIPAA Compliant only with an explicit compliant status", () => {
    render(<ComplianceBadge status="compliant" />);
    expect(screen.getByLabelText("HIPAA Compliant")).toBeInTheDocument();
  });

  // SOC 2 Type II is an attained audit (compliance/evidence/2026-09-01-final-audit),
  // so unlike HIPAA the filled claim is legitimate to render today — but still
  // only under an explicit status, with plain "SOC 2" as the default.
  it("defaults soc2 to plain SOC 2", () => {
    render(<ComplianceBadge product="soc2" />);
    expect(screen.getByLabelText("SOC 2")).toBeInTheDocument();
    expect(screen.queryByText("SOC 2 Type II")).not.toBeInTheDocument();
  });

  it("renders SOC 2 Type II with an explicit compliant status", () => {
    render(<ComplianceBadge product="soc2" status="compliant" />);
    expect(screen.getByLabelText("SOC 2 Type II")).toBeInTheDocument();
  });

  it("never says certified", () => {
    const { container } = render(<ComplianceBadge status="compliant" />);
    expect(container.textContent).not.toMatch(/certif/i);
  });

  // The mark is decorative; the label carries the whole claim, so announcing
  // both would say the same thing twice.
  it("hides the brand mark from the accessibility tree", () => {
    const { container } = render(<ComplianceBadge />);
    const mark = container.querySelector("svg");
    expect(mark).not.toBeNull();
    expect(mark?.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("renders as a link when href is given", () => {
    render(<ComplianceBadge href="/trust" />);
    const link = screen.getByRole("link", { name: "HIPAA-Ready" });
    expect(link).toHaveAttribute("href", "/trust");
  });
});
