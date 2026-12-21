import { useCallback, useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { within, userEvent } from "storybook/test";
import { TangleKnot } from "@tangle-network/brand";
import { LOOKS, type LookName } from "@tangle-network/brand/design-sheet";
import { BookOpen, MessageSquare, SlidersHorizontal, Wallet } from "lucide-react";
import { Avatar, AvatarFallback } from "../primitives/avatar";
import { Button } from "../primitives/button";
import { Card } from "../primitives/card";
import { Textarea } from "../primitives/input";
import { ProductMark } from "../primitives/product-mark";
import { WorkHandoff } from "../chat/work-handoff";
import { PageHeader } from "../primitives/page-header";
import { timeSeries } from "@tangle-network/charts";
import { FigureView } from "@tangle-network/charts/react";
import "@tangle-network/charts/figure.css";
import { WorkspaceView } from "./theme-showcase.stories";
import { Checkbox } from "../primitives/checkbox";
import { Slider } from "../primitives/slider";
import knotImage from "../../fixtures/story/money/logos/tangle-knot.svg?url";
import { PriceDay, PaintingStage } from "../story/money";
import { SettingsSection, SettingsRow } from "../primitives/settings";
import { Input } from "../primitives/input";
import { Switch } from "../primitives/switch";
import { SegmentedControl } from "../primitives/segmented-control";
import painting from "../../fixtures/story/money/paintings/company-switchyard.webp";
import "../story/money/money.css";

const meta = {
  title: "Design/Bench",
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        desktop: { name: "Desktop 1440", styles: { width: "1440px", height: "900px" } },
        phone: { name: "Phone 390", styles: { width: "390px", height: "844px" } },
      },
    },
  },
} satisfies Meta;
export default meta;
type Story = StoryObj;

