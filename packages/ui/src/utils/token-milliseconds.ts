function milliseconds(value: string) {
  const time = /^(\d+|\d*\.\d+)(ms|s)$/.exec(value)
  return time ? Number(time[1]) * (time[2] === 's' ? 1000 : 1) : undefined
}

/** Resolve a scoped CSS time, including calc(); absent tokens remain unknown. */
export function tokenMilliseconds(token: string, element?: Element | null) {
  const scope = element ?? (typeof document === 'undefined' ? undefined : document.documentElement), view = scope?.ownerDocument.defaultView
  if (!scope || !view) return undefined
  const value = view.getComputedStyle(scope).getPropertyValue(token).trim()
  if (!value) return undefined
  // Avoid invalidating styles across the surface when the token is already a duration.
  const direct = milliseconds(value)
  if (direct !== undefined) return direct
  const probe = scope.ownerDocument.createElement('i'); probe.hidden = true; scope.append(probe)
  try {
    probe.style.animationDuration = `var(${token})`
    return milliseconds(view.getComputedStyle(probe).animationDuration)
  } finally { probe.remove() }
}
