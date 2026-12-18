// Story components: the pieces tangle.tools and sandbox.tangle.tools both draw. Each takes its data as props; a
// terminal is a recording here and a live view in the product. Styles: @tangle-network/ui/styles/marketing.css for the
// code pieces and @tangle-network/ui/styles/story-run.css for the run pieces.
export type { AgentRef } from './agent';
export * from './code';
// The run pieces' terminal source also takes a start offset into the recording, so it is exported under its own name.
export {
  AgentRunCard, RunFanout, TerminalStage, INK_THEME, RunTimeline, RunOutcomes, RunBoard, useRunClock, followRun, runAt,
  type AgentRunCardProps, type RunFanoutProps, type TerminalStageProps, type RunTimelineProps, type RunOutcomesProps,
  type RunOutcome, type RunBoardProps, type RunClockOptions, type AgentRun, type RunState, type AgentRunStatus, type RunTask,
  type TerminalSource as RunTerminalSource,
} from './run';