const destinations = [
  ["workspace", "Workspace", MessageSquare],
  ["feed", "Studio feed", BookOpen],
  ["settings", "Settings", SlidersHorizontal],
  ["spending", "Spending", Wallet],
] as const;
function BenchHeader({ active }: { active: string }) {
  return (
    <header className="border-b border-border bg-card shadow-[var(--shadow-card)]">
      <div className="@container/bench-nav mx-auto flex max-w-6xl flex-wrap items-center gap-x-10 gap-y-2 px-5 py-3 md:px-8">
        <span className="flex items-center gap-2 text-lg font-semibold">
          <TangleKnot size={26} label="" />
          Studio
        </span>
        <nav
          aria-label="Studio"
          className="flex max-w-full items-center gap-1 overflow-x-auto max-sm:w-full max-sm:justify-between @max-[20em]/bench-nav:grid @max-[20em]/bench-nav:grid-cols-2"
        >
          {destinations.map(([id, label, Icon]) => (
            <Button key={id} size="sm" variant={id === active ? "secondary" : "ghost"} asChild>
              <a
                aria-current={id === active ? "page" : undefined}
                href={"?id=design-bench--" + id + "&viewMode=story"}
              >
                <Icon size={16} className="max-sm:hidden" />
                {label}
              </a>
            </Button>
          ))}
        </nav>
      </div>
    </header>
  );
}
function StudioWorkspace() {
  const [look, setLook] = useState<LookName>("spring");
  useEffect(() => {
    const root = document.documentElement;
    const update = () => setLook(LOOKS.find((name) => root.dataset.theme?.startsWith(name)) ?? "spring");
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);
  return <WorkspaceView look={look} bench />;
}
export const Workspace: Story = { render: () => <StudioWorkspace /> };
export const Inspector: Story = { render: () => <StudioWorkspace /> };

function CoverFeed() {
  const [draft, setDraft] = useState("");
  const [replies, setReplies] = useState<string[]>([]);
  const [opened, setOpened] = useState(false);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <BenchHeader active="feed" />
      <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-8 md:grid-cols-[minmax(0,1fr)_16rem] md:px-8 md:py-12">
        <div className="min-w-0">
          <PageHeader title="Studio feed" description="Work from the cover study" />
          <Card className="overflow-hidden p-0 shadow-[var(--shadow-card)]">
            <div className="space-y-4 p-5 md:p-7">
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>RV</AvatarFallback>
                </Avatar>
                <div>
                  <strong>Rowan Vale</strong>
                  <p className="text-sm text-muted-foreground">Today at 9:40</p>
                </div>
              </div>
              <h2 className="text-2xl font-semibold tracking-tight">Follow the cable to the switchyard</h2>
              <p className="max-w-prose">
                The wide cover keeps the whole hall in view. On a phone, the crop needs to keep the cable and the
                doorway together.
              </p>
            </div>
            <img
              src={painting}
              alt="Violet cables entering the lit switchyard"
              className="aspect-[2.4] w-full object-cover"
            />
            <div className="space-y-4 p-5 md:p-7">
              <div className="flex items-center gap-2">
                <ProductMark name="OpenCode" size={24} />
                <strong>OpenCode</strong>
                <span className="text-sm text-muted-foreground">Rowan’s agent</span>
              </div>
              <p>I saved both crops. The narrower cut keeps the entrance in the frame.</p>
              <WorkHandoff
                title="cover-notes.md"
                description="Wide and phone crops"
                onOpen={() => setOpened(!opened)}
              />
              {opened && (
                <div className="rounded-xl bg-secondary p-4">
                  <h3 className="font-semibold">Crop notes</h3>
                  <p>
                    Wide cover: use the full painting. Phone cover: centre the lit doorway at 64% across, 40% down.
                  </p>
                </div>
              )}
              {replies.map((reply, i) => (
                <p key={i} className="border-t border-border pt-3">
                  <strong>Rowan Vale</strong>
                  <br />
                  {reply}
                </p>
              ))}
              <form
                className="grid gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (draft.trim()) {
                    setReplies([...replies, draft]);
                    setDraft("");
                  }
                }}
              >
                <Textarea
                  aria-label="Reply to the cover study"
                  placeholder="Reply to the cover study…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <Button className="justify-self-end" disabled={!draft.trim()}>
                  Reply
                </Button>
              </form>
            </div>
          </Card>
        </div>
        <aside className="mt-1 space-y-4 md:mt-[5.5rem]">
          <h2 className="text-lg font-semibold">In this study</h2>
          <div className="flex items-center gap-3">
            <Avatar size="sm">
              <AvatarFallback>RV</AvatarFallback>
            </Avatar>
            <span>
              Rowan Vale
              <br />
              <small>Cover editor</small>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <ProductMark name="OpenCode" size={32} />
            <span>
              OpenCode
              <br />
              <small>Crop notes</small>
            </span>
          </div>
          <Button asChild variant="outline">
            <a href="?id=design-bench--workspace&viewMode=story">Open workspace</a>
          </Button>
        </aside>
      </main>
    </div>
  );
}
export const Feed: Story = { render: () => <CoverFeed /> };

function StudioSettings() {
  const [digest, setDigest] = useState(true);
  const [schedule, setSchedule] = useState("Weekly");
  const [name, setName] = useState("Rowan Vale");
  const [saved, setSaved] = useState(name);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <BenchHeader active="settings" />
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 md:px-8 md:py-12">
        <PageHeader title="Studio settings" description="Your profile and cover study updates" />
        <SettingsSection
          id="studio-profile"
          title="Profile"
          actions={
            <Avatar>
              <AvatarFallback>RV</AvatarFallback>
            </Avatar>
          }
        >
          <SettingsRow label="Display name" htmlFor="studio-name">
            <Input id="studio-name" value={name} onChange={(e) => setName(e.target.value)} />
          </SettingsRow>
          <SettingsRow label="Profile link">
            <span className="font-mono">/user/rowan-vale</span>
          </SettingsRow>
          <div className="flex justify-end p-3">
            <Button size="sm" disabled={name === saved || !name.trim()} onClick={() => setSaved(name)}>
              {name === saved ? "Saved" : "Save name"}
            </Button>
          </div>
        </SettingsSection>
        <SettingsSection id="studio-updates" title="Study updates">
          <SettingsRow
            label="Email digest"
            htmlFor="studio-digest"
            description="New work and replies from your study."
          >
            <Switch id="studio-digest" checked={digest} onCheckedChange={setDigest} />
          </SettingsRow>
          {digest && (
            <SettingsRow label="Send digest">
              <SegmentedControl
                aria-label="Digest frequency"
                value={schedule}
                onValueChange={setSchedule}
                options={["Daily", "Weekly"].map((value) => ({ value, label: value }))}
              />
            </SettingsRow>
          )}
        </SettingsSection>
      </main>
    </div>
  );
}
export const Settings: Story = { render: () => <StudioSettings /> };

