import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { WorkFigure, WorkReportSpread, WorkReportSkeleton } from "./work-figure";
import { Button } from "../primitives/button";
import { PageHeader } from "../primitives/page-header";
import { WorkReader } from "./work-reader";

export default { title: "Chat/Work figure", parameters: { layout: "fullscreen" } } satisfies Meta;

const title = "Summons in a civil action";
const page = "/fixtures/summons-ao440-page-1.png";
const pdf = "/fixtures/summons-ao440.pdf";

// The preview is page one of the same unfilled US Courts form used by the PdfViewer stories.
function DocumentPage({ feature = false }: { feature?: boolean }) {
  const [open, setOpen] = useState(false);
  return <section className="mx-auto max-w-5xl bg-background p-5 text-foreground sm:p-8">
    <WorkReportSpread
      variant={feature ? "feature" : "plain"}
      footer={feature && <><span>United States Courts · Civil forms</span><a className="underline" href={pdf}>Open both pages</a></>}
      introduction={feature ? <PageHeader presentation="feature" level={2} eyebrow="AO 440 · Page 1 of 2"
        title={title} description="The first page names the parties. The second records proof of service."
        actions={<Button onClick={() => setOpen(true)}>Inspect summons</Button>}/>
        : <div className="space-y-2">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p>Form AO 440 includes the summons and a second page for proof of service.</p>
      </div>}
      evidence={<WorkFigure title="Page 1 of 2" detail="United States Courts · AO 440, revision 06/12"
        onInspect={() => setOpen(true)}>
        <img src={page} alt="First page of blank summons form AO 440" className="mx-auto block h-auto max-h-80 max-w-full" />
      </WorkFigure>}
    />
    <WorkReader title={title} meta="Page 1 of 2" open={open} onOpenChange={setOpen}
      actions={<a href={pdf} target="_blank" rel="noreferrer" className="text-sm underline underline-offset-4">Open PDF</a>}>
      <img src={page} alt="First page of blank summons form AO 440" className="block h-auto w-full" />
    </WorkReader>
  </section>;
}

export const SavedDocumentPage: StoryObj = { render: () => <DocumentPage /> };

export const FeaturedDocument: StoryObj = { render: () => <DocumentPage feature /> };

export const PendingDocument: StoryObj = {
  render: () => <div className="mx-auto max-w-5xl bg-background p-5 text-foreground sm:p-8">
    <WorkReportSkeleton label="Opening summons"/>
  </div>,
};
