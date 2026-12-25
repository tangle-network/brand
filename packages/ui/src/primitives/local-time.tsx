"use client";

import * as React from "react";
import { formatFullTime, formatLocalTime, formatUtcTime } from "../utils/format";

const never = () => () => {};

export interface LocalTimeProps extends Omit<React.ComponentProps<"time">, "children" | "dateTime"> {
  at: string | number | Date;
}

/**
 * A moment on the reader's own clock, with the full date, seconds and zone on hover.
 * A server does not know the reader's zone, so what it draws says UTC, and the browser
 * replaces it as the page comes alive.
 */
export function LocalTime({ at, ...props }: LocalTimeProps) {
  const here = React.useSyncExternalStore(never, () => true, () => false);
  const date = new Date(at);
  const known = Number.isFinite(date.valueOf());
  return (
    <time dateTime={known ? date.toISOString() : undefined} title={known && here ? formatFullTime(date) : undefined} {...props}>
      {known && here ? formatLocalTime(date) : formatUtcTime(date)}
    </time>
  );
}
