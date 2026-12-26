import { createContext, useContext, useEffect, useState } from "react";

/** When the person asked for the file, so its several waits read as one. */
export const Asked = createContext<number | undefined>(undefined);
const MOMENT = 200;

/** Nothing for a moment, so a fast file does not flicker, and then a word. */
export function Opening() {
  const asked = useContext(Asked), [start] = useState(() => Date.now());
  const left = MOMENT - (Date.now() - (asked ?? start)), [late, setLate] = useState(left <= 0);
  useEffect(() => { if (late) return; const wait = setTimeout(() => setLate(true), left); return () => clearTimeout(wait); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div role="status" className="grid h-full place-items-center text-muted-foreground">{late && "Opening"}</div>;
}
