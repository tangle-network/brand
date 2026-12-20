import type { Meta, StoryObj } from "@storybook/react";
import { useEffect, useRef, useState } from "react";
import { userEvent, within } from "storybook/test";
import { Button } from "../primitives/button";
import { dashboard, questionnaire, research } from "./artifact-fixtures";
import { OpenUIArtifactRenderer, type OpenUIAction, type OpenUIComponentNode } from "./openui-artifact-renderer";
import { readOpenUIStream } from "./schema";

const meta: Meta<typeof OpenUIArtifactRenderer> = {
  title: "OpenUI/ArtifactRenderer",
  component: OpenUIArtifactRenderer,
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <main className="artifact-stage min-h-screen bg-[var(--chat-page)]">
    <div className="mx-auto max-w-[760px] px-4 py-6 sm:p-7"><Story /></div>
  </main>],
};

export default meta;
type Story = StoryObj<typeof OpenUIArtifactRenderer>;

export const Research: Story = { args: { schema: research } };
export const SourceOpen: Story = {
  ...Research,
  play: async ({ canvasElement }) => { await userEvent.click(canvasElement.querySelector("summary")!); },
};

function Questions({ appearance = "spring" }: { appearance?: "spring" | "lamp" }) {
  const [returned, setReturned] = useState<OpenUIAction>();
  const form = useRef<HTMLDivElement>(null);
  const receipt = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (returned) receipt.current?.focus();
    else form.current?.querySelector("input")?.focus();
  }, [returned]);
  const questions = questionnaire.children?.find((node) => node.type === "form");
  return <>
    <div hidden={!!returned} ref={form}>
      <OpenUIArtifactRenderer schema={questionnaire} appearance={appearance} onAction={setReturned} />
    </div>
    {returned?.answers && <section ref={receipt} tabIndex={-1} aria-label="Answers returned">
      <OpenUIArtifactRenderer appearance={appearance} onAction={() => setReturned(undefined)} schema={{
        type: "card", title: "Answers returned", mark: "keyboard",
        children: [{ type: "key_value", items: questions?.fields.map(({ name, label }) => ({
          label, value: returned.answers?.[name],
        })) ?? [] }],
        actions: [{ id: "revise", label: "Edit answers" }],
      }} />
    </section>}
  </>;
}

export const QuestionsForNextShift: Story = { render: () => <Questions /> };
export const FieldFocus: Story = {
  ...QuestionsForNextShift,
  play: async ({ canvasElement }) => {
    await userEvent.click(canvasElement.querySelector("input")!);
    await userEvent.tab();
  },
};
export const CorrectAnAnswer: Story = {
  ...QuestionsForNextShift,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Return answers" }));
  },
};
export const AnswersReturned: Story = {
  ...QuestionsForNextShift,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByLabelText("What should the next shift look for?"), "Check the roller fan.");
    await userEvent.click(canvas.getByRole("button", { name: "Return answers" }));
  },
};
export const ReadOnlyForm: Story = { args: { schema: questionnaire } };

function LiveReadings({ appearance = "spring" }: { appearance?: "spring" | "ink" }) {
  const [streaming, setStreaming] = useState(true);
  const [schema, setSchema] = useState<OpenUIComponentNode | OpenUIComponentNode[]>(() => dashboard(0));
  const [run, setRun] = useState(0);
  useEffect(() => {
    let active = true;
    async function* sampleStream() {
      for (let count = 1; count <= 3; count++) {
        const frame = JSON.stringify(dashboard(count)) + "\n";
        yield frame.slice(0, 17);
        await new Promise((resolve) => setTimeout(resolve, 750));
        if (!active) return;
        yield frame.slice(17);
      }
    }
    void (async () => {
      for await (const frame of readOpenUIStream(sampleStream())) {
        if (active) setSchema(frame);
      }
      if (active) setStreaming(false);
    })();
    return () => { active = false; };
  }, [run]);
  return <>
    <OpenUIArtifactRenderer schema={schema} appearance={appearance} streaming={streaming} />
    <Button className="mt-4" variant="outline" onClick={() => {
      setStreaming(true);
      setSchema(dashboard(0));
      setRun((value) => value + 1);
    }}>Replay sample readings</Button>
  </>;
}

export const StreamingDashboard: Story = { render: () => <LiveReadings /> };
export const WaitingForReading: Story = { args: { schema: dashboard(0) } };
export const FirstReading: Story = { args: { schema: dashboard(1) } };
export const CompletedReadings: Story = { args: { schema: dashboard(3) } };

export const NestedCard: Story = { args: { schema: {
  type: "card", title: "Release proof", children: [
    { type: "heading", text: "Result" },
    { type: "stack", children: [
      { type: "stat", label: "Checks", value: "3" },
      { type: "text", text: "The saved result remains visible after reload." },
    ] },
  ],
} } };
export const Empty: Story = { args: { schema: [] } };
export const UnsupportedSavedNode: Story = { args: { schema: {
  type: "card", children: [{ type: "section", children: [{ type: "text", text: "A saved result." }] }],
} as never } };

export const InkReadings: Story = { render: () => <LiveReadings appearance="ink" /> };
export const DeskSource: Story = { ...SourceOpen, args: { schema: research, appearance: "desk" } };
export const LampCheck: Story = { ...FieldFocus, render: () => <Questions appearance="lamp" /> };

export const SavedShiftNote: Story = {
  args: { schema: {
    type: "card", title: "Press 04 shift note", eyebrow: "18 December 2026",
    children: [
      { type: "heading", level: 3, text: "Roller inspection", kicker: "Morning shift · 08:40 UTC" },
      { type: "markdown", content: "The roller cooled from **54 °C to 42 °C**. The fan stayed on during the check.\n\nCheck the fan again at the start of the next shift." },
      { type: "text", text: "Sample record · P04-0815", mono: true, tone: "muted" },
    ],
  } },
};
