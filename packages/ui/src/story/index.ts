// Story components: the pieces tangle.tools and sandbox.tangle.tools both draw. Each takes its data as props; a
// terminal is a recording here and a live view in the product. Styles: @tangle-network/ui/styles/marketing.css for the
// code pieces, @tangle-network/ui/styles/story-money.css for the money pieces and @tangle-network/ui/styles/story-run.css
// for the run pieces.
export type { AgentRef } from './agent';
export * from './code';
export * from './money';
// The run pieces' terminal source also takes a start offset into the recording, so it has its own name.
export {
  AgentRunCard, RunFanout, Wire, type WireProps, TerminalStage, INK_THEME, terminalTheme, RunTimeline, RunOutcomes, RunBoard, useRunClock, followRun, runAt,
  type AgentRunCardProps, type RunFanoutProps, type TerminalStageProps, type RunTimelineProps, type RunOutcomesProps,
  type RunOutcome, type RunBoardProps, type RunClockOptions, type AgentRun, type RunState, type AgentRunStatus, type RunTask,
  type RunTerminalSource,
} from './run';
