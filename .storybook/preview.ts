import type { Preview } from "@storybook/react";
// The faces the brand theme names (--font-sans, --font-mono), bundled so a story draws the same offline,
// behind a proxy and in a test sandbox as it does in an app.
import "@fontsource-variable/inter";
import "@fontsource/geist-mono/400.css";
import "@fontsource/geist-mono/500.css";
import "@fontsource/geist-mono/600.css";
import "@fontsource/geist-mono/700.css";
import "./storybook.css";

import { createElement, Fragment } from "react";
import { DesignPanel } from "../packages/ui/src/design-panel";

const THEMES = [
  { value: "dark", title: "Spring · dark" },
  { value: "light", title: "Spring · light" },
  { value: "aubergine", title: "Aubergine" },
  { value: "aubergine-light", title: "Aubergine · light" },
  ...["ink", "desk", "lamp"].flatMap(look => [
    { value: look, title: look[0]!.toUpperCase() + look.slice(1) },
    { value: look + "-light", title: look[0]!.toUpperCase() + look.slice(1) + " · light" },
  ]),
] as const;

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Brand theme",
      defaultValue: "dark",
      toolbar: {
        title: "Theme",
        icon: "paintbrush",
        dynamicTitle: true,
        items: THEMES.map((t) => ({ value: t.value, title: t.title })),
      },
    },
  },
  parameters: {
    backgrounds: { disable: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = (context.globals.theme as string) ?? "dark";
      if (typeof document !== "undefined") {
        // Every theme (incl. dark/light) is a data-theme scope; the spine + @theme
        // layer re-skin from it. Body tracks the theme's own canvas token.
        if (!context.id.startsWith("chat-account-menu--") || !document.documentElement.dataset.chatLook)
          document.documentElement.setAttribute("data-theme", theme);
        document.body.style.background = "var(--bg-root)";
      }
      const bench = context.id.startsWith("design-bench--");
      const manager = typeof window !== "undefined" && window.parent !== window && !location.search.includes("embeddedControl");
      if ((!manager && !bench) || context.viewMode !== "story") return Story();
      return createElement(Fragment, null, createElement(Story), createElement(DesignPanel, {
        storageKey: "tangle.storybook.design-sheet", initiallyOpen: context.id === "design-bench--inspector" || context.parameters.designPanelOpen === true,
      }));
    },
  ],
};

export default preview;
