import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dashboard, questionnaire, research } from "./artifact-fixtures";
import { OpenUIArtifactRenderer, type OpenUIFormNode } from "./openui-artifact-renderer";
import { readOpenUIStream, validateOpenUIJsonArtifact } from "./schema";

async function* chunks(...parts: string[]) {
  yield* parts;
}

describe("agent-authored artifacts", () => {
  it.each([research, questionnaire, dashboard(0), dashboard(3)])("accepts $id as model JSON", (node) => {
    expect(validateOpenUIJsonArtifact(node).ok).toBe(true);
  });

  it("yields a usable snapshot before reading the rest of the stream and reports a later invalid frame", async () => {
    const first = dashboard(1);
    const frame = JSON.stringify(first);
    const stream = readOpenUIStream(chunks(frame.slice(0, 7), frame.slice(7) + "\r\n\n{", '"type":"unknown"}'));
    expect(await stream.next()).toEqual({ value: first, done: false });
    await expect(stream.next()).rejects.toThrow("Line 3, $");
  });

  it("accepts the last complete frame without a newline and rejects a cut-off record", async () => {
    const stream = readOpenUIStream(chunks(JSON.stringify(dashboard(3))));
    expect((await stream.next()).value).toEqual(dashboard(3));
    expect((await stream.next()).done).toBe(true);
    await expect(readOpenUIStream(chunks("{")).next()).rejects.toThrow("Invalid JSON on line 1");
  });

  it("identifies a duplicated answer name before displaying the form", () => {
    const form = questionnaire.children![0] as OpenUIFormNode;
    render(<OpenUIArtifactRenderer schema={{ ...form, fields: [form.fields[0]!, form.fields[0]!] }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("$.fields[1].name");
  });

  it("keeps edits on a same-ID update, focuses the invalid field, and returns all corrected answers once", () => {
    const onAction = vi.fn();
    const view = render(<OpenUIArtifactRenderer schema={questionnaire} onAction={onAction} />);
    const minutes = screen.getByRole("spinbutton");
    const note = screen.getByLabelText("What should the next shift look for?");
    fireEvent.change(minutes, { target: { value: "62" } });
    fireEvent.change(note, { target: { value: "Inspect the fan." } });
    view.rerender(<OpenUIArtifactRenderer schema={{ ...questionnaire, description: "Shift handoff" }} onAction={onAction} />);
    fireEvent.click(screen.getByText("Return answers"));
    expect(minutes).toHaveFocus();
    expect(minutes).toHaveAttribute("aria-invalid", "true");
    expect(onAction).not.toHaveBeenCalled();
    fireEvent.change(minutes, { target: { value: "10" } });
    fireEvent.click(screen.getByText("Return answers"));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith({ id: "return-check", label: "Return answers",
      answers: { press: "Press 04", minutes: "10", note: "Inspect the fan." } });
  });

  it("retains the trusted callback and React cell contract for existing hosts", () => {
    const onPress = vi.fn();
    const onAction = vi.fn();
    render(<OpenUIArtifactRenderer onAction={onAction} schema={[
      { type: "table", columns: [{ key: "source", header: "Record" }], rows: [{ source: <strong>Log 04</strong> }] },
      { type: "actions", actions: [{ id: "open", label: "Open log", onPress }] },
    ]} />);
    expect(screen.getByRole("cell")).toHaveTextContent("Log 04");
    fireEvent.click(screen.getByRole("button", { name: "Open log" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
