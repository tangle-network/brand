import { ProductMark } from "../primitives/product-mark";
import { useLayoutEffect, useRef, useState } from "react";
import { Paperclip } from "lucide-react";
import { TerminalInput } from "../primitives/terminal-display";
import { Button } from "../primitives/button";
import { thinkingStops } from "./thinking";
import {
  type ChatWorkMotion, type ComposerChoice, ChatComposer, ChatSuggestionRow, ComposerAgentTiles, ComposerAttachMenu, ComposerControls,
  ChoiceList, ComposerChoicePicker, ComposerModelPicker, RunningWorkStrip,
} from "./composer";

// Story fixtures only. Products supply their agents, models, prices and dates. The levels come from the agent and model.
const harnesses = [
  { value: "opencode", label: "OpenCode" },
  { value: "codex", label: "Codex" },
  { value: "claude-code", label: "Claude Code" },
] as const;
const runners = [...harnesses, { value: "kimi-code", label: "Kimi Code" }, { value: "openclaw", label: "OpenClaw" }] as const;
type Runner = (typeof runners)[number]["value"];
const crew = ["Disco", "Lead", "Critic", "Scout"].map(label => ({ label, value: label.toLowerCase() }));
/** A long list, with a one-word name, a long name and a name with no space to break at. */
export const manyAgents = ["Disco", "Matinee", "Shoreline survey lead", "Counterexamplehunter", "Critic", "Scout", "Proof reader", "Archivist", "Night watch", "Figures", "Second opinion", "Editor", "Translator", "Bookkeeper"]
  .map(label => ({ label, value: label.toLowerCase().replaceAll(" ", "-") }));
const glm = { value: "zai/glm-5.3", label: "GLM 5.3", provider: "zai", makerLabel: "Z.ai", price: "$0.60/M" };
const gpt = { value: "openai/gpt-5.2", label: "GPT-5.2", provider: "openai", makerLabel: "OpenAI", price: "$10/M" };
const astra = { ...gpt, value: "openai/gpt-6.3-astra", label: "GPT-6.3 Astra" };
const opus = { value: "anthropic/claude-opus-5-5", label: "Claude Opus 5.5", provider: "anthropic", makerLabel: "Anthropic", price: "$5/M" };
const llama = { value: "meta/llama-3.3-70b-instruct", label: "Llama 3.3 70B", provider: "meta", makerLabel: "Meta", price: "$0.20/M" };
const sonnet = { value: "anthropic/claude-sonnet-4-5", label: "Claude Sonnet 4.5", provider: "anthropic", makerLabel: "Anthropic", price: "$3/M" };
const kimi = { value: "moonshot/kimi-k3", label: "Kimi K3", provider: "moonshot", makerLabel: "Moonshot AI", price: "$0.90/M" };
const deepseek = { value: "deepseek/v4", label: "DeepSeek V4", provider: "deepseek", makerLabel: "DeepSeek", price: "$0.40/M" };
const older = [
  { ...glm, value: "zai/glm-5.1", label: "GLM 5.1", leaving: "23 Dec" },
  { ...kimi, value: "moonshot/kimi-k2.5", label: "Kimi K2.5" },
  { ...sonnet, value: "anthropic/claude-opus-5", label: "Claude Opus 5", leaving: "23 Dec" },
  { ...gpt, value: "openai/gpt-6.2-sol", label: "GPT-6.2 Sol" },
  { ...deepseek, value: "deepseek/v3.2", label: "DeepSeek V3.2", leaving: "9 Jan" },
  { ...gpt, value: "openai/gpt-4.1-mini", label: "GPT-4.1 mini", leaving: "9 Jan" },
];
const modelsByHarness: Record<Runner, typeof glm[]> = {
  opencode: [glm, kimi, sonnet, gpt, astra, deepseek, llama], codex: [gpt, astra], "claude-code": [opus, sonnet, llama],
  "kimi-code": [kimi], openclaw: [opus, glm, gpt],
};
const thinks = (id: string) => id !== llama.value;
// One agent has each of these. Another agent that runs the same model offers to go there.
const modes = [
  { id: "ultracode", harness: "claude-code", models: [opus.value, sonnet.value], label: "Ultracode", description: "Splits big tasks among helpers and checks their work" },
  { id: "ultra", harness: "codex", models: [astra.value], label: "Ultra", description: "Thinks hardest and hands parts of the task to helpers", level: "ultracode", setsThinking: true },
  { id: "persistent", harness: "codex", models: [astra.value], label: "Persistent", description: "Keeps working on a long task until it is done", setsThinking: true },
] as const;
const team = harnesses.map(agent => agent.value);
const isRunner = (id: string): id is Runner => runners.some(runner => runner.value === id);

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

