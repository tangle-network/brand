import { useEffect, useState } from "react";
import type { FileReader, ReaderProps } from "./readers";

/** A host's own reader: a page runs sealed off from the app, with no network, storage or way back. A real host brings its own rules. */
function SealedPage({ file, path }: ReaderProps) {
  const [words, setWords] = useState<string>();
  useEffect(() => { let current = true; void file.text().then(text => { if (current) setWords(text); }); return () => { current = false; }; }, [file]);
  return words === undefined ? null : <iframe title={path} sandbox="allow-scripts" srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:">${words}`} className="block size-full border-0 bg-white" />;
}
export const sealedPage: FileReader = { id: "page", label: "Page", reads: file => !file.binary && /\.html?$/i.test(file.path), Reader: SealedPage };
