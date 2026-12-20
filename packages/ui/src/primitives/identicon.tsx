/** Changing this algorithm changes everyone's agent pictures. The fixed grids in
 * identicon.test.tsx are part of the public identity contract, including the inks. */
// Four cells describe the left side. Pair each foot with its ankle so even
// the smallest creature has a readable stance. e is an eye, a is a marking.
const crowns = [
  ["..ab", ".bbb"], ["b.b.", "bbbb"], ["...a", "..bb"], [".a..", "..bb"],
  ["a...", ".bbb"], [".aa.", ".bbb"], ["..bb", ".abb"], ["a..a", "bbbb"],
  ["....", ".abb"], [".b.b", ".bbb"], ["ab..", ".bbb"], ["...a", "bbbb"],
];
const faces = [
  ["bebb", "bbbb"], [".beb", ".bbb"], ["bbeb", "bbbb"], [".bbb", ".beb"],
  ["bbbb", "bebb"], [".bbb", "bbeb"], ["abeb", ".bbb"], ["bebb", ".bbb"],
];
const chests = ["bbbb", ".bbb", "abba", ".aba", "bbba", "abbb", ".bba", "b.bb"];
const hips = [".bbb", "..bb", ".abb", ".bb.", "b.bb", "bb.b", "bba.", "bbbb"];
const feet = [
  [".b.b", "b..b"], [".bb.", ".bb."], ["..b.", ".b.b"], [".b..", "bb.."],
  ["b.b.", "b..b"], ["..bb", ".bb."], [".b.b", ".b.."], ["b..b", "bb.."],
  ["..b.", "..bb"], [".bb.", "b..b"], [".b..", "..b."], ["b.b.", ".b.b"],
  [".bbb", "bb.."], ["..bb", "..bb"], ["b.bb", "b..b"], ["bb..", ".b.."],
];

const coats = ["blue", "violet", "red", "paper", "glass", "brass", "rose", "amber"] as const;

export function creatureFor(seed: string) {
  // FNV-1a over UTF-16 code units, then Mulberry32. Integer operations give the
  // same stream in browsers and on the server, including for non-ASCII names.
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  function pick(count: number) {
    state = (state + 0x6d2b79f5) | 0;
    let bits = Math.imul(state ^ (state >>> 15), state | 1);
    bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
    return Math.floor(((bits ^ (bits >>> 14)) >>> 0) / 4294967296 * count);
  }
  const pickFrom = <T,>(choices: readonly T[]) => choices[pick(choices.length)];
  const halves = [...pickFrom(crowns), ...pickFrom(faces), pickFrom(chests), pickFrom(hips), ...pickFrom(feet)];
  const rows = halves.map(half => half + [...half].reverse().join(""));
  const body = pick(coats.length);
  const trims = ["glint", "paper", "blue", "brass"].filter(ink => ink !== coats[body]);
  const accent = trims[pick(trims.length)];
  return { rows, body: coats[body], accent };
}

export interface IdenticonProps {
  /** Stable record id, or its display name when no id exists. */
  seed: string;
  size?: number | string;
  /** Omit beside a visible name. */
  label?: string;
  className?: string;
  /** Blink occasionally when the reader allows motion. */
  idle?: boolean;
}

export function Identicon({ seed, size = 24, label, className, idle }: IdenticonProps) {
  const { rows, body, accent } = creatureFor(seed);
  const paths = { b: "", a: "", e: "" };
  rows.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === ".") return;
      const square = `M${x + 2} ${y + 2}h1v1h-1z`;
      paths[cell as keyof typeof paths] += square;
      if (cell === "e") paths.b += square; // The coat under the eyelid.
    });
  });
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shapeRendering="crispEdges"
      data-identicon="" data-idle={idle || undefined} className={className}
      width={size} height={size} role={label ? "img" : undefined} aria-label={label}
      aria-hidden={label ? undefined : true} focusable="false"
      style={{ display: "block", flex: "none", width: size, height: size, borderRadius: "30%",
        background: "var(--identicon-tile)", boxShadow: "var(--identicon-shadow)" }}>
      <path d={paths.b} fill={`var(--identicon-${body})`} />
      <path d={paths.a} fill={`var(--identicon-${accent})`} />
      <path className="tangle-identicon-eyes" d={paths.e} fill="var(--identicon-eye)" />
    </svg>
  );
}