export function ComposerExample({ showcase = false, openingWork = !showcase, focusDraft = false, initialModel = glm.value, motion = "spring", layout = "grouped", initialFile = "", initiallyWorking = false, initialDraft = "", controlState = "default", initialHarness = "opencode", initialThinking = "medium", failFirstUpload = false, started = false, twoRows = false, oneRowWhileEmpty = false, initialAgents }: {
  /** The chat has messages, so another agent starts a new chat. */
  started?: boolean;
  /** The words above, larger controls below, and joined logos for who answers. */
  twoRows?: boolean;
  /** One row while the box is empty and nobody uses it. */
  oneRowWhileEmpty?: boolean;
  initialModel?: string;
  showcase?: boolean;
  openingWork?: boolean;
  focusDraft?: boolean;
  initialHarness?: Runner;
  initialThinking?: string;
  failFirstUpload?: boolean;
  initialAgents?: readonly ComposerChoice[];
  initialDraft?: string;
  controlState?: "default" | "none" | "custom" | "empty-recents" | "unavailable";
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
  const [agents, setAgents] = useState<ComposerChoice[]>([...(initialAgents ?? (showcase ? crew : harnesses))]);
  const [agentId, setAgent] = useState(showcase ? "disco" : "opencode");
  const [harnessId, setHarness] = useState<Runner>(initialHarness);
  const [modelId, setModel] = useState(initialModel);
  const [mode, setMode] = useState<string>();
  const [wish, setWish] = useState(initialThinking);
  const upload = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const agent = agents.find(option => option.value === agentId)!;
  const models = modelsByHarness[harnessId];
  const olderModels = harnessId === "opencode" ? older : [];
  const model = [...models, ...olderModels].find(option => option.value === modelId)!;
  const pair = { harness: harnessId, model: { id: modelId, supportsReasoning: thinks(modelId) } };
  const send = () => { setWorking(true); setFiles([]); setDraft(""); };
  const suggest = (text: string) => { setDraft(text); input.current?.focus(); };
  const changeHarness = (id: string) => {
    if (!isRunner(id)) return;
    setHarness(id);
    const available = modelsByHarness[id];
    if (!available.some(option => option.value === modelId)) setModel(available[0]!.value);
  };
  const changeAgent = (id: string) => {
    setAgent(id);
    if (!showcase && isRunner(id)) {
      setHarness(id);
      setModel(modelsByHarness[id][0]!.value);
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
    <ChatComposer twoRows={twoRows} oneRowWhileEmpty={oneRowWhileEmpty} value={draft} onValueChange={setDraft} inputProps={{ ref: input, autoFocus: focusDraft }} onSend={send}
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
        { id: "upload", icon: <Paperclip size={18} />, label: "Files and photos", description: "Pictures, spreadsheets, recordings and documents from your computer", onSelect: () => upload.current?.click() },
      ] } recent={controlState === "empty-recents" ? [] : [{ id: "notes", label: "notes.md", description: "Yesterday", onSelect: () => attach(["notes.md"]) }]} />}
      controls={controlState !== "none" && <ComposerControls
        layout={layout} agent={agent} modelLabel={controlState === "unavailable" ? "Archived coastal observation model · unavailable" : model.label} modelProvider={model.provider}
        thinking={{ wish, onWishChange: setWish, ...pair, stops: thinkingStops(pair), harnessLabel: runners.find(runner => runner.value === harnessId)?.label }}
        estimate={<>About <span>40s</span> and <span>$0.04</span> a reply</>}
        harness={{ value: harnessId, options: [...runners], onChange: changeHarness, note: started ? "Another agent starts a new chat. This one stays as it is." : undefined }}
        modes={modes.filter(row => row.models.some(id => id === modelId) && !(row.id === "ultra" && harnessId === "codex")).map(row => ({
          ...row, on: mode === row.id && harnessId === row.harness, onChange: on => {
            if (row.id === "ultra") setWish(row.level);
            else setMode(on ? row.id : undefined);
            if (on) setHarness(row.harness);
          },
          description: started && row.harness !== harnessId ? `${row.description}. Starts a new chat.` : row.description,
          agent: row.harness === harnessId ? undefined : runners.find(runner => runner.value === row.harness),
        }))}
        agentPicker={<ComposerAgentTiles agents={agents} value={agentId} onChange={changeAgent} onNew={newAgent} />}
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

/** The list by itself, in each state it can be in. */
export function ChoiceListExample({ state = "ready", kind = "model" }: { state?: "ready" | "loading" | "failed" | "empty"; kind?: "agent" | "model" }) {
  const [value, setValue] = useState(kind === "model" ? deepseek.value : "opencode");
  const [failed, setFailed] = useState(state === "failed");
  const recommended = [deepseek, glm, kimi].map(model => ({ ...model, description: "Available" }));
  return <div className="tc-choices-panel w-[424px] max-w-full"><ChoiceList kind={kind} value={value} onChange={setValue}
    options={state === "empty" ? [] : kind === "agent" ? [...runners] : recommended}
    groups={state === "empty" || kind === "agent" ? [] : [
      { key: "openai", label: "OpenAI", options: [{ ...gpt, description: "Available" }, { ...astra, description: "Not available right now", disabled: true }] },
      { key: "anthropic", label: "Anthropic", options: [{ ...opus, label: "Claude Opus 5.5 for long and careful reading", description: "Available" }, sonnet] },
      { key: "meta", label: "Meta", options: [{ ...llama, description: "Not available right now", disabled: true }] },
    ]} loading={state === "loading"} error={failed ? "" : null} onRetry={() => setFailed(false)}
    footer={kind === "model" ? <>Paid from your balance</> : undefined} /></div>;
}

/** The same list behind a form's fields. */
export function ChoiceFieldsExample() {
  const [model, setModel] = useState(deepseek.value);
  const [agent, setAgent] = useState("opencode");
  return <div className="grid gap-4">
    <ComposerModelPicker appearance="field" aria-label="Model" value={model} onChange={setModel} options={[deepseek, glm, kimi, gpt].map(choice => ({ ...choice, description: "Available" }))} />
    <ComposerChoicePicker kind="agent" appearance="field" aria-label="Runs on" value={agent} onChange={setAgent} options={[...runners]} />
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
