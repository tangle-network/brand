import { defaultLook, workspaceLooks, type WorkspaceLook } from "./palette.generated.js";
export { Logo, TangleKnot, TangleWordmark, type LogoProps, type TangleKnotProps, type TangleWordmarkProps } from "./logo.js";
export { defaultLook, workspaceLooks, type WorkspaceLook, palettes, terminalPalette, type BrandPalette } from "./palette.generated.js";
export { knot, knotGradientIds, knotSvg, wordmark, wordmarkSvg } from "./knot.js";

/** The document head and the hydrated account control must use the same keys and defaults. */
export function workspaceAppearanceSettings(accountId: string, initialMode: "system" | "dark" | "light" = "system", initialLook: WorkspaceLook = defaultLook) {
  const key = `tangle:appearance:${encodeURIComponent(accountId)}`;
  const modeKey = key + ":mode";
  const lookKey = key + ":look";
  // Serialize only validated choices. Escape '<' even inside account keys so
  // a caller may place the script in a nonce-bearing head before stylesheets.
  const literal = (value: unknown) => JSON.stringify(value).replace(/</g, "\\u003c");
  const initialScript = `(function(){var l=${literal(initialLook)},m=${literal(initialMode)},v;
try{v=localStorage.getItem(${literal(lookKey)});if(${literal(workspaceLooks)}.includes(v))l=v;
v=localStorage.getItem(${literal(modeKey)});if(["system","dark","light"].includes(v))m=v}catch(e){}
if(m==="system")m=!window.matchMedia||matchMedia(${literal("(prefers-color-scheme: dark)")}).matches?"dark":"light";
var r=document.documentElement;r.dataset.theme=l===${literal(defaultLook)}?m:l+(m==="light"?"-light":"");
r.dataset.chatLook=l;r.classList.toggle("dark",m==="dark");r.classList.toggle("light",m==="light")})();`;
  return { modeKey, lookKey, initialScript };
}
