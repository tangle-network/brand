// Marketing-site components shared by tangle.tools and sandbox.tangle.tools. Each takes its content as props.
export { ExampleEditor, ExampleWorkbench, type ExampleWorkbenchProps, type Idea as ExampleIdea, type Subject as ExampleSubject } from "./example-editor";
export type { RunMeta as ExampleRun } from "./run-replay";
export { SiteNav, SiteFooter, tangleSite, type SiteNavProps, type SiteFooterProps, type SiteLink, type SiteMenu } from '../site-frame';
export { Section, type SectionProps } from './section';
export { InstallRow } from './install-row';
export { RunTrace, type RunTraceProps } from './run-trace';
export { HarnessStrip, type HarnessStripProps, type Harness, type HarnessCapture } from './harness-strip';
export { TerminalReplay, type TerminalReplayProps, type TerminalReplayTheme } from './terminal-replay';
export { terminalTheme } from '../lib/terminal-theme';
export { CliPlayground, type CliPlaygroundProps, type CliCommand } from './cli-playground';
export { UseCaseCards, type UseCaseCardsProps, type UseCase } from './use-case-cards';
export { PlanTable, type PlanTableProps } from './plan-table';
export { InstallCloser, type InstallCloserProps } from './install-closer';
