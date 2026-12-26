import { useState } from "react";
import { ChatComposer, ChoicePanel, ComposerAttachMenu, type ChoicePanelProps, type ComposerChoice } from "./composer";

// Story fixtures only. Products supply their agents, plans, models, prices and programs.
const crew = [
  ["Disco", "Plans and starts research"],
  ["Research lead", "Turns a question into one investigation"],
  ["Harbour survey reader", "Compares depth readings and maps"],
  ["Trial report reader", "Checks what a trial really measured"],
  ["Tide table keeper", "Keeps tide and current tables"],
  ["Proof checker", "Looks for the gap in a proof"],
  ["Bridge load tester", "Runs load cases on small bridges"],
  ["Soil sample sorter", "Groups soil samples by site"],
  ["Keeper of quarterly harbour survey notes", "Writes up each quarter’s survey"],
  ["Bird count helper", "Adds up counts from many sites"],
  ["Old map reader", "Reads place names on old maps"],
  ["Battery cell tester", "Compares cells by age and heat"],
  ["Recipe tester", "Tries one change at a time"],
  ["Glass maker", "Looks for clearer, tougher glass"],
  ["River gauge watcher", "Reads gauges and spots odd ones"],
  ["Chess endgame tutor", "Explains why a move wins"],
  ["Wind farm planner", "Places turbines on real ground"],
  ["Letter archivist", "Dates letters from their words"],
  ["Cell image counter", "Counts cells in microscope images"],
  ["Traffic light tuner", "Shortens queues at crossings"],
  ["Variable star watcher", "Finds stars that change brightness"],
  ["Fabric strength tester", "Pulls weaves until they tear"],
  ["Ice core reader", "Reads years from ice layers"],
  ["Drone frame designer", "Makes frames lighter"],
  ["Food price watcher", "Follows prices town by town"],
  ["Type designer", "Draws letters for small screens"],
  ["Coral reef mapper", "Maps reefs from dive photos"],
  ["Timetable planner", "Finds connections that fail"],
  ["Street noise listener", "Measures noise by hour"],
  ["Paint chemist", "Tests paints in sun and rain"],
  ["Kite designer", "Tries shapes in light wind"],
  ["Beehive listener", "Hears when a hive is unwell"],
  ["Water well tester", "Checks wells for salt"],
  ["Dance notation writer", "Writes steps as symbols"],
  ["Solar roof planner", "Works out panels for a roof"],
  ["Salt crystal grower", "Grows crystals and logs each day"],
  ["Poem translator", "Keeps the rhythm of a poem"],
  ["Crane path planner", "Plans lifts around obstacles"],
  ["Fern identifier", "Names ferns from photos"],
  ["Clock repair helper", "Finds the worn part"],
];
const agents: ComposerChoice[] = crew.map(([label, description]) => ({ value: label!.toLowerCase().replaceAll(" ", "-"), label: label!, description }));
const longName = "Mathematical proof checker for tiling, packing and covering problems in three dimensions";
const model = (value: string, label: string, read: number, write: number): ComposerChoice => ({ value, label, price: { in: read, out: write } });
const paid = [
  model("google/gemini-4-argon", "Gemini 4 Argon", 4, 20), model("google/gemini-4-carbon", "Gemini 4 Carbon", 4, 20),
  model("google/gemini-4-neon", "Gemini 4 Neon", 3, 15), model("xai/grok-4.7", "Grok 4.7", 2, 6),
  model("google/gemini-4-hydrogen", "Gemini 4 Hydrogen", 1.5, 7.5), model("google/gemini-3.8-flash", "Gemini 3.8 Flash", .75, 3.75),
  model("deepseek/deepseek-v4.1-flash", "DeepSeek V4.1 Flash", .45, 1.8), model("google/gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite", .3, 2.5),
];
const flash = "deepseek/deepseek-v4.1-flash";
const plans: ComposerChoice[] = [
  { value: "plan/glm-5.4", label: "GLM-5.4", provider: "zai", description: "On your GLM Coding Plan" },
  { value: "plan/kimi-k3.1-pro", label: "Kimi K3.1 Pro", provider: "moonshot", description: "On your Kimi Code plan" },
  { value: "plan/deepseek-v4-pro", label: "DeepSeek V4 Pro", provider: "deepseek", description: "On your DeepSeek plan" },
];
const programs: ComposerChoice[] = [
  { value: "opencode", label: "OpenCode", description: "The usual choice" }, { value: "claude-code", label: "Claude Code" }, { value: "codex", label: "Codex" },
  { value: "kimi-code", label: "Kimi Code" }, { value: "pi", label: "Pi" }, { value: "prime-agent", label: "Prime Agent" }, { value: "amp", label: "Amp" },
];

