import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Card } from "../primitives/card";
import { EmptyState } from "../primitives/empty-state";
import {
  CableKnotGlyph, ClockGlyph, ComputerGlyph, GaugeGlyph, GearTrainGlyph, LampGlyph,
  LoomGlyph, MachineRackGlyph, PaperTicketGlyph, PlugGlyph, PressGlyph, ValveGlyph,
  glyphForKind, type WorkshopKind,
} from "./index";
import "./workshop-glyphs.stories.css";

const meta = {
  title: "Illustration/Workshop glyphs",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const machines = [
  ["Bench lamp", LampGlyph], ["Desk computer", ComputerGlyph], ["Pressure gauge", GaugeGlyph],
  ["Gear train", GearTrainGlyph], ["Cable knot", CableKnotGlyph], ["Paper ticket", PaperTicketGlyph],
  ["Paper press", PressGlyph], ["Machine rack", MachineRackGlyph], ["Cable plug", PlugGlyph],
  ["Bench clock", ClockGlyph], ["Loom", LoomGlyph], ["Valve", ValveGlyph],
] as const;

function Sheet({ startMoving }: { startMoving: boolean }) {
  const [moving, setMoving] = useState(startMoving);
  return (
    <main className="workshop-sheet">
      <header className="workshop-heading">
        <h1>Workshop glyphs</h1>
        <button type="button" className="workshop-switch" aria-pressed={moving}
          onClick={() => setMoving(!moving)}>
          <span className="workshop-switch-track" aria-hidden="true"><i /></span>
          Idle motion
        </button>
      </header>
      <p className="workshop-scale">96 / 48 / 24 px</p>
      <ul className="workshop-specimens">
        {machines.map(([name, Glyph]) => (
          <li key={name}>
            <figure>
              <div className="workshop-sizes">
                {[96, 48, 24].map(size => <Glyph key={size} size={size} animated={moving} />)}
              </div>
              <figcaption>{name}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </main>
  );
}

export const SheetStill: Story = { render: () => <Sheet startMoving={false} /> };
export const SheetMoving: Story = { render: () => <Sheet startMoving /> };

const handoff = [
  { title: "Shift notes", detail: "Document · Updated at 07:10", kind: "document" },
  { title: "Pressure readings", detail: "Spreadsheet · 24 readings", kind: "spreadsheet" },
  { title: "Evening checks", detail: "Play · 4 tasks", kind: "play" },
] satisfies { title: string; detail: string; kind: WorkshopKind }[];

export const ShiftHandoff: Story = {
  render: () => (
    <main className="workshop-sheet workshop-handoff">
      <header className="workshop-heading"><h1>Shift handoff</h1></header>
      <div className="workshop-handoff-grid">
        <section aria-labelledby="shift-files"><h2 id="shift-files">Ready to review</h2>
          <div className="workshop-files">
            {handoff.map(({ title, detail, kind }) => {
              const Glyph = glyphForKind(kind);
              return <Card key={title} className="workshop-file">
                <Glyph size={80} />
                <div><h3>{title}</h3><p>{detail}</p></div>
              </Card>;
            })}
          </div>
        </section>
        <section aria-labelledby="shift-runs"><h2 id="shift-runs">Research runs</h2>
          <EmptyState className="workshop-empty" icon={<LampGlyph size={96} animated />}
            title="No runs yet" description="Finished runs will appear here with their findings." />
        </section>
      </div>
    </main>
  ),
};
