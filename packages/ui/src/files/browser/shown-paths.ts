/** Paths as the tree draws them, where a folder can go by a name of its own. Everything outside the tree keeps the real ones. */
export interface ShownPaths {
  paths: readonly string[];
  /** From the source to the tree. A trailing slash stays. */
  show(path: string): string;
  /** From the tree back to the source. */
  real(path: string): string;
  /** The folder's own name differs from its path. */
  named(path: string): boolean;
}

const bare = (path: string) => path.replace(/\/$/, "");
/** A slash in a name would read as one more folder. */
const written = (name: string) => name.replace(/\s+/g, " ").trim().replaceAll("/", "\u2215").replace(/^\.{1,2}$/, "");

/** `names` holds what each folder is called, by its path. */
export function shownPaths(paths: readonly string[], names?: ReadonlyMap<string, string>): ShownPaths {
  const called = new Map<string, string>();
  for (const [path, name] of names ?? []) { const as = written(name); if (as) called.set(bare(path), as); }
  if (!called.size) return { paths, show: path => path, real: path => path, named: () => false };

  const above = (path: string) => path.slice(0, path.lastIndexOf("/") + 1);
  const taken = new Set<string>(), uses = new Map<string, number>();
  for (const path of paths) {
    taken.add(bare(path));
    for (let at = path.lastIndexOf("/"); at > 0 && !taken.has(path.slice(0, at)); at = path.lastIndexOf("/", at - 1)) taken.add(path.slice(0, at));
  }
  for (const [path, name] of called) if (taken.has(path)) uses.set(above(path) + name, (uses.get(above(path) + name) ?? 0) + 1);

  const shown = new Map<string, string>(), back = new Map<string, string>();
  const draw = (path: string): string => {
    const known = shown.get(path);
    if (known !== undefined) return known;
    const parent = above(path), own = path.slice(parent.length), name = called.get(path);
    // Two of the same name side by side, or a name that is also a neighbour's, say which is which.
    const twice = name !== undefined && name !== own && ((uses.get(parent + name) ?? 0) > 1 || taken.has(parent + name));
    const drawn = (parent ? draw(parent.slice(0, -1)) + "/" : "") + (name === undefined ? own : twice ? `${name} · ${own}` : name);
    shown.set(path, drawn);
    back.set(drawn, path);
    return drawn;
  };
  const through = (path: string, one: (path: string) => string) => path.endsWith("/") ? one(bare(path)) + "/" : one(path);
  const show = (path: string) => through(path, draw);
  return {
    paths: paths.map(show), show,
    real: path => through(path, one => back.get(one) ?? one),
    named: path => { const name = called.get(bare(path)); return name !== undefined && name !== bare(path).slice(above(bare(path)).length); },
  };
}
