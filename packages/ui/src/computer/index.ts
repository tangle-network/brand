// A computer on screen: the frame that says who has it, and the way between its panes.
// Styles: import "@tangle-network/ui/styles/computer.css".
export { AgentPointer, type AgentPointerProps, type PointerColor, pointerColors } from "./agent-pointer";
export type { ComputerControl } from "./control";
export { ComputerChip, ComputerFrame, type ComputerFrameProps, ControlTab, type ControlTabProps } from "./computer-frame";
export { type PaneOption, PaneSwitcher, type PaneSwitcherProps } from "./pane-switcher";
