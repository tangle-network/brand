import { Sprite, spriteFor } from "../primitives/sprite";
import { useLayoutEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { FileText, BookOpen, LoaderCircle } from "lucide-react";
import { Button } from "../primitives/button";
import { CopyButton } from "../markdown/code-block";
import { Markdown } from "../markdown/markdown";
import { AgentTimeline } from "./agent-timeline";
import { WorkHandoff, WorkHandoffSkeleton } from "./work-handoff";
import { WorkReader } from "./work-reader";

const research = spriteFor({ taskId: "research" });
const briefName = "launch_brief_customer_interviews_autumn_followup.md";
const brief = spriteFor({ filename: briefName });

export default { title: "Chat/Opening work", parameters: { layout: "fullscreen" } } satisfies Meta;

function LaunchBrief({ workspace = false, initial }: { workspace?: boolean; initial?: "research" | "brief" | "play" }) {
  const [selected, select] = useState<"research" | "brief" | "play" | undefined>(initial);
  const inspect = workspace && selected === "research";
  const label = workspace ? "Customer research for the autumn launch" : "Customer research";
  const isPlay = selected === "play";
  return <main className="min-h-screen bg-background p-5 text-foreground sm:p-12">
    <section className="mx-auto max-w-[760px] space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Launch brief</h1>
      <AgentTimeline items={[{ id: "goal", kind: "message", role: "user", content: "Find the strongest evidence for the launch." },
        { id: "director", kind: "message", role: "assistant", content: "The researcher checked the customer interviews and kept the source with the claim." }]} />
      <WorkHandoff title={label} description="Check what teams said about review time."
        sprite={research} action={<CopyButton text="Check what teams said about review time." aria-label="Copy research question" />}
        meta="Researcher · Completed"  onOpen={() => select("research")} />
      <WorkHandoff title={briefName} description="One claim with its supporting interview."
        meta="Editor · Saved" sprite={brief}
        action={<CopyButton text="One claim with its supporting interview." aria-label="Copy brief summary" />}
         onOpen={() => select("brief")} />
      <WorkHandoff title="Interview review" description="Read the interviews and collect the supporting passages."
        sprite={spriteFor("play")} meta={<><LoaderCircle aria-hidden size={14} className="motion-safe:animate-spin" />Researcher · Working</>}
        action={<CopyButton text="Read the interviews and collect the supporting passages." aria-label="Copy play instructions" />}
        onOpen={() => select("play")} />
    </section>
    <WorkReader kind={selected === "brief" ? "document" : "conversation"} open={selected !== undefined} onOpenChange={open => { if (!open) select(undefined); }}
      layout={inspect ? "workspace" : "reading"}
      meta={isPlay ? "Working" : inspect ? "Done" : selected === "brief" ? "Saved" : "Completed"}
      actions={inspect ? <Button variant="ghost" size="icon" aria-label="Read launch brief" onClick={() => select("brief")}>
        <FileText aria-hidden />
      </Button> : <CopyButton text={isPlay ? "Interview review" : selected === "brief" ? briefName : label} aria-label="Copy title" />}
      navigation={{ label: "Open related work", value: selected ?? "", onValueChange: next => select(next === "play" ? "play" : next === "brief" ? "brief" : "research"),
        items: [{ value: "research", label, icon: <Sprite name={research} size={24} />, detail: "Conversation" },
          { value: "play", label: "Interview review", icon: <Sprite name={spriteFor("play")} size={24} />, detail: "Play" },
          { value: "brief", label: briefName, icon: <Sprite name={brief} size={24} />, detail: "Document" }] }}
      title={isPlay ? "Interview review" : selected === "brief" ? briefName : label}>
      {isPlay ? <Markdown>{"## Interview review\n\nRead the interviews and collect the supporting passages.\n\n1. Read the launch interviews.\n2. Match each claim to the original passage.\n3. Save the passages in the launch brief."}</Markdown> : selected === "brief" ? <Markdown>{"# Review time\n\nIn the example interview, the release lead waited for an evidence link before approving the launch.\n\n## What the evidence supports\n\nKeep the claim and the interview passage together. A reviewer can open the source while reading the draft.\n\n> We waited for the evidence link before approving the launch.\n\n## What to measure next\n\nTime the next review from draft submission to approval. That provides a baseline for any claim about faster reviews."}</Markdown>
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
export const Loading: StoryObj = {
  render: () => <main className="min-h-screen bg-background p-5 text-foreground">
    <div className="mx-auto max-w-3xl space-y-5">
      <AgentTimeline items={[{ id: "goal", kind: "message", role: "user", content: "Find the strongest evidence for the launch." }]} />
      <WorkHandoffSkeleton label="Reading the assignment" />
    </div>
  </main>,
};

const notes = "The launch brief should link directly to the interview notes.\n";
export const DownloadEvidence: StoryObj = {
  render: () => <main className="mx-auto grid max-w-4xl items-stretch gap-4 p-5 sm:grid-cols-2">
    <WorkHandoff title="Interview notes"  meta="interview-notes.txt"
      download={{ label: "Download interview notes", filename: "interview-notes.txt", href: "data:text/plain;charset=utf-8," + encodeURIComponent(notes) }}
      action={<Button asChild size="icon" variant="ghost"><a href="#brief" aria-label="Read brief" title="Read brief"><BookOpen size={16} /></a></Button>}/>
    <WorkHandoff title="Launch brief"  meta="launch-brief.md"
      download={{ label: "Download launch brief", filename: "launch-brief.md", href: "data:text/markdown," + encodeURIComponent("# Launch\n\n" + notes) }}/>
    <section id="brief" className="sm:col-span-2">
      <h2 className="text-xl font-semibold">Launch brief</h2><p>{notes}</p>
    </section>
  </main>,
};

function WorkLook({ look }: { look: string }) {
  useLayoutEffect(() => {
    // The sheet and its menu render in portals. Put the look on their common ancestor.
    const root = document.documentElement;
    const previous = root.dataset.workLook;
    root.dataset.workLook = look;
    return () => {
      if (previous === undefined) delete root.dataset.workLook;
      else root.dataset.workLook = previous;
    };
  }, [look]);
  return <LaunchBrief />;
}

export const Ink: StoryObj = { render: () => <WorkLook look="ink" /> };
export const Desk: StoryObj = { render: () => <WorkLook look="desk" /> };
export const Lamp: StoryObj = { render: () => <WorkLook look="lamp" /> };
