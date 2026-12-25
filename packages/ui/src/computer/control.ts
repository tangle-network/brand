/**
 * Who has the computer. The frame's colour is this value, or its app's colour while it waits for a person.
 *
 * agent  the agent is working
 * needs  the agent is waiting for a person
 * you    a person is driving and the agent waits
 * idle   the computer is on and nobody is working
 * busy   the computer itself is changing, such as stopping
 * off    the computer is stopped
 */
export type ComputerControl = "agent" | "needs" | "you" | "idle" | "busy" | "off";
