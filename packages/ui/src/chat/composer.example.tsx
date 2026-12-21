import { ProductMark } from "../primitives/product-mark";
import { useLayoutEffect, useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { TerminalInput } from "../primitives/terminal-display";
import { SegmentedControl } from "../primitives/segmented-control";
import { Button } from "../primitives/button";
import {
  type ChatWorkMotion, type ComposerChoice, ChatComposer, ChatSuggestionRow, ComposerAgentTiles, ComposerAttachMenu, ComposerControls,
  ComposerModelPicker, RunningWorkStrip, type ComposerEffort,
} from "./composer";

// Story fixtures only. Products supply their agents, prices, dates and stops for each model and harness.
const harnesses = [
  { value: "opencode", label: "OpenCode" },
  { value: "codex", label: "Codex" },
  { value: "claude-code", label: "Claude Code" },
];
// Every runner a product can offer, each drawn with its own mark. Two cannot run here, and say why.
const allRunners: ComposerChoice[] = [
  { value: "opencode", label: "OpenCode", description: "Any model" },
  { value: "claude-code", label: "Claude Code", description: "Anthropic models" },
  { value: "codex", label: "Codex", description: "OpenAI models" },
  { value: "kimi-code", label: "Kimi", description: "Moonshot models" },
  { value: "amp", label: "Amp" },
  { value: "factory-droids", label: "Factory Droid" },
  { value: "cursor", label: "Cursor", disabled: true, description: "Connect a Cursor account first" },
  { value: "hermes", label: "Hermes" },
  { value: "pi", label: "Pi" },
  { value: "openclaw", label: "OpenClaw" },
  { value: "acp", label: "ACP", description: "Agent Client Protocol" },
  { value: "prime-agent", label: "Prime Agent", disabled: true, description: "Not offered on this plan" },
];
const crew = ["Disco", "Lead", "Critic", "Scout"].map(label => ({ label, value: label.toLowerCase() }));
const longCrew = [{ label: "Survey coordinator for the northern shore", value: "survey-coordinator" }, ...crew];
const glm = { value: "zai/glm-5.3", label: "GLM 5.3", provider: "zai", makerLabel: "Z.ai", price: "$0.60/M" };
const gpt = { value: "openai/gpt-5.2", label: "GPT-5.2", provider: "openai", makerLabel: "OpenAI", price: "$10/M" };
const sonnet = { value: "anthropic/claude-sonnet-4-5", label: "Claude Sonnet 4.5", provider: "anthropic", makerLabel: "Anthropic", price: "$3/M" };
const kimi = { value: "moonshot/kimi-k3", label: "Kimi K3", provider: "moonshot", makerLabel: "Moonshot AI", price: "$0.90/M" };
const deepseek = { value: "deepseek/v4", label: "DeepSeek V4", provider: "deepseek", makerLabel: "DeepSeek", price: "$0.40/M" };
const fable = { value: "anthropic/claude-fable-5-2", label: "Claude Fable 5.2", provider: "anthropic", makerLabel: "Anthropic", price: "$15/M" };
const older = [
  { ...glm, value: "zai/glm-5.1", label: "GLM 5.1", leaving: "23 Dec" },
  { ...kimi, value: "moonshot/kimi-k2.5", label: "Kimi K2.5" },
  { ...sonnet, value: "anthropic/claude-opus-5", label: "Claude Opus 5", leaving: "23 Dec" },
  { ...gpt, value: "openai/gpt-6.2-sol", label: "GPT-6.2 Sol" },
  { ...deepseek, value: "deepseek/v3.2", label: "DeepSeek V3.2", leaving: "9 Jan" },
  { ...gpt, value: "openai/gpt-4.1-mini", label: "GPT-4.1 mini", leaving: "9 Jan" },
];
const modelsByHarness: Record<string, typeof glm[]> = {
  opencode: [fable, glm, kimi, sonnet, gpt, deepseek], codex: [gpt], "claude-code": [fable, sonnet],
};
const commonStops = ["off", "low", "medium", "high", "xhigh"];
const stopsByHarness: Record<string, Record<string, string[]>> = {
  opencode: { [glm.value]: ["off", "medium", "high"], [sonnet.value]: [...commonStops, "ultracode"], [gpt.value]: [...commonStops, "max", "persistent"] },
  codex: { [gpt.value]: ["low", "medium", "high", "max", "persistent", "ultra"] },
  "claude-code": { [sonnet.value]: [...commonStops, "ultracode"] },
};
const team = harnesses.map(agent => agent.value);

const proofRequest = "Ask Magnetar lead to rerun the proof on Kimi K3, then /be-ambitious the write-up";

// The host's editor supplies its own mention and command chips through the existing editor slot.
function ProofDraft({ value, onChange, onSend }: { value: string; onChange: (text: string) => void; onSend: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || node.textContent === value) return;
    if (value !== proofRequest) { node.textContent = value; return; }
    const mention = node.ownerDocument.createElement("strong");
    mention.textContent = "Magnetar lead";
    mention.contentEditable = "false";
    const command = node.ownerDocument.createElement("code");
    command.textContent = "/be-ambitious";
    command.contentEditable = "false";
    node.replaceChildren("Ask ", mention, " to rerun the proof on Kimi K3, then ", command, " the write-up");
    node.focus();
    node.ownerDocument.getSelection()?.collapse(node, node.childNodes.length);
  }, [value]);
  return <div ref={ref} className="tc-proof-draft" contentEditable suppressContentEditableWarning role="textbox"
    aria-multiline="true" aria-label="Message" onInput={event => onChange(event.currentTarget.textContent ?? "")}
    onKeyDown={event => {
      if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return;
      event.preventDefault();
      if (!event.repeat) onSend();
    }} />;
}

