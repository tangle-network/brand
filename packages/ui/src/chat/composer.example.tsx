import { useRef, useState } from "react";
import { Bot, CircuitBoard, Compass, FileText, Layers, Paperclip, Search, Users, X } from "lucide-react";
import { Button } from "../primitives/button";
import {
  ChatComposer, ChatSuggestionRow, ComposerAgentTiles, ComposerAttachMenu, ComposerControls,
  ComposerModelPicker, RunningWorkStrip, type ChatComposerProps, type ComposerEffort,
} from "./composer";

const agents = [
  { value: "scout", label: "Scout", icon: <Compass aria-hidden className="tc-example-avatar" /> },
  { value: "lead", label: "Lead", icon: <Bot aria-hidden className="tc-example-avatar" /> },
  { value: "reader", label: "Reader", icon: <Search aria-hidden className="tc-example-avatar" /> },
];
const models = [
  { value: "atlas", label: "Atlas", icon: <CircuitBoard aria-hidden size={18} />, description: "$0.60/M" },
  { value: "swift", label: "Swift", icon: <CircuitBoard aria-hidden size={18} />, description: "$0.40/M" },
];
const older = [{ value: "atlas-1", label: "Atlas 1", description: "Leaving 23 Dec" }];
const estimates = ["10s · $0.01", "20s · $0.02", "40s · $0.04", "1m · $0.06", "2m · $0.12"];

/** Fictional session data for the standalone and integrated shell stories. */
export function ComposerExample({ layout }: Pick<ChatComposerProps, "layout">) {
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState("");
  const [working, setWorking] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  const [agentId, setAgent] = useState("scout");
  const [modelId, setModel] = useState("atlas");
  const [effort, setEffort] = useState<ComposerEffort>(2);
  const upload = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const agent = agents.find(option => option.value === agentId)!;
  const model = [...models, ...older].find(option => option.value === modelId)!;
  const send = () => { setWorking(true); setFile(""); setDraft(""); };
  const suggest = (text: string) => { setDraft(text); input.current?.focus(); };
  return <div className="tc-example">
    <input type="file" aria-label="Upload a file" hidden ref={upload} onChange={event => {
      if (event.currentTarget.files?.[0]) setFile(event.currentTarget.files[0].name);
      event.currentTarget.value = "";
    }} />
    <ChatComposer layout={layout} value={draft} onValueChange={setDraft} inputProps={{ ref: input }} onSend={send} canSend={Boolean(draft.trim() || file)}
      running={working ? { status: `${agent.label} is working`, onStop: () => setWorking(false) } : undefined}
      attachments={file ? <span className="tc-file">{file}<button type="button" aria-label={`Remove ${file}`} onClick={() => setFile("")}><X size={14} /></button></span> : undefined}
      attachMenu={<ComposerAttachMenu actions={[
        { id: "upload", icon: <Paperclip size={18} />, label: "Files and photos", description: "From your computer", onSelect: () => upload.current?.click() },
        { id: "team", icon: <Users size={18} />, label: "Research team", description: "Bring your team in", onSelect: () => setDraft("@research-team ") },
      ]} recent={[{ id: "notes", label: "notes.md", description: "Yesterday", onSelect: () => setFile("notes.md") }]} />}
      controls={<ComposerControls agent={agent} modelLabel={model.label} effort={effort} onEffortChange={setEffort}
        agentPicker={<ComposerAgentTiles agents={agents} value={agentId} onChange={setAgent} />}
        modelPicker={<ComposerModelPicker options={models} olderModels={older} value={modelId} onChange={setModel} />}
        estimate={`About ${estimates[effort]} per reply`} />} />
    <div className="tc-suggestions">
      <ChatSuggestionRow icon={<Layers size={20} />} time="≈ 20 min" cost="$0.12" onClick={() => suggest("Continue the field report and compare the latest samples.")}>
        Continue <b>the field report</b> with the latest samples
      </ChatSuggestionRow>
      <ChatSuggestionRow icon={<Users size={20} />} time="≈ 45 min" cost="$0.32" onClick={() => suggest("Ask three agents to review the findings.")}>
        Ask three agents to review <b>the findings</b>
      </ChatSuggestionRow>
      <ChatSuggestionRow icon={<FileText size={20} />} time="≈ 5 min" cost="$0.04" onClick={() => suggest("Summarize the sample notes from yesterday.")}>
        Summarize yesterday’s <b>sample notes</b>
      </ChatSuggestionRow>
    </div>
    <RunningWorkStrip title="Field sample comparison" detail="12:41 of 1 h · $0.31 of $2.00 · 3 agents"
      team={agents.map(a => <span key={a.value}>{a.icon}</span>)}
      action={<Button size="sm" variant="secondary" aria-expanded={workOpen} aria-label={workOpen ? "Close play" : "Open the play"} onClick={() => setWorkOpen(open => !open)}>
        <span className="sm:hidden">{workOpen ? "Close" : "Open"}</span><span className="hidden sm:inline">{workOpen ? "Close play" : "Open the play"}</span>
      </Button>} />
    {workOpen && <p role="status">Scout is comparing the latest samples with yesterday’s field report.</p>}
  </div>;
}
