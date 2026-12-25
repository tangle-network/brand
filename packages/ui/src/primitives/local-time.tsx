"use client";

import * as React from "react";
import { cn } from "../lib/utils";
import { formatFullTime, formatLocalTime } from "../utils/format";

const never = () => () => {};

export interface LocalTimeProps extends Omit<React.ComponentProps<"time">, "children" | "dateTime"> {
  at: string | number | Date;
}

/**
 * A moment on the reader's own clock, with the full date, seconds and zone on hover.
 * A server does not know the reader's zone, so what it draws says UTC, and the browser
 * replaces it as the page comes alive. The slot fits both, so nothing beside it moves.
 */
export function LocalTime({ at, className, style, ...props }: LocalTimeProps) {
  const here = React.useSyncExternalStore(never, () => true, () => false);
  const date = new Date(at);
  const known = Number.isFinite(date.valueOf());
  const text = !known ? "Unknown time" : here ? formatLocalTime(date) : `${date.toISOString().slice(11, 16)} UTC`;
  return (
    <time
      dateTime={known ? date.toISOString() : undefined}
      title={known && here ? formatFullTime(date) : undefined}
      className={cn("inline-block tabular-nums", className)}
      style={{ minWidth: "5em", ...style }}
      {...props}
    >
      {text}
    </time>
  );
}
