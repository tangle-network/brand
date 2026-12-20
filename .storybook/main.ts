import { workspaceAppearanceSettings } from "@tangle-network/brand";
import type { StorybookConfig } from "@storybook/react-vite";

// PdfViewer stories read real PDFs from ./fixtures and the pdf.js worker and
// decoder assets from the installed pdfjs-dist, served the way an app would.
const pdfjs = "../packages/ui/node_modules/pdfjs-dist";

const config: StorybookConfig = {
  stories: ["../packages/*/src/**/*.stories.@(ts|tsx)"],
  previewHead: head => {
    // These account stories represent a signed-in person. Apply the saved choice
    // before the iframe paints, including on a hard reload of a named story.
    const dark = workspaceAppearanceSettings("rowan-vale", "dark").initialScript;
    const light = workspaceAppearanceSettings("rowan-vale", "light").initialScript;
    return `<script>(function(){var id=new URLSearchParams(location.search).get("id")||"";
if(!id.startsWith("chat-account-menu--"))return;if(id.includes("--light")){${light}}else{${dark}}})();</script>` + head;
  },
  addons: ["@storybook/addon-docs"],
  framework: { name: "@storybook/react-vite", options: {} },
  staticDirs: [
    { from: "./fixtures", to: "/fixtures" },
    { from: `${pdfjs}/legacy/build`, to: "/pdfjs/legacy/build" },
    ...["wasm", "cmaps", "standard_fonts", "iccs"].map((directory) => ({
      from: `${pdfjs}/${directory}`,
      to: `/pdfjs/${directory}`,
    })),
  ],
};

export default config;
