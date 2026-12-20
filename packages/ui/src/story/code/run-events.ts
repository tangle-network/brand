import type { RichFileTreeGitEntry, RichFileTreeGitStatus } from "../../files/rich-file-tree";

/** Paths are project-relative. Ranges count from one and include both ends.
 * An edit carries the full new file when available. Omit it to report a
 * location without presenting an older version as the edited source. */
export type CodeRunEvent =
  | { type: 'opened'; path: string; lines?: readonly [number, number]; source?: string }
  | { type: 'edited'; path: string; lines: readonly [number, number]; source?: string; gitStatus?: RichFileTreeGitStatus }
  | { type: 'ran'; command: string; path?: string; lines?: readonly [number, number] }
  | { type: 'output'; text: string }
  | { type: 'finished'; exitCode: number };

export interface FileRun {
  id: string;
  title: string;
  /** Initial file contents, before the first event. */
  files: Readonly<Record<string, string>>;
  gitStatus?: readonly RichFileTreeGitEntry[];
  /** Ordered history. Append to a new array when a message arrives. */
  events: readonly CodeRunEvent[];
}

export function readRun({ files, events, gitStatus }: FileRun) {
  const sources = new Map<string, string | undefined>(Object.entries(files));
  const statuses = new Map(gitStatus?.map(entry => [entry.path, entry.status]));
  let workingPath: string | undefined;
  const transcript: string[] = [];
  let location: Extract<CodeRunEvent, { type: 'opened' | 'edited' | 'ran' }> | undefined;
  let exitCode: number | undefined;
  for (const event of events) {
    switch (event.type) {
      case 'opened':
      case 'edited':
        location = event;
        if (!sources.has(event.path) || event.source !== undefined || event.type === 'edited') sources.set(event.path, event.source);
        workingPath = event.path;
        if (event.type === 'edited' && event.gitStatus) statuses.set(event.path, event.gitStatus);
        break;
      case 'ran':
        workingPath = event.path;
        if (event.path) {
          location = event;
          if (!sources.has(event.path)) sources.set(event.path, undefined);
        }
        transcript.push((transcript.length && !transcript.at(-1)?.endsWith('\n') ? '\n' : '') + '$ ' + event.command + '\n');
        break;
      case 'output': transcript.push(event.text); break;
      case 'finished': exitCode = event.exitCode; workingPath = undefined; break;
    }
  }
  return { sources, gitStatus: [...statuses].map(([path, status]) => ({ path, status })), workingPath, location, output: transcript.join(''), exitCode };
}
