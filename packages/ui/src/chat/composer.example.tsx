import { useRef, useState } from "react";
import { Paperclip } from "lucide-react";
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

export function ComposerExample({ motion = "spring", layout = "strip", initialFile = "", initiallyWorking = false }: {
  motion?: "spring" | "orbit" | "still";
  layout?: "strip" | "grouped";
  initialFile?: string;
  initiallyWorking?: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<{ id: string; name: string }[]>(initialFile ? [{ id: "initial", name: initialFile }] : []);
  const fileSequence = useRef(0);
  const attach = (names: string[]) => {
    const added = names.map(name => ({ name, id: String(++fileSequence.current) }));
    setFiles(current => [...current, ...added]);
  };
  const [working, setWorking] = useState(initiallyWorking);
  const [workOpen, setWorkOpen] = useState(false);
  const [agentId, setAgent] = useState("opencode");
  const [modelId, setModel] = useState(glm.value);
  const [effort, setEffort] = useState<ComposerEffort>(2);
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
      motion={motion}
      running={working ? { status: `${agent.label} is working`, onStop: () => setWorking(false) } : undefined}
      files={files.map(file => ({ ...file, onRemove: () => setFiles(current => current.filter(item => item.id !== file.id)) }))}
      attachMenu={<ComposerAttachMenu actions={[
        { id: "upload", icon: <Paperclip size={18} />, label: "Files and photos", description: "From your computer", onSelect: () => upload.current?.click() },
      ]} recent={[{ id: "notes", label: "notes.md", description: "Yesterday", onSelect: () => attach(["notes.md"]) }]} />}
      controls={<ComposerControls layout={layout} agent={agent} modelLabel={model.label} modelProvider={model.provider} effort={effort} onEffortChange={setEffort}
        agentPicker={<ComposerAgentTiles agents={agents} value={agentId} onChange={changeAgent} />}
        modelPicker={<ComposerModelPicker options={models} olderModels={olderModels} value={modelId} onChange={setModel} />} />} />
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
