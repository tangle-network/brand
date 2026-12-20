import type { FileFormat, FilePreviewKind } from "../files/file-format";
import { CableKnotGlyph } from "./cable-knot";
import { ClockGlyph } from "./clock";
import { ComputerGlyph } from "./computer";
import { GaugeGlyph } from "./gauge";
import { GearTrainGlyph } from "./gear-train";
import { LampGlyph } from "./lamp";
import { LoomGlyph } from "./loom";
import { MachineRackGlyph } from "./machine-rack";
import { PaperTicketGlyph } from "./paper-ticket";
import { PlugGlyph } from "./plug";
import { PressGlyph } from "./press";
import { ValveGlyph } from "./valve";

export {
  CableKnotGlyph, ClockGlyph, ComputerGlyph, GaugeGlyph, GearTrainGlyph, LampGlyph,
  LoomGlyph, MachineRackGlyph, PaperTicketGlyph, PlugGlyph, PressGlyph, ValveGlyph,
};
export type { WorkshopGlyphProps } from "./drawing";

export type WorkshopKind = FileFormat | FilePreviewKind | "document" | "data" | "picture" |
  "sound" | "film" | "research run" | "research-run" | "play" | "agent" | "tool";

const byKind = {
  document: PaperTicketGlyph, pdf: PaperTicketGlyph, text: PaperTicketGlyph, markdown: PaperTicketGlyph,
  code: ComputerGlyph, yaml: ComputerGlyph,
  data: GaugeGlyph, csv: GaugeGlyph, spreadsheet: GaugeGlyph, json: GaugeGlyph,
  picture: PressGlyph, image: PressGlyph, sound: PlugGlyph, audio: PlugGlyph,
  film: GearTrainGlyph, video: GearTrainGlyph,
  "research run": LampGlyph, "research-run": LampGlyph,
  play: LoomGlyph, agent: MachineRackGlyph, tool: ValveGlyph,
  unknown: CableKnotGlyph, binary: CableKnotGlyph,
} satisfies Record<WorkshopKind, typeof LampGlyph>;

/** Accepts work kinds and the result of resolveFilePreviewKind(filename, mimeType). */
export function glyphForKind(kind: WorkshopKind) {
  return byKind[kind];
}
