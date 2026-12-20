import { defaultLook, workspaceAppearanceSettings, workspaceLooks, type WorkspaceLook } from "@tangle-network/brand";
import { useEffect, useSyncExternalStore } from "react";

type Theme = "light" | "dark" | "system";
type Mode = Exclude<Theme, "system">;

const preferenceEvent = "tangle:theme-preference";
const systemQuery = "(prefers-color-scheme: dark)";
// Only existing, paired Brand themes. Never turn an arbitrary product identity
// (notably Intelligence) into data-theme="light" or data-theme="dark".
const namedModes = [
  { dark: "aubergine", light: "aubergine-light" },
  { dark: "arena", light: "arena-light" },
  { dark: "super", light: "super-light" },
  { dark: "tangle-dark", light: "tangle-light" },
  { dark: "agents", light: "agents-light" },
  ...workspaceLooks.map(look => ({ dark: look, light: look + "-light" })),
] as const;

export interface ThemeControllerOptions {
  storageKey?: string;
  defaultTheme?: Theme;
  /** Persisted spellings, including null to remove a system preference. */
  storageValues?: Partial<Record<Theme, string | null>>;
  /** Product mode attribute; absent mode values remove the attribute. */
  attribute?: { name: string; light?: string; dark?: string };
}

function isTheme(value: unknown): value is Theme {
  return value === "light" || value === "dark" || value === "system";
}

function getSystemTheme(): Mode {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia(systemQuery).matches ? "dark" : "light";
}

function subscribeSystem(notify: () => void) {
  if (!window.matchMedia) return () => {};
  const media = window.matchMedia(systemQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** Create once at module scope. Each product owns its persisted names, not a second theme engine. */
export function createThemeController({ storageKey = "theme", defaultTheme = "system", storageValues, attribute }: ThemeControllerOptions = {}) {
  const values = { light: "light", dark: "dark", system: null, ...storageValues };
  const eventName = `${preferenceEvent}:${storageKey}`;
  // Client-only cache keeps storage-denied controls usable. SSR never writes it.
  let preference: Theme | undefined;
  let persisted: string | null | undefined;
  const decode = (value: string | null): Theme =>
    (Object.keys(values) as Theme[]).find(theme => value !== null && values[theme] === value) ??
    (value === "system" && values.system === null ? "system" : defaultTheme);
  const serverTheme = () => defaultTheme;
  const serverMode = (): Mode => defaultTheme === "system" ? "dark" : defaultTheme;
  function readInitialTheme(): Theme {
    try {
      const stored = window.localStorage.getItem(storageKey);
      persisted = stored;
      if (stored !== null && (Object.values(values).includes(stored) || (stored === "system" && values.system === null))) return decode(stored);
    } catch { /* Storage is optional. */ }
    if (attribute || defaultTheme !== "system") return defaultTheme;
    const root = document.documentElement;
    const named = root.getAttribute("data-theme");
    if (named === "light" || named === "dark") return named;
    for (const pair of namedModes) {
      if (named === pair.light) return "light";
      if (named === pair.dark) return "dark";
    }
    if (root.classList.contains("light")) return "light";
    if (root.classList.contains("dark")) return "dark";
    const legacy = root.getAttribute("data-sandbox-theme");
    return legacy === "vault" || legacy === "dawn" ? "light" : defaultTheme;
  }
  function getTheme(): Theme {
    if (typeof window === "undefined") return defaultTheme;
    if (preference === undefined) return preference = readInitialTheme();
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored !== persisted) { persisted = stored; preference = decode(stored); }
    } catch { /* Keep the last choice when storage becomes unavailable. */ }
    return preference;
  }
  /** Apply a temporary page mode without overwriting the user's preference. */
  function applyTheme(theme: Theme = getTheme()) {
    if (typeof document === "undefined") return;
    const mode = theme === "system" ? getSystemTheme() : theme;
    const root = document.documentElement;
    root.classList.toggle("dark", mode === "dark");
    root.classList.toggle("light", !attribute && mode === "light");
    if (attribute) {
      const value = attribute[mode];
      if (value === undefined) root.removeAttribute(attribute.name);
      else root.setAttribute(attribute.name, value);
    } else {
      const named = root.getAttribute("data-theme");
      if (named === "dark" || named === "light") root.setAttribute("data-theme", mode);
      else {
        const pair = namedModes.find(pair => named === pair.dark || named === pair.light);
        if (pair) root.setAttribute("data-theme", pair[mode]);
      }
    }
  }
  function setTheme(next: Theme) {
    if (!isTheme(next) || typeof window === "undefined") return;
    preference = next;
    try {
      const value = values[next];
      if (value === null) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, value);
      persisted = value;
    } catch { /* Keep the in-memory preference when storage is unavailable. */ }
    applyTheme(next);
    window.dispatchEvent(new CustomEvent(eventName, { detail: next }));
  }
  function subscribeTheme(notify: () => void) {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey && event.key !== null) return;
      persisted = event.newValue;
      preference = decode(event.newValue);
      notify();
    };
    const onPreference = (event: Event) => {
      const next = (event as CustomEvent<Theme>).detail;
      if (isTheme(next)) preference = next;
      notify();
    };
    window.addEventListener(eventName, onPreference);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(eventName, onPreference);
      window.removeEventListener("storage", onStorage);
    };
  }
  function useTheme() {
    const theme = useSyncExternalStore(subscribeTheme, getTheme, serverTheme);
    const system = useSyncExternalStore(subscribeSystem, getSystemTheme, serverMode);
    const resolvedTheme = theme === "system" ? system : theme;
    useEffect(() => { applyTheme(getTheme()); }, [resolvedTheme]);
    return { theme, setTheme, resolvedTheme };
  }
  return { useTheme, getTheme, setTheme, applyTheme };
}

