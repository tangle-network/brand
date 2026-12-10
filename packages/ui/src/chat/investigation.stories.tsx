import { useState, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { TangleKnot } from "@tangle-network/brand";
import { ArrowRight, ArrowUpRight, GitBranch, Images, NotebookPen, Waves } from "lucide-react";
import { Button } from "../primitives/button";
import { AgentTimeline, type AgentTimelineItem } from "./agent-timeline";
import { WorkFigure, WorkReportSpread } from "./work-figure";
import { WorkHandoff } from "./work-handoff";
import { WorkReader } from "./work-reader";
import "./investigation.stories.css";

export default { title: "Chat/Investigation", parameters: { layout: "fullscreen" } } satisfies Meta;

const plates = [
  { file: "rose", name: "The polar eye", id: "PIA14944", title: "The Rose", alt: "Red and violet cloud bands spiral into the dark eye of Saturn’s polar storm.", credit: "NASA/JPL-Caltech/Space Science Institute", href: "https://science.nasa.gov/resource/the-rose/" },
  { file: "hex", name: "The hexagon", id: "PIA17652", title: "Saturn’s streaming hexagon", alt: "Wide polar projection of a blue-violet hexagon, with the compact vortex at its center.", credit: "NASA/JPL-Caltech/SSI/Hampton University", href: "https://www.nasa.gov/image-article/full-view-saturns-streaming-hexagon/" },
] as const;

const workers = [
  { name: "Image analyst", icon: Images, assignment: "Identify the eye and the surrounding jet in the two observations.", tool: "Read PIA14944", result: "The close view resolves the eye. Its measured diameter is about 2,000 km.", events: [0, 8, 17, 29, 42], plate: 0 },
  { name: "Source reviewer", icon: Waves, assignment: "Check what the colors in the wide-field observation represent.", tool: "Read PIA17652", result: "The channels map different wavelengths. The composite distinguishes layers in the atmosphere.", events: [3, 11, 19, 35, 48], plate: 1 },
  { name: "Research lead", icon: NotebookPen, assignment: "Reconcile the two observations and write the finding.", tool: "Compare source notes", result: "The eye and the surrounding six-sided jet are distinct structures. The published colors encode measurements.", events: [0, 4, 32, 45, 54], plate: 0 },
] as const;

type View = "Field report" | "Timeline" | "Conversation";
type OpenWork = { kind: "plate"; index: number } | { kind: "worker"; index: number } | { kind: "finding" };
const views: View[] = ["Field report", "Timeline", "Conversation"];
const question = "What do Cassini’s images tell us about the storm at Saturn’s north pole?";
const answer = "A compact eye sits inside a much larger six-sided jet. The colors in these observations reveal differences in the atmosphere.";
const publicSource = (index: number) => <a href={plates[index]!.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">{plates[index]!.title} ↗</a>;

function Investigation() {
  const [view, setView] = useState<View>("Field report");
  const [plate, setPlate] = useState(0);
  const [open, setOpen] = useState<OpenWork>();
  const image = plates[plate]!;
  const inspect = (index: number) => setOpen({ kind: "plate", index });
  const worker = (index: number) => setOpen({ kind: "worker", index });
  const openFinding = () => setOpen({ kind: "finding" });
  const imageUrl = (index: number) => `/fixtures/cassini/${plates[index]!.file}.jpg`;
  const plateOptions = <div className="obs-plates" aria-label="Choose an observation">{plates.map((p, i) =>
    <button type="button" aria-pressed={i === plate} onClick={() => setPlate(i)} key={p.id}><img alt="" src={imageUrl(i)} /><span>{p.name}</span></button>
  )}</div>;
  const figure = <WorkFigure title={image.title} detail={image.credit} actions={<span className="obs-id">{image.id}</span>} onInspect={() => inspect(plate)}>
    <img className="obs-image" src={imageUrl(plate)} alt={image.alt}/>
  </WorkFigure>;

  const team = <section className="obs-team" aria-label="Research team">
    <div className="obs-section"><h2>Research team</h2><span>3 researchers</span></div>
    <div className="obs-team-list">{workers.map(({ name, icon: Icon, tool }, i) => <button type="button" key={name} onClick={() => worker(i)}>
      <Icon aria-hidden size={18}/><span><strong>{name}</strong><small>{tool}</small></span><ArrowUpRight aria-hidden size={16}/></button>)}</div>
  </section>;

  const report = <div className="obs-report">
    <div className="obs-cover"><WorkReportSpread introduction={<div className="obs-story">
      <span className="obs-source">Cassini imaging archive</span>
      <h1>Inside Saturn’s <em>polar storm</em></h1>
      <p>{answer}</p>
      <Button size="lg" onClick={openFinding}>Read the finding <ArrowRight aria-hidden size={16}/></Button>
      <dl className="obs-measures"><div><dt>Eye diameter</dt><dd>2,000 <small>km</small></dd></div><div><dt>Peak cloud speed</dt><dd>150 <small>m/s</small></dd></div></dl>
    </div>} evidence={<div className="obs-plate">{figure}{plateOptions}</div>}/></div>{team}
  </div>;

  const timeline = <section className="obs-timeline"><div className="obs-section"><span className="obs-source">Execution record</span><span>3 researchers · 15 recorded events</span></div>
    <h1>Saturn imaging <em>timeline</em></h1>
    <div className="obs-score dark" data-theme="dark"><div className="obs-axis"><span>Researcher</span><div>{[0, 15, 30, 45, 60].map(n => <span key={n}>{n}s</span>)}</div></div>
    {workers.map(({ name, icon: Icon, events, tool }, i) => <button type="button" className="obs-track" aria-label={name} key={name} onClick={() => worker(i)}>
      <span><Icon size={18}/><span><strong>{name}</strong><small>{tool}</small></span></span><span className="obs-events" aria-hidden="true">{events.map((at, j) => <i key={at} style={{left:`${at / 60 * 100}%`}} title={`${name}, event ${j+1} at ${at}s`}/>)}</span></button>)}</div>
    <div className="obs-timeline-result"><img src={imageUrl(0)} alt=""/><div><span className="obs-source">Saved finding</span><h2>Inside Saturn’s polar storm</h2><p>{answer}</p></div><Button variant="outline" onClick={openFinding}>Read finding <ArrowRight size={15}/></Button></div></section>;

  const conversation = <section className="obs-conversation"><div><span className="obs-source">Research conversation</span>
    <h1>The north pole,<br/><em>in two views.</em></h1>
    <AgentTimeline className="p-0" items={[{id:"question",kind:"message",role:"user",content:question},{id:"answer",kind:"message",role:"assistant",content:answer}]}/>
    <WorkHandoff title="Image analyst" description={workers[0].result} icon={<GitBranch size={18}/>} onOpen={() => worker(0)}/>
    <Button variant="link" onClick={openFinding}>Read the source note <ArrowRight size={15}/></Button>
    </div><aside>{figure}{plateOptions}</aside></section>;

  let readerTitle = "", content: ReactNode, meta: ReactNode;
  if (open?.kind === "worker") {
    const w = workers[open.index]!;
    readerTitle = w.name; meta = "Illustrative conversation";
    const items: AgentTimelineItem[] = [{id:"assignment",kind:"message",role:"user",content:w.assignment},
      {id:"source",kind:"tool",call:{id:"read",type:"read",label:w.tool,status:"success",output:w.result}},
      {id:"result",kind:"message",role:"assistant",content:w.result}];
    content = <><AgentTimeline className="p-0" items={items}/><p className="mt-6 text-sm">{publicSource(w.plate)}</p></>;
  } else if (open?.kind === "plate") {
    const p = plates[open.index]!;
    readerTitle = p.title; meta = p.id;
    content = <WorkFigure title={p.id} detail={p.credit} actions={publicSource(open.index)}>
      <img alt={p.alt} src={imageUrl(open.index)} className="block h-auto w-full"/>
    </WorkFigure>;
  } else if (open?.kind === "finding") {
    readerTitle = "Inside Saturn’s polar storm"; meta = "Research note";
    content = <article><h1>Two structures at the pole</h1><p>{answer}</p><h2>The eye</h2>
      <p>Cassini’s close view resolves the central vortex. NASA reports an eye roughly 2,000 kilometers across and cloud speeds reaching 150 meters per second.</p><p>{publicSource(0)}</p>
      <h2>The hexagon</h2><p>The wide view shows the surrounding six-sided jet. Its assigned colors encode the camera filters. The image alone cannot tell us how the atmosphere would look to the eye.</p><p>{publicSource(1)}</p></article>;
  }
  return <main className="obs bg-background text-foreground">
    <header className="obs-bar"><span className="obs-brand"><TangleKnot size={24} label=""/><b>Disco</b><i>/</i> Investigations</span><span className="obs-example">Illustrative investigation</span></header>
    <nav className="obs-nav" aria-label="Investigation views">{views.map(v => <button key={v} type="button" aria-current={view === v ? "page" : undefined} onClick={() => setView(v)}>{v}</button>)}</nav>
    {view === "Field report" ? report : view === "Timeline" ? timeline : conversation}
    <WorkReader title={readerTitle} meta={meta} kind={open?.kind === "finding" ? "document" : "conversation"} open={Boolean(open)} onOpenChange={isOpen => { if (!isOpen) setOpen(undefined); }}>{content}</WorkReader>
  </main>;
}
export const Cassini: StoryObj = { render: () => <Investigation/> };
