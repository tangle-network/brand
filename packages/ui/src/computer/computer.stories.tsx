import type { Meta, StoryObj } from "@storybook/react";
import { FileText, FolderTree, Globe, Monitor, SquareTerminal } from "lucide-react";
import { type ReactNode, useState } from "react";
import { AgentPointer, ComputerChip, type ComputerControl, ComputerFrame, ControlTab, type PaneOption, PaneSwitcher, pointerColors } from ".";

/** A made-up screen, drawn from its number so any two differ. */
const picture = (n: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="hsl(${(n * 47) % 360} 32% 88%)"/><rect width="640" height="44" fill="#fff"/><rect x="${40 + ((n * 13) % 60)}" y="84" width="${240 + ((n * 37) % 180)}" height="22" rx="4" fill="#4a4b58"/>${[0, 1, 2, 3, 4].map((row) => `<rect x="40" y="${140 + row * 44}" width="${200 + ((n * 61 + row * 97) % 340)}" height="16" rx="4" fill="#8b8c99"/>`).join("")}</svg>`,
  )}`;
const Shot = ({ n }: { n: number }) => <img src={picture(n)} alt="" className="block h-full w-full object-cover" />;

const states: { control: ComputerControl; word: string; tab: ReactNode }[] = [
  { control: "agent", word: "Working", tab: <ControlTab quiet title="OpenCode is working" detail="Reading the field notes" agent="OpenCode" actions={<button type="button">Take control</button>} /> },
  { control: "needs", word: "Needs you", tab: <ControlTab quiet title="Your turn" detail="Choose which survey to keep" agent="OpenCode" actions={<button type="button">Take control</button>} /> },
  { control: "you", word: "You have control", tab: <ControlTab quiet title="You have control" detail="OpenCode is waiting" parked actions={<button type="button">Return control</button>} /> },
  { control: "idle", word: "Finished", tab: <ControlTab quiet title="Finished" detail="Click the screen to use it" /> },
  { control: "busy", word: "Stopping", tab: <ControlTab quiet title="Stopping…" loading /> },
  { control: "off", word: "Stopped", tab: <ControlTab quiet title="Stopped" actions={<button type="button">Start</button>} /> },
];

function States() {
  return (
    <div className="grid gap-10 p-6 md:grid-cols-2">
      {states.map(({ control, tab }, n) => (
        <ComputerFrame key={control} control={control} tab={tab}>
          <Shot n={n + 1} />
        </ComputerFrame>
      ))}
    </div>
  );
}

/** One question from each kind of app: pale, deep, black, red, and one with no colour, then none. */
function Apps() {
  return (
    <div className="grid gap-10 p-6 md:grid-cols-2">
      {([["google-sheets", "A column was renamed", "“Level (m)” became “River level” on Tuesday.", "Use it"],
        ["slack", "Post to #river-watch?", "Eleven people will be told.", "Post it"],
        ["github", "Merge this pull request?", "All 149 checks passed.", "Merge"],
        ["asana", "Close 14 tasks?", "Nobody has touched them since June.", "Close them"],
        ["ramp", "Which card is this for?", "Two cards match the name.", "Choose"],
        [undefined, "Choose which survey to keep", "Both have the same date.", "Choose"]] as const).map(([app, title, detail, action], n) => (
        <ComputerFrame key={title} control="needs" app={app} tab={<ControlTab quiet title={title} detail={detail} agent="OpenCode" actions={<button type="button">{action}</button>} />}>
          <Shot n={n + 1} />
        </ComputerFrame>
      ))}
    </div>
  );
}

/** A question longer than the tab is wide, at each size. */
function LongQuestion() {
  return (
    <div className="grid items-start gap-10 p-6 md:grid-cols-2">
      {(["lg", "md", "sm"] as const).map((size, n) => (
        <ComputerFrame
          key={size}
          control="needs"
          size={size}
          tab={
            <ControlTab
              quiet
              title="Which survey should I keep?"
              detail="The spring count has 412 stones, all with photographs. The autumn count has 431, but 19 have no photograph and two were entered twice. If I keep autumn, someone has to go back before the frost."
              agent="OpenCode"
              actions={<button type="button">Take control</button>}
            />
          }
        >
          <Shot n={n + 1} />
        </ComputerFrame>
      ))}
    </div>
  );
}

function Sizes() {
  return (
    <div className="grid gap-8 p-6">
      <div className="grid gap-6 sm:grid-cols-2">
        {states.slice(0, 2).map(({ control, tab }, n) => (
          <ComputerFrame key={control} control={control} size="md" tab={tab}>
            <Shot n={n + 1} />
          </ComputerFrame>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        {states.slice(0, 4).map(({ control }, n) => (
          <ComputerFrame key={control} control={control} size="sm">
            <Shot n={n + 1} />
          </ComputerFrame>
        ))}
      </div>
      <ul className="grid gap-3">
        {states.map(({ control, word }) => (
          <li key={control} className="flex items-center gap-3">
            <ComputerChip control={control} /> {word}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Contents() {
  const kinds: [string, ReactNode][] = [
    ["A live page", <iframe key="page" title="Tide table" srcDoc="<body style='font:large sans-serif;margin:32px;background:#fff;color:#222'><h1>Tide table</h1><p>High water 06:14 and 18:39.</p><button>Next day</button></body>" className="h-full w-full border-0" />],
    ["A picture", <Shot key="picture" n={7} />],
    ["A film", <video key="film" poster={picture(8)} controls muted className="h-full w-full bg-black object-contain" />],
    ["A document", <article key="document" className="h-full overflow-auto p-8 text-base"><h2 className="mb-3 text-xl font-semibold">Survey notes</h2>{[1, 2, 3, 4, 5, 6].map((day) => <p key={day} className="mb-3">Day {day}. The north path was clear and the marker stones were counted twice.</p>)}</article>],
    ["A remote desktop", <div key="desktop" role="application" aria-label="Remote desktop" tabIndex={0} className="h-full w-full bg-black"><img src={picture(9)} alt="" className="h-full w-full object-contain" /></div>],
  ];
  return (
    <div className="grid gap-8 p-6 md:grid-cols-2">
      {kinds.map(([label, content]) => (
        <ComputerFrame key={label} control="agent" tab={<ControlTab title={label} />}>
          {content}
        </ComputerFrame>
      ))}
    </div>
  );
}

const at: [string, number, number][] = [["OpenCode", 0.18, 0.2], ["Claude Code", 0.52, 0.34], ["Codex", 0.9, 0.5], ["Pi", 0.34, 0.95], ["Release notes writer for June", 0.7, 0.7]];
/** Press on a screen to send the first pointer there. */
function Pointers() {
  const [first, setFirst] = useState({ x: 0.18, y: 0.2, pressed: false });
  return (
    <div className="grid gap-8 p-6 md:grid-cols-2">
      {["#fff", "#14141c"].map((ground) => (
        <ComputerFrame key={ground} control="agent" tab={<ControlTab quiet title="Five agents are working" />}>
          <div
            className="relative h-full w-full"
            style={{ background: ground }}
            onPointerDown={(event) => {
              const box = event.currentTarget.getBoundingClientRect();
              setFirst({ x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height, pressed: true });
            }}
            onPointerUp={() => setFirst((was) => ({ ...was, pressed: false }))}
          >
            {at.map(([name, x, y], n) => <AgentPointer key={name} name={name} color={pointerColors[n]} x={x} y={y} pressed={n === 1} {...(n === 0 && first)} />)}
          </div>
        </ComputerFrame>
      ))}
    </div>
  );
}

const panes: PaneOption[] = [
  { value: "desktop", label: "Desktop", icon: Monitor, picture: picture(1), control: "needs" },
  { value: "terminal", label: "Terminal", icon: SquareTerminal },
  { value: "files", label: "Files", icon: FolderTree, picture: picture(3), badge: { text: "4", label: "4 changed" } },
  { value: "preview", label: "Preview", icon: Globe, picture: picture(4), control: "you" },
  { value: "notes", label: "Notes", icon: FileText, picture: picture(5), badge: { text: "2", label: "2 errors", tone: "danger" } },
];
function Panes() {
  const [value, setValue] = useState("files");
  return (
    <div className="grid gap-10 p-6">
      <PaneSwitcher aria-label="Parts of the computer" options={panes} value={value} onValueChange={setValue} look="thumbnails" />
      <PaneSwitcher aria-label="Parts of the computer, by name" options={panes} value={value} onValueChange={setValue} look="tabs" />
      <div className="w-36">
        <PaneSwitcher aria-label="Parts of the computer, down the side" options={panes} value={value} onValueChange={setValue} look="thumbnails" direction="column" />
      </div>
    </div>
  );
}

// Served files, as an app's screenshots are. A browser fetches an inline picture at once, on screen or not.
const views = ["dark-1440-work", "light-1440-file", "dark-1440-artifact", "light-1440-work", "dark-1440-file", "light-1440-artifact"];
const served = (n: number) => `/fixtures/work-before/${views[n % views.length]}.webp?screen=${n}`;
const forty: PaneOption[] = Array.from({ length: 40 }, (_, n) => ({
  value: String(n + 1),
  label: `Screen ${n + 1}`,
  icon: Monitor,
  picture: served(n + 1),
  control: n === 6 ? "needs" : "agent",
}));
function Forty() {
  const [value, setValue] = useState("1");
  return (
    <div className="grid gap-4 p-6">
      <div className="mx-auto w-full max-w-3xl">
        <ComputerFrame control={value === "7" ? "needs" : "agent"} tab={<ControlTab title={`Screen ${value}`} />}>
          <img src={served(Number(value))} alt="" className="block h-full w-full object-cover object-top" />
        </ComputerFrame>
      </div>
      <PaneSwitcher aria-label="Screens" options={forty} value={value} onValueChange={setValue} look="thumbnails" tileWidth={148} />
    </div>
  );
}

const meta: Meta = { title: "Computer/Computer", parameters: { layout: "fullscreen" } };
export default meta;

export const WhoHasIt: StoryObj = { render: () => <States /> };
export const WaitingInAnApp: StoryObj = { render: () => <Apps /> };
export const LongQuestions: StoryObj = { render: () => <LongQuestion /> };
export const SizesAndChips: StoryObj = { render: () => <Sizes /> };
export const AnyContent: StoryObj = { render: () => <Contents /> };
export const PointersByName: StoryObj = { render: () => <Pointers /> };
export const Switcher: StoryObj = { render: () => <Panes /> };
export const FortyScreens: StoryObj = { render: () => <Forty /> };
