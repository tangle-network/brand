import * as React from "react";
import { fitWindow } from "./fit-window";

/** The ref a surface passes on to keep itself inside the window. */
export function useFitWindow<T extends HTMLElement>(forwarded: React.ForwardedRef<T>): React.RefCallback<T> {
  const now = React.useRef<T | null>(null);
  const fitted = React.useRef<{ node: T; stop: () => void } | null>(null);
  return React.useCallback((node: T | null) => {
    now.current = node;
    if (node && fitted.current?.node !== node) {
      fitted.current?.stop();
      fitted.current = { node, stop: fitWindow(node) };
    }
    // A caller's inline ref detaches and attaches on each render. Only a surface that is really gone lets go.
    if (!node) queueMicrotask(() => {
      if (now.current) return;
      fitted.current?.stop();
      fitted.current = null;
    });
    if (typeof forwarded === "function") forwarded(node);
    else if (forwarded) forwarded.current = node;
  }, [forwarded]);
}
