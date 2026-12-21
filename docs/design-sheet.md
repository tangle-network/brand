# Design sheets

Start in **Design → Bench → Workspace** in Storybook. Open **Design sheet** in the top-right corner and change one thing while the file, conversation and draft are in view. Switch to the feed, settings, spending or controls to see the same edit on a different task. The controls page opens every story in the Primitives group, including keyboard, empty, selected, disabled and pending examples.

## Write a sheet

A sheet is a JSON object. Empty braces give you Spring. A single brand colour is enough.

```json
{ "color": { "brand": "#6653bd" } }
```

This example keeps Spring’s paper and ink, gives cards a slightly larger step off the page and leaves more room around the controls.

```json
{
  "extends": "spring",
  "color": { "brand": "#6653bd" },
  "type": { "base": 16, "ratio": 1.2, "weight": 600 },
  "shape": { "radius": 9 },
  "space": { "density": 1.15 },
  "depth": { "step": 1.16, "shadow": 1.25, "highlight": 1 },
  "motion": { "speed": 1, "spring": 1.56 }
}
```

| Field | Default and effect |
| --- | --- |
| `extends` | `spring`, `ink`, `desk` or `lamp`. Selects the installed finish and fills in omitted fields. |
| `color` | Each role accepts `"#rrggbb"` for both modes or a pair such as `["#191826", "#ffffff"]` in dark, light order. Start with `page`, `panel`, `text` and `brand`. The engine derives related planes, marks, focus and readable button ink. |
| `color.working` | Sets the light on running chats, composer activity and progress pulses. Spring uses gold (`#d5ac7a` in dark and `#8f5f2c` in light). Each colour must reach 3:1 on the supported surfaces. Selection keeps its own fill. |
| `type.sans`, `type.mono` | Inter and Geist Mono with system fallbacks. Supply CSS family lists. Load the fonts in the host. |
| `type.base`, `ratio`, `weight` | 16 CSS pixels (14–22), 1.2 (1.05–1.45), 600 (400–800). Scale the shipped optical sizes around body text, with a 12px floor. |
| `shape.radius` | 8px (0–20). Scales the corner family, including the 26px composer. Pills stay round. |
| `space.density` | 1 (0.7–1.6). Multiplies the four-pixel spacing unit and chat insets. Touch targets keep their minimum size. |
| `depth.step` | 1 (0–2). Sets the distance of the working planes from the dark canvas or light paper. Zero brings the planes together. |
| `depth.shadow`, `highlight` | 1 each (0–3). Adjust the shadow and top light independently using the look’s sampled layers. |
| `motion.speed`, `spring` | 1× (0.4–2) and 1.56 (0–2.5). Speed divides durations. Spring sets the second coordinate of the reference curve. Reduced motion takes precedence. |

The four installed [look files](../packages/brand/looks) also specify sampled colours for rail, raised, overlay, edge, current row, secondary, muted and dim text, mark, accent, focus, success, warning, danger, cable and pulse. The `finish` group holds the exact `lift` and overlay `shadow` layers, also in dark, light order. The registry loads these samples for the named finish. Product-specific numeric ladders live in the adjacent `products` directory.

## Check and use a sheet

The same `compileSheet` function runs in the generator and browser. It returns CSS custom properties for both modes, including the inherited Brand roles, plus per-mode measurements and warnings. Keys omit the leading `--`. An error names the failing mode and pair. Body text must reach 4.5:1 on its supported planes, and focus and marks must reach 3:1. Headings share the body ink. The live editor keeps the last readable sheet on screen while the invalid field stays editable.

Adjacent page, panel, raised and overlay fills are measured in OKLab lightness points. Below two points the editor names the pair. It also reports reversed dark steps. Light alternates paper and well. For example, Ink light has a white page and panel, so its original appearance carries a warning. The measurements describe fills and skip shadows. Review the actual overlap on the bench before choosing a look.

```js
import { compileSheet, sheetStyles } from "@tangle-network/brand/design-sheet";

const compiled = compileSheet({ space: { density: 1.15 } });
const css = sheetStyles(compiled);
```

Use **Copy sheet** to save JSON from the editor. **Reset** restores the selected look. To ship a file named `studio.json`, generate plain CSS from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --silent looks:css studio.json > studio.css
```

Load that CSS after Brand and UI. Set `data-design-mode="dark"` or `"light"` on the same root as the normal Brand theme. Keep its `data-theme` and look-specific component props in sync with the selected finish. For example, a dark Ink root uses `data-theme="ink"` and `data-design-mode="dark"`. The usual nested and explicitly pinned code surfaces keep their own scopes.

In a React app, import `DesignPanel` from `@tangle-network/ui/design-panel` in the development entry and mount `<DesignPanel />` next to the app. It uses the same Brand and UI styles as the other controls. Pass a `storageKey` to retain the edit across navigation in the same tab. This separate entry keeps the editor out of the regular UI and Brand imports.

## Compare a folder

Use JSON files in a scratch directory, one per candidate. Keep one empty sheet as the Spring control. From a fresh clone run the following commands.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm --filter @tangle-network/ui... build
pnpm build-storybook --test --quiet
pnpm looks:wall ./candidates ./look-wall
```

Open `look-wall/index.html` locally. Pick a screen, width and mode to compare the same product state across every candidate. Use **Compare** and **Beside** to place two candidates next to each other. Open an image at full size or expand its sheet. Each entry shows its lowest body and mark contrast, the three adjacent lightness differences and any warnings. Invalid sheets keep their error in the wall and receive no picture. The optional third argument selects another built Storybook directory. The capture uses the static build and local assets.

To change an installed look, edit its JSON, run `pnpm --filter @tangle-network/brand gen:ladders`, then `gen:compat` and `gen:palette` in the same package. The build checks the generated files. Follow the [design review walk](design-climb.md#review-walk) on the workspace and phone before release.
