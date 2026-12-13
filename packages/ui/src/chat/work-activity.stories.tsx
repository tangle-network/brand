import type { Meta, StoryObj } from "@storybook/react";
import { Activity } from "lucide-react";
import { WorkActivity, WorkActivityList } from "./work-activity";
import { Button } from "../primitives/button";
import { Skeleton } from "../primitives/skeleton";

export default { title: "Chat/Work activity", parameters: { layout: "fullscreen" } } satisfies Meta;

// Two simultaneous research studies. The time limit concerns effort, independent of the mathematical outcome.
function OpenStudies({ pending = false }: { pending?: boolean }) {
  const studies = [
    ["When three people trade chores", "lean-free-chore", 958184],
    ["When can one person keep a new good?", "lean-efx-prices", 960225],
  ] as const;
  return <section className="mx-auto max-w-6xl bg-background p-4 text-foreground">
    <h2 className="mb-3 text-lg font-semibold">Fair division</h2>
    <WorkActivityList label="Recent studies">
      {studies.map(([title, study, ms]) => <WorkActivity key={study}
        title={<h3>{title}</h3>}
        detail={study === "lean-free-chore" ? "Chore rotations" : "Gift thresholds"}
        pending={pending}
        state={pending ? <Skeleton as="span" role="status" aria-label="Checking run" className="h-4 w-24"/> :
          <span className="flex items-center gap-2 font-semibold text-[var(--status-running)]"><Activity size={18} aria-hidden/>Running</span>}
        reading={{ label: "Time used for " + title, value: ms, max: 7200000, text: Math.floor(ms / 60000) + "m " + Math.floor(ms / 1000 % 60) + "s of 2h elapsed" }}
        actions={<Button asChild variant="link"><a href={"https://disco.tangle.tools/?study=" + study}>Read earlier proof</a></Button>}
      />)}
    </WorkActivityList>
  </section>;
}

export const ConcurrentStudies: StoryObj = { render: () => <OpenStudies/> };
export const CheckingStudies: StoryObj = { render: () => <OpenStudies pending/> };
