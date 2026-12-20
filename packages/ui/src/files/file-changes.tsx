import { lazy, Suspense } from "react";

export interface FileChangesProps {
  path?: string;
  patch?: string;
  before?: string;
  after?: string;
  initialLayout?: "unified" | "split";
}

// Keep the diff engine out of transcripts that only show text or commands.
const PierreChanges = lazy(() => import("./pierre-file-changes"));

export function FileChanges(props: FileChangesProps) {
  return <Suspense fallback={<p role="status" className="text-sm">Reading changes…</p>}>
    <PierreChanges {...props} />
  </Suspense>;
}
