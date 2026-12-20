import { useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { TerminalInput } from "../primitives/terminal-display";
import { SegmentedControl } from "../primitives/segmented-control";
import { Button } from "../primitives/button";
import {
  ChatComposer, ChatSuggestionRow, ComposerAgentTiles, ComposerAttachMenu, ComposerControls,
  ComposerModelPicker, RunningWorkStrip, type ComposerEffort,
} from "./composer";

const agents = [
  { value: "opencode", label: "OpenCode" },
  { value: "codex", label: "Codex" },
  { value: "claude-code", label: "Claude Code" },
];
const glm = { value: "zai/glm-5.3", label: "GLM 5.3", provider: "zai" };
const gpt = { value: "openai/gpt-5.2", label: "GPT-5.2", provider: "openai" };
const sonnet = { value: "anthropic/claude-sonnet-4-5", label: "Claude Sonnet 4.5", provider: "anthropic" };
const older = [{ value: "openai/gpt-4.1-mini", label: "GPT-4.1 mini", provider: "openai" }];
const modelsByAgent: Record<string, typeof glm[]> = {
  opencode: [glm, gpt, sonnet],
  codex: [gpt],
  "claude-code": [sonnet],
};
const team = agents.map(agent => agent.value);

export function ComposerExample({ motion = "spring", layout = "strip", initialFile = "", initiallyWorking = false, initialDraft = "", controlState = "default", initialEffort = 2, failFirstUpload = false }: {
  initialEffort?: ComposerEffort;
  failFirstUpload?: boolean;
  initialDraft?: string;
  controlState?: "default" | "none" | "custom" | "empty-recents" | "unavailable" | "no-effort" | "custom-effort" | "locked";
  motion?: "spring" | "orbit" | "still";
  layout?: "strip" | "grouped";
  initialFile?: string;
  initiallyWorking?: boolean;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [files, setFiles] = useState<{ id: string; name: string }[]>(initialFile ? [{ id: "initial", name: initialFile }] : []);
  const fileSequence = useRef(0);
  const rejectNextFile = useRef(failFirstUpload);
  const [failedFile, setFailedFile] = useState<string>();
  const attach = (names: string[]) => {
    const added = names.map(name => ({ name, id: String(++fileSequence.current) }));
    if (rejectNextFile.current && added[0]) {
      rejectNextFile.current = false;
      setFailedFile(added[0].id);
    }
    setFiles(current => [...current, ...added]);
  };
  const [working, setWorking] = useState(initiallyWorking);
  const [workOpen, setWorkOpen] = useState(false);
  const [agentId, setAgent] = useState("opencode");
  const [modelId, setModel] = useState(glm.value);
  const [effort, setEffort] = useState<ComposerEffort>(initialEffort);
  const [detail, setDetail] = useState("deep-review");
  const detailLevels = [{ value: "draft-pass", label: "Draft" }, { value: "deep-review", label: "Deep" }];
  const upload = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const agent = agents.find(option => option.value === agentId)!;
  const models = modelsByAgent[agentId]!;
  const olderModels = agentId === "opencode" ? older : [];
  const model = [...models, ...olderModels].find(option => option.value === modelId)!;
  const send = () => { setWorking(true); setFiles([]); setDraft(""); };
  const suggest = (text: string) => { setDraft(text); input.current?.focus(); };
  const changeAgent = (id: string) => {
    setAgent(id);
    setModel(modelsByAgent[id]![0]!.value);
  };
  return <div className="tc-example">
    <input type="file" multiple aria-label="Upload a file" hidden ref={upload} onChange={event => {
      attach(Array.from(event.currentTarget.files ?? [], file => file.name));
      event.currentTarget.value = "";
    }} />
    <ChatComposer value={draft} onValueChange={setDraft} inputProps={{ ref: input }} onSend={send}
      motion={motion} canSend={!failedFile && Boolean(draft.trim() || files.length)}
      error={failedFile ? "Upload failed. Retry or remove the file." : undefined}
      running={working ? { status: `${agent.label} is working`, onStop: () => setWorking(false) } : undefined}
      attachments={failedFile ? files.map(file => <span className="tc-file" key={file.id}>
        <span>{file.name}</span>
        {file.id === failedFile && <button type="button" onClick={() => setFailedFile(undefined)}>Retry</button>}
        <button type="button" aria-label={`Remove ${file.name}`} onClick={() => {
          setFiles(current => current.filter(item => item.id !== file.id));
          if (file.id === failedFile) setFailedFile(undefined);
        }}>×</button>
      </span>) : undefined}
      files={files.map(file => ({ ...file, onRemove: () => setFiles(current => current.filter(item => item.id !== file.id)) }))}
      editor={controlState === "custom" ? <textarea aria-label="Custom editor" value={draft} onChange={event => setDraft(event.target.value)} /> : undefined}
      actions={controlState === "custom" ? <Button disabled={!draft.trim() || working} onClick={send}>Publish note</Button> : undefined}
      attachMenu={controlState !== "none" && <ComposerAttachMenu actions={[
        { id: "upload", icon: <Paperclip size={18} />, label: "Files and photos", description: "From your computer", onSelect: () => upload.current?.click() },
      ] } recent={controlState === "empty-recents" ? [] : [{ id: "notes", label: "notes.md", description: "Yesterday", onSelect: () => attach(["notes.md"]) }]} />}
      controls={controlState !== "none" && <ComposerControls
        effortPicker={controlState === "no-effort" ? null : controlState === "locked" ? <span>Survey policy locks reasoning at Deep</span> :
          controlState === "custom-effort" ? <SegmentedControl aria-label="Review depth" value={detail}
            options={detailLevels} onValueChange={setDetail} /> : undefined}
        effortLabel={controlState === "locked" ? "Deep" : controlState === "custom-effort" ? detailLevels.find(level => level.value === detail)?.label : undefined} layout={layout} agent={agent} modelLabel={controlState === "unavailable" ? "Archived coastal observation model · unavailable" : model.label} modelProvider={model.provider} effort={effort} onEffortChange={setEffort}
        agentPicker={<ComposerAgentTiles agents={agents} value={agentId} onChange={changeAgent} />}
        modelPicker={<ComposerModelPicker options={controlState === "unavailable" ? [...models, { value: "archived", label: "Archived coastal observation model", disabled: true, description: "Unavailable for this workspace" }] : models} olderModels={olderModels} value={controlState === "unavailable" ? "archived" : modelId} onChange={setModel} />} />} />
    <div className="tc-suggestions">
      <ChatSuggestionRow app="github" time="≈ 20 min" cost="$0.12" onClick={() => suggest("Review the latest changes to the field report on GitHub.")}>
        Review the changes to <b>the field report</b> on GitHub
      </ChatSuggestionRow>
      <ChatSuggestionRow app="slack" time="≈ 10 min" cost="$0.08" onClick={() => suggest("Draft a Slack update for the survey team.")}>
        Draft a Slack update for <b>the survey team</b>
      </ChatSuggestionRow>
      <ChatSuggestionRow app="google-drive" time="≈ 5 min" cost="$0.04" onClick={() => suggest("Summarize yesterday’s field notes from Google Drive.")}>
        Summarize yesterday’s <b>field notes</b> from Google Drive
      </ChatSuggestionRow>
    </div>
    <RunningWorkStrip title="Comparing the survey team’s field samples across three coastal habitats" detail="12:41 of 1 h · $0.31 of $2.00 · 3 agents"
      motion={motion} agents={team} compactDetail="12:41 · $0.31 / $2.00"
      action={<Button size="sm" variant="secondary" aria-expanded={workOpen} aria-label={workOpen ? "Close play" : "Open the play"} onClick={() => setWorkOpen(open => !open)}>
        <span className="sm:hidden">{workOpen ? "Close" : "Open"}</span><span className="hidden sm:inline">{workOpen ? "Close play" : "Open the play"}</span>
      </Button>} />
    {workOpen && <p role="status">OpenCode, Codex and Claude Code are comparing the latest samples with yesterday’s field report.</p>}
  </div>;
}

export const draftStates = [
  "empty", "whitespace", "focus", "typed", "multiline", "mention", "completion", "ime",
  "attachment", "uploading", "failed", "removal", "disabled", "submitting", "running",
  "stopping", "queued", "rejected", "acknowledged",
] as const;
type DraftState = typeof draftStates[number];
type Variant = NonNullable<import("./composer").ChatComposerProps["variant"]>;
const contexts = { chat: "Field survey", post: "Audience · Survey team", command: "~/field-survey", reply: "Reply to · Habitat report" };
const savedDraft = "Review the shoreline observations.";

export function DraftExample({ variant, state }: { variant: Variant; state: DraftState }) {
  const initialText: Partial<Record<DraftState, string>> = { empty: "", whitespace: "   ", focus: "", attachment: "", acknowledged: "", running: "",
    stopping: "", multiline: Array(24).fill(savedDraft).join("\n"), mention: "@Survey-team ", ime: "海", completion: "/sur" };
  const [text, setText] = useState(initialText[state] ?? savedDraft);
  const [file, setFile] = useState(["attachment", "uploading", "failed", "removal", "rejected"].includes(state));
  const [upload, setUpload] = useState(state === "failed" ? "failed" : state === "uploading" ? "uploading" : "ready");
  const [phase, setPhase] = useState<string>(["running", "queued"].includes(state) ? "running" : state);
  const [completion, setCompletion] = useState(state === "completion");
  const [count, setCount] = useState(0);
  const revision = useRef(0);
  const submitted = useRef<number | null>(state === "submitting" ? 0 : null);
  const change = (next: string) => { revision.current++; setText(next); };
  const changeFile = (next: boolean) => { revision.current++; setFile(next); setUpload("ready"); };
  const ready = (Boolean(text.trim()) || file) && (!file || upload === "ready") && phase !== "submitting";
  const send = () => {
    if (!ready || submitted.current !== null) return;
    submitted.current = revision.current;
    setCount(n => n + 1);
    setPhase("submitting");
  };
  const acknowledge = () => {
    if (submitted.current === revision.current) { change(""); changeFile(false); }
    submitted.current = null;
    setPhase("running");
  };
  const ticket = file && upload !== "ready" ? <div className="tc-file">
    <span>survey.csv · {upload === "failed" ? "Failed" : <span role="progressbar" aria-label="Uploading survey.csv">Uploading</span>}</span>
    <button type="button" onClick={() => setUpload(upload === "failed" ? "uploading" : "ready")}>{upload === "failed" ? "Retry" : "Finish"}</button>
    <button type="button" aria-label="Remove survey.csv" onClick={() => changeFile(false)}>×</button>
  </div> : undefined;
  return <div className="tc-example">
    <ChatComposer variant={variant} value={text} onValueChange={change} context={contexts[variant]}
      canSend={ready} onSend={send} disabled={state === "disabled"}
      error={phase === "rejected" ? "Couldn’t send. Your draft is saved. Try again." : undefined}
      inputProps={{ autoFocus: state === "focus" || state === "ime", onKeyDown: event => {
        if (completion && event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault(); change("/survey"); setCompletion(false);
        }
      } }}
      editor={state === "mention" ? <div contentEditable suppressContentEditableWarning role="textbox"
        aria-label="Mention editor" aria-multiline="true"
        ref={node => {
          if (!node || node.textContent === text) return;
          const name = "@Survey-team";
          if (text.startsWith(name)) {
            const mention = node.ownerDocument.createElement("strong");
            mention.contentEditable = "false";
            mention.textContent = name;
            node.replaceChildren(mention, text.slice(name.length));
          } else {
            node.textContent = text;
          }
        }}
        onInput={event => change(event.currentTarget.textContent ?? "")}
        onKeyDown={event => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 ||
              (variant === "post" && !event.ctrlKey && !event.metaKey)) return;
          event.preventDefault(); if (!event.repeat && phase !== "running" && phase !== "stopping") send();
        }} /> : undefined}
      files={file ? [{ id: "survey", name: "survey.csv", onRemove: () => changeFile(false) }] : []} attachments={ticket}
      running={phase === "running" || phase === "stopping" ? {
        status: phase === "running" ? "Working" : "Stopping", onStop: () => setPhase("stopping"),
      } : undefined}
      controls={phase === "submitting" ? <span role="status">Sending…</span> : phase === "acknowledged" ? <span role="status">Sent</span> : completion ? <button type="button" onClick={() => { change("/survey"); setCompletion(false); }}>/survey</button> : undefined}
      attachMenu={<ComposerAttachMenu label={`Add to ${variant}`} actions={[{ id: "survey", label: "Attach survey.csv", onSelect: () => changeFile(true) }]} />}
    />
    {phase === "submitting" && <div role="group" aria-label="Simulated response">
      <Button onClick={acknowledge}>Acknowledge</Button>
      <Button onClick={() => { submitted.current = null; setPhase("rejected"); }}>Reject</Button>
    </div>}
    {phase === "stopping" && <Button onClick={() => setPhase("acknowledged")}>Finish stopping</Button>}
    <output className="sr-only" aria-label="Submission count">{count}</output>
  </div>;
}

export function TerminalExample() {
  const [history, setHistory] = useState<string[]>([]);
  const [command, setCommand] = useState("");
  return <div className="tc-example">
    <TerminalInput value={command} onChange={event => setCommand(event.target.value)} placeholder="Enter a command…"
      onKeyDown={event => {
        if (event.key === "ArrowUp") {
          event.preventDefault(); setCommand(history.at(-1) ?? "");
        } else if (event.key === "Enter" && command === "/sur" && !event.nativeEvent.isComposing) {
          event.preventDefault(); setCommand("/survey");
        }
      }}
      onSubmit={next => { setHistory(current => [...current, next]); setCommand(""); }} />
    <output aria-label="Command history">{history.join("\n")}</output>
  </div>;
}