const amounts = [0.32, 0.44, 0.28, 0.61, 0.54, 0.47, 0.39];
const dailyCost = (width: number, scale: number) => timeSeries([{
  id: "cover-study", label: "Compute", points: amounts.map((y, i) => ({ x: i + 14, y })),
}], {
  width, text: scale === 1 ? undefined : { min: 12 * scale }, dense: true, legend: false, crosshair: true,
  x: { label: "December", domain: [14, 20] },
  y: { label: "Daily compute", unit: "USD", domain: [0, 0.7] },
  formatX: v => "Dec " + Math.round(v), formatY: v => "$" + v.toFixed(2),
});
function SpendingBoard() {
  const amount = useRef<HTMLParagraphElement>(null);
  const [typeScale, setTypeScale] = useState(1);
  useEffect(() => {
    const el = amount.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setTypeScale(Number(getComputedStyle(el).getPropertyValue("--sheet-type")) || 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const figure = useCallback((width: number) => dailyCost(width, typeScale), [typeScale]);
  const [hours, setHours] = useState(24);
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <BenchHeader active="spending" />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-8 md:py-12">
        <PageHeader title="Sandbox spending" description="Cover study · December 14–20 · Sample bill" />
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.15fr]">
          <Card className="space-y-3 p-5 shadow-[var(--shadow-card)]">
            <h2 className="text-lg font-semibold">Compute this week</h2>
            <p ref={amount} className="font-mono text-4xl">
              {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
                amounts.reduce((a, b) => a + b),
              )}
            </p>
            <div className="[&_.tgc-data]:[zoom:var(--sheet-type,1)]"><FigureView figure={figure} fitContainer /></div>
          </Card>
          <div className="grid gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">One sandbox</h2>
              <SegmentedControl
                aria-label="Hours of compute"
                value={String(hours)}
                onValueChange={(v) => setHours(Number(v))}
                options={[6, 12, 24].map((h) => ({ value: String(h), label: h + " h" }))}
              />
            </div>
            <PaintingStage painting={{ src: painting, focus: [4, 92] }}>
              <PriceDay
                caption="Sample compute estimate"
                hours={hours}
                machine={{ cpu: 2, memoryGb: 4 }}
                rows={[{ name: "Tangle", logo: knotImage, hourlyUsd: 0.05, ours: true }]}
              />
            </PaintingStage>
          </div>
        </div>
      </main>
    </div>
  );
}
export const Spending: Story = { render: () => <SpendingBoard /> };

type Example = { id: string; name: string; title: string };