/** Create one controller for the signed-in person. Mount useAppearance in the app
 * shell so system changes also apply while the account menu is closed. */
export function createAccountAppearance(accountId: string, initialMode: Theme = "system", initialLook: WorkspaceLook = defaultLook) {
  const { modeKey, lookKey, initialScript } = workspaceAppearanceSettings(accountId, initialMode, initialLook);
  const modes = createThemeController({ storageKey: modeKey, defaultTheme: initialMode,
    storageValues: { system: "system" }, attribute: { name: "data-theme", dark: "dark", light: "light" } });
  let memoryLook: WorkspaceLook = initialLook;
  let storedLook: string | null | undefined;
  const valid = (value: unknown): value is WorkspaceLook => workspaceLooks.some(look => look === value);
  function getLook() {
    try {
      const value = window.localStorage.getItem(lookKey);
      if (value !== storedLook) memoryLook = valid(value) ? value : initialLook;
      storedLook = value;
    } catch { /* Keep the choice for this visit if storage is unavailable. */ }
    return memoryLook;
  }
  function apply(look: WorkspaceLook, mode: Mode) {
    const root = document.documentElement;
    root.dataset.theme = look === defaultLook ? mode : look + (mode === "light" ? "-light" : "");
    root.dataset.chatLook = look;
    root.classList.toggle("dark", mode === "dark");
    root.classList.toggle("light", mode === "light");
  }
  function subscribe(notify: () => void) {
    const storage = (event: StorageEvent) => { if (!event.key || event.key === lookKey) notify(); };
    window.addEventListener(lookKey, notify);
    window.addEventListener("storage", storage);
    return () => { window.removeEventListener(lookKey, notify); window.removeEventListener("storage", storage); };
  }
  function useAppearance() {
    const { theme, setTheme, resolvedTheme } = modes.useTheme();
    const look = useSyncExternalStore(subscribe, getLook, () => initialLook);
    const setLook = (next: WorkspaceLook) => {
      if (!valid(next)) return;
      memoryLook = next;
      try { window.localStorage.setItem(lookKey, next); storedLook = next; } catch { /* Storage is optional. */ }
      apply(next, resolvedTheme);
      window.dispatchEvent(new Event(lookKey));
    };
    useEffect(() => {
      // Hydration starts with the server snapshot. Preserve the head script's
      // saved choice until React subscribes to the browser's current values.
      const current = modes.getTheme();
      apply(getLook(), current === "system" ? getSystemTheme() : current);
    }, [look, resolvedTheme, theme]);
    return { look, setLook, mode: theme, resolvedMode: resolvedTheme, setMode(next: Theme) {
      setTheme(next);
      apply(look, next === "system" ? getSystemTheme() : next);
    } };
  }
  return { useAppearance, initialScript };
}
export type AccountAppearance = ReturnType<ReturnType<typeof createAccountAppearance>["useAppearance"]>;

export const { useTheme } = createThemeController();

const iconClass = "h-4 w-4";

function SunIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={iconClass}
      aria-hidden="true"
    >
      <circle cx={12} cy={12} r={5} />
      <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={iconClass}
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="inline-flex items-center justify-center rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
      aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} mode`}
    >
      {resolvedTheme === "dark" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
