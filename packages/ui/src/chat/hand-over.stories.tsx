import type { Meta, StoryObj } from "@storybook/react";
import type { SessionPart } from "../types/parts";
import { ChatContainer } from "./chat-container";
import type { HandOver } from "./hand-over";

const parts = (input: HandOver): Record<string, SessionPart[]> => ({
  user: [{ type: "text", text: "Refill the gauges that went quiet on 1 November, then ship it." }],
  assistant: [
    { type: "text", text: "Clocks went back that night, so 01:00 happened twice and the parser kept only one. I fixed it and refilled 214 readings." },
    { type: "tool", id: "hand-over", tool: "tangle-sandbox_hand_over", state: { status: "completed", input } },
    { type: "text", text: "The release form is ready except for your one-time code." },
  ],
});

/** An agent stops part way through a form and says what is left for the person. */
const meta: Meta<HandOver> = {
  title: "Chat/Hand over",
  render: (input) => (
    <div className="mx-auto h-[640px] w-full max-w-md">
      <ChatContainer
        messages={[{ id: "user", role: "user" }, { id: "assistant", role: "assistant" }]}
        partMap={parts(input)}
        isStreaming={false}
        presentation="timeline"
      />
    </div>
  ),
  args: {
    ask: "Type your one-time code",
    items: [
      { label: "Version", value: "2.4.0", state: "done" },
      { label: "Release to", value: "Production", state: "done" },
      { label: "What changed", value: "Written", state: "done" },
      { label: "One-time code", value: "Yours to type", state: "yours" },
      { label: "Publish release", state: "next", hint: "Press it yourself, or return control and OpenCode will." },
    ],
    outcome: "Nothing is published yet.",
  },
};
export default meta;

export const Form: StoryObj<HandOver> = {};
export const OnlyAnAsk: StoryObj<HandOver> = { args: { ask: "Sign in to the registry", items: [], outcome: undefined } };
