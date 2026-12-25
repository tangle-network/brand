import { PdfPages } from "../pdf-viewer";
import { FileControls } from "./file-controls";
import type { ReaderProps } from "./readers";

/** Read a part at a time: a paper opens on the bytes its first pages need. */
export default function PdfReader({ file, path }: ReaderProps) {
  return <PdfPages bytes={file} filename={path.slice(path.lastIndexOf("/") + 1)} renderFrame={(body, controls) => <><FileControls>{controls}</FileControls><div className="flex h-full min-h-0 flex-col">{body}</div></>} />;
}
