import type { Meta, StoryObj } from "@storybook/react";
import { Download } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "../../primitives/button";
import { FileBrowser } from "./file-browser";
import { gigabyteSource, linuxSource, documentsSource, packSource, playSource, repositorySource } from "./file-browser.fixtures";
import { FileError, readHttp, type FileSource } from "./source";
import { Glance } from "./try-it.fixtures";
import { sealedPage } from "./sealed-page.fixtures";

const meta = { title: "Files/File browser", component: FileBrowser, parameters: { layout: "fullscreen" } } satisfies Meta<typeof FileBrowser>;
export default meta;
type Story = StoryObj;

const Page = ({ children }: { children: ReactNode }) => <div className="h-dvh">{children}</div>;
const readers = [sealedPage];

function Over({ make, ...props }: { make: () => FileSource } & Omit<Parameters<typeof FileBrowser>[0], "source">) {
  const source = useMemo(make, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Page><FileBrowser source={source} readers={readers} page {...props} /></Page>;
}

/** A real repository with its releases to compare with. */
export const Repository: Story = { render: () => <Over make={repositorySource} title="@tangle-network/ui" /> };
/** The public files of a finished play, only to read. */
export const PublicPost: Story = { render: () => <Over make={playSource} title="The World, Warm" actions={<Button variant="ghost" size="icon-sm" aria-label="Download every file"><Download aria-hidden /></Button>} /> };
/** One JSON file that holds a whole play opens as a folder, beside records and plain JSON. */
export const Packs: Story = { render: () => <Over make={packSource} start="index.json" /> };
export const Documents: Story = { render: () => <Over make={documentsSource} path="interview-notes.pdf" /> };
/** 86,680 files. Opening one needs a connection. */
export const HugeTree: Story = { render: () => <Over make={linuxSource} title="linux 6.12" start="Makefile" /> };
/** One text file of a gigabyte, read in ranges. */
export const HugeFile: Story = { render: () => <Over make={gigabyteSource} remember={false} /> };
/** A file served over HTTP from `?file=`, for measuring. */
export const Served: Story = { render: () => <Over remember={false} make={() => {
  const url = new URLSearchParams(location.search).get("file") ?? "/served.log";
  return { id: "served", list: async () => [{ path: "served.log" }], read: (_path, options) => readHttp(url, options) };
}} /> };

function Working({ online = true }: { online?: boolean }) {
  const source = useMemo(() => repositorySource("working"), []);
  useEffect(() => { const start = setTimeout(() => source.replay(), 1200); return () => clearTimeout(start); }, [source]);
  useEffect(() => { if (!online) { const drop = setTimeout(() => source.setOnline(false), 2500); return () => clearTimeout(drop); } }, [source, online]);
  return <Page><FileBrowser source={source} readers={readers} page remember={false} title="@tangle-network/ui" /></Page>;
}
/** An agent writes while someone reads. */
export const AgentWriting: Story = { render: () => <Working /> };
/** The connection drops. What is open stays. */
export const Offline: Story = { render: () => <Working online={false} /> };
const failing = (trouble: "denied" | "busy" | "offline"): (() => FileSource) => () => ({ id: trouble, list: async () => { throw new FileError(trouble); }, read: async () => { throw new FileError(trouble); } });
export const Failed: Story = { render: () => <Over make={failing("busy")} remember={false} /> };
export const Empty: Story = { render: () => <Over make={() => ({ id: "empty", list: async () => [], read: async () => { throw new FileError("gone"); } })} remember={false} /> };

/** One file in a chat: its name, its controls and nothing else. */
export const OneFileInAChat: Story = { render: () => <Glance /> };
