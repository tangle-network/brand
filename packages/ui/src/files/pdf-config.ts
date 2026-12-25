// Apart from the loader, so the types of an entry that exports these do not name pdfjs-dist.
export interface PdfViewerConfig {
  /**
   * URL of `pdfjs-dist/legacy/build/pdf.worker.min.mjs` from the installed
   * pdfjs-dist, served by the app. Moves PDF parsing off the main thread.
   */
  workerSrc?: string;
  /**
   * Base URL, ending in `/`, under which the app serves the `wasm/`, `cmaps/`,
   * `standard_fonts/` and `iccs/` directories of the installed pdfjs-dist.
   * Needed for scanned pages, CJK text and non-embedded fonts.
   */
  assetsUrl?: string;
}

let config: PdfViewerConfig = {};

/**
 * Sets the page-wide pdf.js worker and asset locations. Call it once, before
 * the first `PdfViewer` renders; a worker set afterwards applies only when no
 * document has loaded the main-thread worker yet.
 */
export function configurePdfViewer(next: PdfViewerConfig): void {
  config = { ...next };
}

export const pdfViewerConfig = (): PdfViewerConfig => config;
