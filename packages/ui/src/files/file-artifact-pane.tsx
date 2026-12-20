import { lazy, Suspense } from "react";
import {
  type DocumentEditorBackend,
  type DocumentEditorMode,
  type DocumentEditorPaneCollaborationConfig,
} from "../editor/document-editor-pane";
import { cn } from "../lib/utils";
import { ArtifactPane, type ArtifactPaneProps } from "../primitives/artifact-pane";
import { fileFrameProps, FileNotice } from "./file-card";
import { detectFileFormat } from "./file-format";
import { FileViewer, type FilePreviewProps } from "./file-preview";
import { FileTabs, type FileTabData } from "./file-tabs";

const LazyDocumentEditorPane = lazy(async () => {
  const module = await import("../editor/document-editor-pane");
  return { default: module.DocumentEditorPane };
});

export interface FileArtifactPaneEditorOptions {
  enabled?: boolean;
  /** Persisted baseline when content is the current draft. */
  savedContent?: string;
  /** Whether the draft has unsaved edits, when the host tracks that itself. Overrides `savedContent`. */
  dirty?: boolean;
  mode?: DocumentEditorMode;
  defaultMode?: DocumentEditorMode;
  onModeChange?: (mode: DocumentEditorMode) => void;
  backend?: DocumentEditorBackend;
  collaboration?: DocumentEditorPaneCollaborationConfig;
  placeholder?: string;
  autoFocus?: boolean;
  readOnly?: boolean;
  saving?: boolean;
  saveLabel?: string;
  onChange?: (markdown: string) => void;
  onSave?: (markdown: string) => Promise<void> | void;
  previewClassName?: string;
  editorClassName?: string;
}

export interface FileArtifactPaneProps extends Omit<FilePreviewProps, "className"> {
  path?: string;
  tabs?: FileTabData[];
  activeTabId?: string;
  onTabSelect?: (id: string) => void;
  onTabClose?: (id: string) => void;
  eyebrow?: ArtifactPaneProps["eyebrow"];
  meta?: ArtifactPaneProps["meta"];
  toolbar?: ArtifactPaneProps["toolbar"];
  footer?: ArtifactPaneProps["footer"];
  className?: string;
  headerClassName?: ArtifactPaneProps["headerClassName"];
  hideTitleBlock?: ArtifactPaneProps["hideTitleBlock"];
  editor?: FileArtifactPaneEditorOptions;
}

/**
 * FileArtifactPane — opinionated artifact frame for file previews with tabs and
 * header actions. The body is `FilePreview`, so every kind it renders (image,
 * PDF, video, audio, CSV, spreadsheet, markdown, code, text) renders here too;
 * `onDownload` drives both the header button and the body's download cards.
 */
export function FileArtifactPane({
  filename,
  content,
  worksheets,
  blobUrl,
  mimeType,
  size,
  onClose,
  onDownload,
  urlTransform,
  path,
  tabs = [],
  activeTabId,
  onTabSelect,
  onTabClose,
  eyebrow,
  meta,
  toolbar,
  footer,
  className,
  headerClassName,
  hideTitleBlock,
  editor,
}: FileArtifactPaneProps) {
  const showTabs = tabs.length > 0 && onTabSelect && onTabClose;
  const paneTabs = showTabs ? (
    <FileTabs
      tabs={tabs}
      activeId={activeTabId}
      onSelect={onTabSelect}
      onClose={onTabClose}
      className="shadow-none"
    />
  ) : undefined;
  const isMarkdown =
    detectFileFormat(filename, mimeType) === "markdown" ||
    (path ? detectFileFormat(path, mimeType) === "markdown" : false);
  const isEditableMarkdown = isMarkdown && editor?.enabled;
  const pane = { eyebrow, subtitle: path, tabs: paneTabs, meta, toolbar, footer, headerClassName, hideTitleBlock };

  if (isEditableMarkdown) {
    const frame = fileFrameProps({ ...pane, filename, mimeType, className, onDownload, onClose });
    return (
      <Suspense fallback={<ArtifactPane {...frame}><FileNotice>Loading editor…</FileNotice></ArtifactPane>}>
        <LazyDocumentEditorPane
          {...frame}
          markdown={content ?? ""}
          savedMarkdown={editor.savedContent}
          dirty={editor.dirty}
          urlTransform={urlTransform}
          mode={editor.mode}
          defaultMode={editor.defaultMode}
          onModeChange={editor.onModeChange}
          backend={editor.backend}
          collaboration={editor.collaboration}
          placeholder={editor.placeholder}
          autoFocus={editor.autoFocus}
          readOnly={editor.readOnly}
          saving={editor.saving}
          saveLabel={editor.saveLabel}
          onChange={editor.onChange}
          onSave={editor.onSave}
          previewClassName={cn("m-0 rounded-none border-0 bg-transparent p-4", editor.previewClassName)}
          editorClassName={editor.editorClassName}
        />
      </Suspense>
    );
  }

  return <FileViewer filename={filename} content={content} worksheets={worksheets} blobUrl={blobUrl} mimeType={mimeType}
    size={size} urlTransform={urlTransform} onClose={onClose} onDownload={onDownload} className={className}
    pane={pane} />;
}
