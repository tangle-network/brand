import { useSyncExternalStore } from "react";
import { formatLocalTime } from "../utils/format";

const never = () => () => {};

/**
 * `formatLocalTime` once the page is live. Until then it is undefined: a server does not know the
 * reader's zone, and the browser's first drawing must match the server's.
 */
export function useLocalTime() {
  return useSyncExternalStore(never, () => true, () => false) ? formatLocalTime : undefined;
}