export function ComposerExample({ showcase = false, openingWork = !showcase, focusDraft = false, initialModel = glm.value, motion = "spring", layout = "grouped", initialFile = "", initiallyWorking = false, initialDraft = "", controlState = "default", initialEffort = 2, failFirstUpload = false, agentless = false, allRunnersShown = false, longNames = false }: {
  initialModel?: string;
  /** Only a model: no agent picture in the control and no agent row in the menu. */
  agentless?: boolean;
  allRunnersShown?: boolean;
  longNames?: boolean;
  showcase?: boolean;
  openingWork?: boolean;
  focusDraft?: boolean;
  initialEffort?: ComposerEffort;
  failFirstUpload?: boolean;
  initialDraft?: string;
  controlState?: "default" | "none" | "custom" | "empty-recents" | "unavailable" | "no-effort" | "custom-effort" | "locked";
  motion?: ChatWorkMotion;
  layout?: "strip" | "grouped";
  initialFile?: string;
  initiallyWorking?: boolean;
}) {
  const [draft, setDraft] = useState(focusDraft && showcase ? proofRequest : initialDraft);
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
  const [agents, setAgents] = useState<ComposerChoice[]>(longNames ? longCrew : showcase ? crew : harnesses);
  const [agentId, setAgent] = useState(longNames ? "survey-coordinator" : showcase ? "disco" : "opencode");
  const [harnessId, setHarness] = useState("opencode");
  const [modelId, setModel] = useState(initialModel);
  const [detail, setDetail] = useState("deep-review");
  const detailLevels = [{ value: "draft-pass", label: "Draft" }, { value: "deep-review", label: "Deep" }];
  const upload = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const agent = agents.find(option => option.value === agentId)!;
  const runners = allRunnersShown ? allRunners : harnesses;
  const runnerLabel = runners.find(option => option.value === harnessId)?.label;
  const models = (modelsByHarness[harnessId] ?? modelsByHarness.opencode!).map(option => ({ ...option, runner: runnerLabel }));
  const olderModels = harnessId === "opencode" ? older.map(option => ({ ...option, runner: runnerLabel })) : [];
  const model = [...models, ...olderModels].find(option => option.value === modelId) ?? models[0]!;
  const send = () => { setWorking(true); setFiles([]); setDraft(""); };
  const suggest = (text: string) => { setDraft(text); input.current?.focus(); };
  const changeHarness = (id: string) => {
    setHarness(id);
    const available = modelsByHarness[id] ?? modelsByHarness.opencode!;
    if (!available.some(option => option.value === modelId)) setModel(available[0]!.value);
  };
  const changeAgent = (id: string) => {
    setAgent(id);
    if (!showcase && modelsByHarness[id]) {
      setHarness(id);
      setModel(modelsByHarness[id]![0]!.value);
    }
  };
  const newAgent = () => {
    const number = agents.length + 1;
    const added = { label: `Agent ${number}`, value: `agent-${number}` };
    setAgents(previous => [...previous, added]);
    setAgent(added.value);
  };
  return <div className="tc-example">
    <input type="file" multiple aria-label="Upload a file" hidden ref={upload} onChange={event => {
      attach(Array.from(event.currentTarget.files ?? [], file => file.name));
      event.currentTarget.value = "";
    }} />
    <ChatComposer value={draft} onValueChange={setDraft} inputProps={{ ref: input, autoFocus: focusDraft }} onSend={send}
      motion={motion} canSend={!failedFile && Boolean(draft.trim() || files.length)}
      error={failedFile ? "Upload failed. Retry or remove the file." : undefined}
      running={working ? { status: showcase ? <>{agent.label} is working <span className="tc-work-detail">reading proof.rs and 3 papers</span>
        <span className="tc-work-crew" aria-hidden>{crew.slice(1).map(member => <ProductMark key={member.value} name={member.label} seed={member.value} size={22} decorative />)}</span>
        <span className="tc-work-elapsed">1:12</span></> : `${agent.label} is working`, onStop: () => setWorking(false) } : undefined}
      attachments={failedFile ? files.map(file => <span className="tc-file" key={file.id}>
        <span>{file.name}</span>
        {file.id === failedFile && <button type="button" onClick={() => setFailedFile(undefined)}>Retry</button>}
        <button type="button" aria-label={`Remove ${file.name}`} onClick={() => {
          setFiles(current => current.filter(item => item.id !== file.id));
          if (file.id === failedFile) setFailedFile(undefined);
        }}>×</button>
      </span>) : undefined}
      files={files.map(file => ({ ...file, onRemove: () => setFiles(current => current.filter(item => item.id !== file.id)) }))}
      editor={showcase && focusDraft && !working ? <ProofDraft value={draft} onChange={setDraft} onSend={() => { if (draft.trim() || files.length) send(); }} /> : controlState === "custom" ? <textarea aria-label="Custom editor" value={draft} onChange={event => setDraft(event.target.value)} /> : undefined}
      actions={controlState === "custom" ? <Button disabled={!draft.trim() || working} onClick={send}>Publish note</Button> : undefined}
      attachMenu={controlState !== "none" && <ComposerAttachMenu actions={[
        { id: "upload", icon: <Paperclip size={18} />, label: "Files and photos", description: "From your computer", onSelect: () => upload.current?.click() },
      ] } recent={controlState === "empty-recents" ? [] : [{ id: "notes", label: "notes.md", description: "Yesterday", onSelect: () => attach(["notes.md"]) }]} />}
      controls={controlState !== "none" && <ComposerControls
        effortPicker={controlState === "no-effort" ? null : controlState === "locked" ? <span>Survey policy locks reasoning at Deep</span> :
          controlState === "custom-effort" ? <SegmentedControl aria-label="Review depth" value={detail}
            options={detailLevels} onValueChange={setDetail} /> : undefined}
        effortLabel={controlState === "locked" ? "Deep" : controlState === "custom-effort" ? detailLevels.find(level => level.value === detail)?.label : undefined} layout={layout} agent={agentless ? undefined : agent} modelLabel={controlState === "unavailable" ? "Archived coastal observation model · unavailable" : model.label} modelProvider={model.provider}
        thinking={{ defaultWish: commonStops[initialEffort], stops: stopsByHarness[harnessId]?.[model.value] ?? commonStops }}
        estimate={<>About <span>40s</span> and <span>$0.04</span> a reply</>}
        harness={{ value: harnessId, options: runners, onChange: changeHarness }}
        agentPicker={agentless ? undefined : <ComposerAgentTiles agents={agents} value={agentId} onChange={changeAgent} onNew={newAgent} />}
        modelPicker={<ComposerModelPicker options={controlState === "unavailable" ? [...models, { value: "archived", label: "Archived coastal observation model", disabled: true, description: "Unavailable for this workspace" }] : models} olderModels={olderModels} value={controlState === "unavailable" ? "archived" : modelId} onChange={setModel} />} />} />
    {openingWork && <><div className="tc-suggestions">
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
    {workOpen && <p role="status">OpenCode, Codex and Claude Code are comparing the latest samples with yesterday’s field report.</p>}</>}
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

export function DraftExample({ variant, state, draft }: { variant: Variant; state: DraftState; draft?: string }) {
  const initialText: Partial<Record<DraftState, string>> = { empty: "", whitespace: "   ", focus: "", attachment: "", acknowledged: "", running: "",
    stopping: "", multiline: Array(24).fill(savedDraft).join("\n"), mention: "@Survey-team ", ime: "海", completion: "/sur" };
  const [text, setText] = useState(draft ?? initialText[state] ?? savedDraft);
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
