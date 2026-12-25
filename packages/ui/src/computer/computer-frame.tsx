import { LoaderCircle } from "lucide-react";
import { createContext, type ReactNode, useContext } from "react";
import { appFrameColor } from "../product-marks/integrations";
import { IntegrationMark } from "../primitives/integration-mark";
import { NeedsYou } from "../primitives/needs-you";
import { ProductMark } from "../primitives/product-mark";
import { cn } from "../lib/utils";
import { CursorArrow } from "./agent-pointer";
import type { ComputerControl } from "./control";

const Frame = createContext<{ control?: ComputerControl; app?: string }>({});

export interface ControlTabProps {
  title: string;
  detail?: ReactNode;
  /** Agent product name, drawn as its mark. */
  agent?: string;
  /** Shows progress in place of the mark. */
  loading?: boolean;
  /** Rests the agent's cursor in place of its mark while a person drives. */
  parked?: boolean;
  actions?: ReactNode;
  /** Stops a screen reader announcing each new title. Set it where many frames are on screen. */
  quiet?: boolean;
}

/** The words and buttons on a frame's tab: what the computer is doing and what a person can do about it. */
export function ControlTab({ title, detail, agent, loading, parked, actions, quiet }: ControlTabProps) {
  const { control, app } = useContext(Frame);
  const waits = control === "needs";
  const product = agent && <ProductMark name={agent} size={24} decorative />;
  const mark = app ? <IntegrationMark id={app} fallback={product} className="size-6" /> : product;
  return (
    <div className="cf-tab">
      <span className="cf-lead">
        {parked ? (
          <CursorArrow className="cf-parked" />
        ) : loading ? (
          <LoaderCircle className="cf-spin" size={22} aria-hidden="true" />
        ) : waits && app && mark ? (
          <span className="cf-mark">
            {mark}
            <NeedsYou size={18} />
          </span>
        ) : waits ? (
          <NeedsYou size={34} />
        ) : (
          mark
        )}
        <span className="cf-say">
          <b role={quiet ? undefined : "status"}>{title}</b>
          {detail && <em>{detail}</em>}
        </span>
      </span>
      {actions && <span className="cf-actions">{actions}</span>}
    </div>
  );
}

export interface ComputerFrameProps {
  control: ComputerControl;
  /** The integration the work is about, by its provider id, such as "google-sheets". Its logo is on the tab, and a frame that
   *  waits for a person takes its colour. The frame stays quiet for an app with no colour, or a red one. */
  app?: string;
  /** What the computer shows: a page, a picture, a film, a document or a remote desktop. */
  children: ReactNode;
  /** Hangs from the frame's lower edge, one row high until a question for a person needs more. Usually a ControlTab; any content fits. */
  tab?: ReactNode;
  /** `lg` for the open computer, `md` for one inside a conversation, `sm` for one of many. The two smaller sizes run the tab full width. */
  size?: "sm" | "md" | "lg";
  /** Fills its parent's height. Otherwise the screen keeps a 16 by 10 shape. */
  fill?: boolean;
  className?: string;
}

/** A computer's screen in a frame whose colour says who has it, or which app waits for a person. */
export function ComputerFrame({ control, app, children, tab, size = "lg", fill, className }: ComputerFrameProps) {
  const own = app && control === "needs" ? appFrameColor(app) : undefined;
  return (
    <div {...own} className={cn("cf", className)} data-control={control} data-size={size} data-tab={tab ? "" : undefined} data-fill={fill || undefined}>
      {tab && <Frame.Provider value={{ control, app }}><div className="cf-lip">{tab}</div></Frame.Provider>}
      <div className="cf-body">
        <div className="cf-screen">{children}</div>
        {!tab && control === "needs" && <NeedsYou />}
      </div>
    </div>
  );
}

/** The frame at the size of an icon, for a list row. Say the state in words beside it. */
export function ComputerChip({ control }: { control: ComputerControl }) {
  return <i className="cf-chip" data-control={control} aria-hidden="true" />;
}
