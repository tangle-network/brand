import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Sprite, spriteFor } from "../primitives/sprite";
import { Button } from "../primitives/button";
import { Markdown } from "../markdown/markdown";
import { AgentTimeline } from "./agent-timeline";
import { WorkHandoff, WorkHandoffSkeleton } from "./work-handoff";
import { WorkReader } from "./work-reader";

const research = spriteFor({ taskId: "research" });
const brief = spriteFor({ filename: "Launch brief.md" });

export default { title: "Chat/Opening work", parameters: { layout: "fullscreen" } } satisfies Meta;

function LaunchBrief({ workspace = false, initial }: { workspace?: boolean; initial?: "research" | "brief" }) {
  const [selected, select] = useState<"research" | "brief" | undefined>(initial);
  const inspect = workspace && selected === "research";
  const label = workspace ? "Customer research for the autumn launch" : "Customer research";
  return <main className="min-h-screen bg-background p-5 text-foreground sm:p-12">
    <section className="mx-auto max-w-[64ch] space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Launch brief</h1>
      <AgentTimeline items={[{ id: "goal", kind: "message", role: "user", content: "Find the strongest evidence for the launch." },
        { id: "director", kind: "message", role: "assistant", content: "The researcher checked the customer interviews and kept the source with the claim." }]} />
      <WorkHandoff title={label} description="Check what teams said about review time."
        sprite={research} onOpen={() => select("research")} />
      <WorkHandoff title="Launch brief.md" description="One claim with its supporting interview."
        sprite={brief} onOpen={() => select("brief")} />
    </section>
    <WorkReader kind={selected === "brief" ? "document" : "conversation"} open={selected !== undefined} onOpenChange={open => { if (!open) select(undefined); }}
      layout={inspect ? "workspace" : "reading"}
      meta={inspect ? "Done" : "Researcher · Completed"}
      actions={inspect && <Button variant="ghost" size="icon" aria-label="Read launch brief" onClick={() => select("brief")}>
        <Sprite name={brief} size={24} />
      </Button>}
      navigation={{ label: "Open related work", value: selected ?? "", onValueChange: next => select(next === "brief" ? "brief" : "research"),
        items: [{ value: "research", label, icon: <Sprite name={research} size={24} />, detail: "Conversation" },
          { value: "brief", label: "Launch brief.md", icon: <Sprite name={brief} size={24} />, detail: "Document" }] }}
      title={selected === "brief" ? "Launch brief.md" : label}>
      {selected === "brief" ? <Markdown>{"# Review time\n\nIn the example interview, the release lead waited for an evidence link before approving the launch.\n\n## What the evidence supports\n\nKeep the claim and the interview passage together. A reviewer can open the source while reading the draft.\n\n> We waited for the evidence link before approving the launch.\n\n## What to measure next\n\nTime the next review from draft submission to approval. That provides a baseline for any claim about faster reviews."}</Markdown>
        : <AgentTimeline className={inspect ? "px-5 py-5" : undefined} items={[
          { id: "request", kind: "message", role: "user", author: { id: "editor", name: "Editor" },
            timestamp: new Date("2026-05-03T10:01:39Z"), content: "Which part of the launch brief does the interview support? Keep a link to the source so we can check the wording." },
          { id: "read", kind: "tool", call: { id: "call", type: "read", label: "Read interview.md", status: "success", output: "We waited for the evidence link before approving the launch." } },
          { id: "answer", kind: "message", role: "assistant", content: "The interview supports a claim about the review bottleneck. It gives no measured time savings." }]} />}
    </WorkReader>
  </main>;
}

export const ConversationAndArtifact: StoryObj = { render: () => <LaunchBrief /> };
export const AgentWorkspace: StoryObj = { render: () => <LaunchBrief workspace /> };
/** A shared link that opens straight into the reader, before any pointer or key input. */
export const OpenedFromLink: StoryObj = { render: () => <LaunchBrief initial="brief" /> };
export const Loading: StoryObj = { render: () => <div className="max-w-xl p-5"><WorkHandoffSkeleton label="Reading the assignment" /></div> };

const notes = "The launch brief should link directly to the interview notes.\n";
export const DownloadEvidence: StoryObj = {
  render: () => <main className="mx-auto grid max-w-3xl gap-3 p-5 sm:grid-cols-2">
    <WorkHandoff title="Interview notes" meta="interview-notes.txt"
      download={{ label: "Download interview notes", filename: "interview-notes.txt", href: "data:text/plain;charset=utf-8," + encodeURIComponent(notes) }}
      action={<Button asChild size="sm" variant="outline"><a href="#brief">Read brief</a></Button>}/>
    <WorkHandoff title="Launch brief" meta="launch-brief.md"
      download={{ label: "Download launch brief", filename: "launch-brief.md", href: "data:text/markdown," + encodeURIComponent("# Launch\n\n" + notes) }}/>
    <section id="brief" className="sm:col-span-2">
      <h2 className="text-xl font-semibold">Launch brief</h2><p>{notes}</p>
    </section>
  </main>,
};
