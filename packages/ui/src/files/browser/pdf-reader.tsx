import { PdfPages } from "../pdf-viewer";
import { FileControls } from "./file-controls";
import { useFileUrl } from "./media-reader";
import type { ReaderProps } from "./readers";

export default function PdfReader(props: ReaderProps) {
  const url = useFileUrl(props);
  return url ? <PdfPages src={url} filename={props.path} size={props.file.size} renderFrame={(body, controls) => <><FileControls>{controls}</FileControls><div className="flex h-full min-h-0 flex-col">{body}</div></>} /> : null;
}