// Only mount visible canvases. Hundreds of live Storybook runtimes in one tab
// would make the first field unusable. Keep every state in the page index.
function ControlBook() {
  const [stories, setStories] = useState<Example[]>([]);
  const [visible, setVisible] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState("");
  const [check, setCheck] = useState(true);
  const [level, setLevel] = useState([60]);
  const list = useRef<HTMLDivElement>(null);
  const sync = () => {
    const root = document.documentElement;
    for (const frame of list.current?.querySelectorAll("iframe") ?? []) {
      const doc = frame.contentDocument;
      if (!doc?.head) continue;
      doc.documentElement.dataset.theme = root.dataset.theme ?? "dark";
      if (root.dataset.designMode) doc.documentElement.dataset.designMode = root.dataset.designMode;
      else delete doc.documentElement.dataset.designMode;
      const style =
        doc.querySelector("style[data-control-look]") ?? doc.head.appendChild(doc.createElement("style"));
      style.setAttribute("data-control-look", "");
      style.textContent = document.querySelector("style[data-design-preview]")?.textContent ?? "";
    }
  };
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("./index.json", { signal: controller.signal })
      .then((response) => response.json())
      .then((data) =>
        setStories(
          Object.values(data.entries as Record<string, Example & { type: string }>)
            .filter((s) => s.type === "story" && s.title.startsWith("Primitives/"))
            .sort((a, b) => a.title.localeCompare(b.title)),
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      });
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true });
    observer.observe(document.head, { subtree: true, childList: true });
    return () => {
      controller.abort();
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      setVisible((prior) => {
        const next = new Set(prior);
        for (const entry of entries) {
          if (entry.isIntersecting) next.add(entry.target.id);
          else next.delete(entry.target.id);
        }
        return next;
      }),
    );
    list.current?.querySelectorAll("section").forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [stories]);
  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-10 text-foreground">
      <PageHeader title="Controls" />
      <div className="grid items-start gap-5 md:grid-cols-2">
        <SettingsSection id="control-fields" title="Fields">
          <div className="grid gap-4 p-4">
            <Input label="Study name" defaultValue="Switchyard cover" />
            <Input label="Profile link" error="Use a name without spaces." defaultValue="rowan vale" />
            <Input label="Workspace" disabled defaultValue="Cover studio" />
          </div>
        </SettingsSection>
        <SettingsSection id="control-choices" title="Choices">
          <div className="grid gap-4 p-4">
            <label className="flex items-center gap-3">
              <Checkbox checked={check} onCheckedChange={(v) => setCheck(v === true)} />
              Include crop notes
            </label>
            <label className="flex items-center gap-3">
              <Switch defaultChecked />
              Email a copy
            </label>
            <label>
              Cover width · {level[0]}%
              <Slider aria-label="Cover width" min={10} max={100} value={level} onValueChange={setLevel} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setCheck(true)}>Include notes</Button>
              <Button disabled>Unavailable</Button>
              <Button loading>Saving</Button>
            </div>
          </div>
        </SettingsSection>
      </div>
      <label className="grid max-w-md gap-2">
        Jump to a control or state
        <select
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            document.getElementById(e.target.value)?.scrollIntoView();
          }}
          className="h-11 w-full min-w-0 max-w-full rounded-lg border border-border bg-card px-3"
        >
          <option value="">Choose a story</option>
          {stories.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title.slice(11)} · {s.name}
            </option>
          ))}
        </select>
      </label>
      {loadError && (
        <p role="alert">
          Couldn’t load the control stories. <a href="">Reload</a>
        </p>
      )}
      <div ref={list} className="grid gap-6 md:grid-cols-2">
        {stories.map((s) => (
          <section key={s.id} id={s.id} className="min-w-0">
            <h2 className="mb-2 font-semibold">
              {s.title.slice(11)} · {s.name}
            </h2>
            <div className="h-72 overflow-hidden rounded-xl border border-border bg-card">
              {visible.has(s.id) && (
                <iframe
                  title={s.title + " " + s.name}
                  onLoad={sync}
                  src={
                    "./iframe.html?viewMode=story&embeddedControl=1&id=" +
                    encodeURIComponent(s.id) +
                    "&globals=theme:" +
                    (document.documentElement.dataset.theme ?? "dark")
                  }
                  className="h-full w-full border-0"
                />
              )}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
export const Controls: Story = { render: () => <ControlBook /> };

const editorState = (tab: string, exercise?: (panel: HTMLElement) => Promise<void>): Story => ({
  ...Inspector,
  parameters: { designPanelOpen: true },
  play: async ({ canvasElement }) => {
    const panel = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Design sheet" });
    await userEvent.click(within(panel).getByRole("radio", { name: tab }));
    await exercise?.(panel);
  },
});
export const WorkingLight = editorState("Color", async (panel) => {
  const controls = within(panel);
  await userEvent.selectOptions(controls.getByLabelText("Color role"), "working");
  const field = controls.getByLabelText("Working light hex");
  await userEvent.clear(field);
  const light = panel.ownerDocument.documentElement.dataset.theme?.includes("light");
  await userEvent.type(field, light ? "#0b6a8f" : "#7ad7ff");
});
export const TypeSettings = editorState("Type");
export const SurfaceSettings = editorState("Surface");
export const MotionSettings = editorState("Motion");
export const ReadingWarning = editorState("Color", async (panel) => {
  const controls = within(panel);
  await userEvent.selectOptions(controls.getByLabelText("Color role"), "text");
  const field = controls.getByLabelText("Body text hex");
  await userEvent.clear(field);
  const light = panel.ownerDocument.documentElement.dataset.theme?.includes("light");
  await userEvent.type(field, light ? "#ffffff" : "#0b0a13");
});
