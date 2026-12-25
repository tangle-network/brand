"use client";

import * as React from "react";
import { useLocalTime } from "../hooks/use-local-time";
import { cn } from "../lib/utils";
import { formatFullTime } from "../utils/format";

export interface LocalTimeProps extends Omit<React.ComponentProps<"time">, "children" | "dateTime"> {
  at: string | number | Date;
}

/**
 * A moment on the reader's own clock, with the full date, seconds and zone on hover.
 * A server does not know the reader's zone, so what it draws says UTC, and the browser
 * replaces it as the page comes alive. The slot fits both, so nothing beside it moves.
 */
export function LocalTime({ at, className, style, ...props }: LocalTimeProps) {
  const local = useLocalTime();
  const date = new Date(at);
  const known = Number.isFinite(date.valueOf());
  const text = !known ? "Unknown time" : local ? local(date) : `${date.toISOString().slice(11, 16)} UTC`;
  return (
    <time
      dateTime={known ? date.toISOString() : undefined}
      title={known && local ? formatFullTime(date) : undefined}
      className={cn("inline-block tabular-nums", className)}
      style={{ minWidth: "5.5em", ...style }}
      {...props}
    >
      {text}
    </time>
  );
}
