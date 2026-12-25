// A thick border on one side only, or an inner shadow that draws one.
const strips = [
  /border-(?:left|right|inline-start|inline-end)(?:-width)?:\s*([\d.]+)(px|r?em)/g,
  /box-shadow:[^;]*?\binset\s+-?([\d.]+)(px|r?em)\s+0(?:px)?\b(?!\.)/g,
  /\bborder-[lrse]-(?:\[([\d.]+)(px|r?em)\]|([2-9])\b)/g,
]
const keep = /edge: keep \(.+\)/

/** The numbers of the lines in a stylesheet or component that draw a strip down one side of a thing. */
export function sideStrips(source) {
  const lines = source.split("\n")
  return lines.flatMap((line, index) => {
    if (keep.test(line) || keep.test(lines[index - 1] ?? "")) return []
    const thick = strips.some((strip) => [...line.matchAll(strip)].some(([, size, unit, step]) =>
      Number(step ?? size) * (unit && unit !== "px" ? 16 : 1) >= 2))
    return thick ? [index + 1] : []
  })
}
