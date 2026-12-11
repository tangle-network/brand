"use client";

import * as React from "react";
import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { bindSettingsNav } from "../presentation";

export interface PageShellProps {
  children?: ReactNode;
  /** Optional reading layout. Content, routing and navigation interaction stay caller-owned. */
  navigation?: ReactNode;
  article?: ReactNode;
  outline?: ReactNode;
  /** Spans the reading layout above navigation and article, such as the page's `PageHeader`. */
  header?: ReactNode;
  /**
   * The reading layout's measure. `reading` (default) is the 42rem document
   * column. `settings` is a 48rem column of cards whose navigation is a sticky
   * 13rem column of rows when its frame is at least 60rem wide, and a sticky
   * 56px tab strip under the header below that; the current link
   * (`aria-current="page"`) is centred by scrolling the strip only
   * ({@link bindSettingsNav}). Put links (or a list of links) in `navigation`;
   * an `svg` in a link shows only in the column, and an element with
   * `data-count` sits at its end. A host whose page scrolls under its own
   * sticky header sets `--tangle-settings-sticky-top` on the frame or an
   * ancestor, such as `var(--shell-header-height)`, and the nav sticks below it.
   */
  measure?: "reading" | "settings";
  navigationLabel?: string;
  outlineLabel?: string;
  /** Own vertical scrolling inside a fixed-height workspace. Names the keyboard-accessible region. */
  scrollLabel?: string;
  className?: string;
}

/**
 * Ported from sandbox-ui/src/primitives/page-shell.tsx. An optional bounded
 * width, gutter and vertical rhythm, not an application shell or a card grid.
 * The caller owns landmarks, routing, auth, navigation and data state.
 * Without slots, className overrides the bound/gutters, or omit it for a
 * workbench layout. With slots it goes on the reading grid. With
 * `measure="settings"` it goes on the frame, the width the layout answers to,
 * so a `max-w-*` there bounds the measure and a narrow frame gets the strip.
 */
export function PageShell({
  children, className, scrollLabel, navigation, article, outline, header,
  measure = "reading", navigationLabel = "Sections", outlineLabel = "On this page",
}: PageShellProps) {
  const navRef = React.useRef<HTMLElement>(null);
  const settings = measure === "settings";
  const hasNavigation = Boolean(navigation);
  React.useEffect(() => (settings && hasNavigation && navRef.current ? bindSettingsNav(navRef.current) : undefined), [settings, hasNavigation]);
  let content: React.ReactElement;
  if (navigation || article || outline || header || settings) {
    const shell = <div className={cn("tangle-reading-shell", !settings && className)} data-measure={settings ? "settings" : undefined}>
      {header && <div className="tangle-reading-header">{header}</div>}
      {navigation && <nav ref={navRef} aria-label={navigationLabel} className="tangle-reading-nav">{navigation}</nav>}
      <article className="tangle-reading-article">{article ?? children}</article>
      {outline && <aside aria-label={outlineLabel} className="tangle-reading-outline">{outline}</aside>}
    </div>;
    // The frame is the width container the settings layout answers to, so the
    // navigation switches on the content area's width, not the viewport's.
    content = settings ? <div className={cn("tangle-settings-frame", className)}>{shell}</div> : shell;
  } else {
    content = (
      <div className={cn("mx-auto min-w-0 w-full max-w-6xl space-y-8 px-6 py-8 lg:px-8", className)}>
        {children}
      </div>
    );
  }
  if (!scrollLabel) return content;
  return (
    <div
      role="region"
      aria-label={scrollLabel}
      tabIndex={0}
      className="h-full min-h-0 min-w-0 overflow-y-auto overscroll-y-contain focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2"
    >
      {content}
    </div>
  );
}
