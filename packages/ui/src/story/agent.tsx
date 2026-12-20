import { ProductMark } from "../primitives/product-mark";

/** The agent a story component shows: its mark is drawn as an image, never as text. */
export interface AgentRef {
  /** Registry id, for example `claude-code`. */
  id: string;
  name: string;
  /** URL of the agent's mark. */
  logo?: string;
  /** Catalog product id when id identifies an individual agent. */
  productId?: string;
  version?: string;
  model?: { name: string; logo?: string };
}

/** The surrounding story supplies the tile size, including at phone widths. */
export function StoryAgentMark({ agent }: { agent: AgentRef }) {
  return <span className="story-agent-mark">
    <ProductMark name={agent.name} seed={agent.id} productId={agent.productId} src={agent.logo} size="100%" decorative />
  </span>;
}
