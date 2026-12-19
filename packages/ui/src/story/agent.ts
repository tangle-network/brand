/** The agent a story component shows: its mark is drawn as an image, never as text. */
export interface AgentRef {
  /** Registry id, for example `claude-code`. */
  id: string;
  name: string;
  /** URL of the agent's mark. */
  logo: string;
  version?: string;
  model?: { name: string; logo?: string };
}
