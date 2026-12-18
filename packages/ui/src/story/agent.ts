/** A coding agent as the story components draw it: its mark is an image, never text. */
export interface AgentRef {
  /** Registry id, for example `claude-code`. */
  id: string;
  name: string;
  /** URL of the agent's mark. */
  logo: string;
  version?: string;
  model?: { name: string; logo?: string };
}
