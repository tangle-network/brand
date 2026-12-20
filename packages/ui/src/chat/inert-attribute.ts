import { version } from "react";

/**
 * Props that make an element natively inert when `on` is true.
 * React 19 maps a boolean `inert`; React 18 drops a boolean for this attribute and
 * renders it only from an empty string. The package supports both majors.
 */
export function inertAttribute(on: boolean, reactMajor = Number.parseInt(version, 10)) {
  return (on ? { inert: reactMajor >= 19 ? true : "" } : {}) as { inert?: boolean };
}