export interface PanelExampleProps {
  /** How many agents there are. None is a chat with one agent. */
  crew?: number;
  twins?: boolean; long?: boolean; plans?: boolean;
  /** Its one agent runs here without some of its parts. */
  without?: boolean;
  state?: "ready" | "empty" | "stopped" | "gone" | "loading" | "failed" | "none";
  /** Names of the thinking levels, longer than usual. */
  levels?: readonly string[];
  /** A new chat has its box in the middle of the page. */
  middle?: boolean;
  onChoose?: (kind: string, value: string) => void;
}

export function ChoicePanelExample({ crew: size = 4, twins, long, without, plans: owned, state = "ready", levels, middle, onChoose }: PanelExampleProps) {
  const [draft, setDraft] = useState("");
  const [agent, setAgent] = useState(long ? "trial-report-reader" : "disco");
  const [chosen, setModel] = useState(flash);
  const [program, setProgram] = useState("opencode");
  const [wish, setWish] = useState("medium");
  const say = (what: string) => onChoose?.("opened", what);
  const empty = state === "empty", stopped = state === "stopped";
  const own = owned ? plans : [];
  const add: ComposerChoice = { value: "add", label: "Add a plan or key", description: "Kimi, GLM, Claude, OpenAI and more", onOpen: () => say("add") };
  const balance = paid.map(choice => stopped && choice.value === flash ? { ...choice, disabled: true, trouble: "Not answering right now" } : empty ? { ...choice, disabled: true } : choice);
  const locked: ComposerChoice[] = ["Claude Opus 5.6", "Claude Sonnet 5.6", "Claude Haiku 5.5"].map(label => ({
    value: `locked:${label}`, label, provider: "anthropic", description: "Needs your own Anthropic key", icon: undefined, searchOnly: true, onOpen: () => say(label) }));
  const groups = [
    { key: "own", options: own }, ...(empty && !own.length ? [{ key: "add", options: [add] }] : []),
    { key: "balance", options: balance, ...(empty ? { label: "Your balance is empty", action: { label: "Add balance", onPress: () => say("billing") } }
      : { label: "From your Tangle balance", unit: "per million tokens" }) },
    { key: "last", options: [...(empty && !own.length ? [] : [add]), ...locked] },
  ];
  const choose = (kind: string, set: (value: string) => void) => (value: string) => { set(value); onChoose?.(kind, value); };
  const shown = agents.slice(0, size).map((choice, at) => twins && at === 2 ? { ...choice, label: "Research lead", description: "Weighs trial reports side by side" }
    : long && at === 3 ? { ...choice, label: longName } : choice);
  const alone = { ...agents[2]!, ...(without && { trouble: "Here without its connected tools and helpers" }) };
  const trouble: ChoicePanelProps["trouble"] = state === "gone" ? { label: "Go on in a new chat", onPress: () => say("branch") }
    : state === "none" ? { line: "No model can answer right now.", label: "Add a plan or key", onPress: () => say("add") }
    : empty && !chosen.startsWith("plan/") ? { line: "Your balance is empty", ...(own[0] ? { label: `Use ${own[0].label} on your plan`, onPress: () => setModel(own[0]!.value) } : { label: "Add balance", onPress: () => say("billing") }) }
    : stopped && chosen === flash ? { label: "Use Gemini 3.8 Flash instead", price: { in: .75, out: 3.75 }, onPress: () => setModel("google/gemini-3.8-flash") } : undefined;
  return <ChatComposer twoRows value={draft} onValueChange={setDraft} onSend={() => setDraft("")} placeholder={middle ? "Ask a question or describe a project…" : "Write a message…"}
    attachMenu={<ComposerAttachMenu actions={[{ id: "files", label: "Attach files", onSelect: () => {} }]} />}
    controls={<ChoicePanel agent={{ value: size ? agent : alone.value, options: size ? shown : [alone], onChange: choose("agent", setAgent) }} onNewAgent={size ? () => say("new agent") : undefined}
      model={{ value: state === "none" ? "" : chosen, groups: state === "none" ? [] : groups, onChange: choose("model", setModel), loading: state === "loading",
        error: state === "failed" ? "Your models didn’t load." : null, onRetry: () => say("retry") }}
      program={{ value: program, options: programs, onChange: choose("program", setProgram) }} trouble={trouble}
      gone={state === "gone" ? { value: "amp", label: "Amp", trouble: "Disco no longer runs it" } : undefined}
      thinking={{ wish, onWishChange: setWish, stops: levels ?? ["auto", "off", "low", "high", "max"] }} />} />;
}
