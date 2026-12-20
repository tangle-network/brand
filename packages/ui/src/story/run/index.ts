// The multi-agent run: a task wired to its agents, the terminal that follows them, the timeline and what each one did.
// Every piece takes its data as props; a product passes live runs and a live terminal, a site passes recordings.
// Styles: import "@tangle-network/ui/styles/story-run.css".
export { AgentRunCard, type AgentRunCardProps } from './agent-run-card';
export { RunFanout, type RunFanoutProps } from './run-fanout';
export { Wire, type WireProps, type WireAppearance } from './wire';
export { TerminalStage, INK_THEME, type TerminalStageProps } from './terminal-stage';
export { terminalTheme } from '../../lib/terminal-theme';
export { RunTimeline, type RunTimelineProps } from './run-timeline';
export { RunOutcomes, type RunOutcomesProps, type RunOutcome } from './run-outcomes';
export { RunBoard, type RunBoardProps } from './run-board';
export { useRunClock, type RunClockOptions } from './use-run-clock';
export { followRun, runAt, type AgentRun, type RunState, type AgentRunStatus, type RunTask, type RunTerminalSource } from './types';
