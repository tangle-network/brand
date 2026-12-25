/** Marks words in text that is already drawn, for a reader whose text React does not draw itself. The browser paints the marks. */

const BLOCK = "p, li, h1, h2, h3, h4, h5, h6, td, th, pre, dt, dd, figcaption, blockquote, div, section", UNSEEN = "[hidden], [aria-hidden=true], .sr-only";

/** Every place these words stand in the text under `root`. Words do not run on from one paragraph into the next. */
export function placesOf(root: Element, needle: string) {
  const nodes: { node: Text; from: number }[] = [], ranges: Range[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
    node => node.nodeType === 1 && (node as Element).matches(UNSEEN) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  let text = "", block: Element | null = null;
  while (walk.nextNode()) {
    if (walk.currentNode.nodeType !== 3) { if (walk.currentNode.nodeName === "BR") text += " "; continue; }
    const node = walk.currentNode as Text, own = node.parentElement!.closest(BLOCK);
    if (own !== block) text += "\n";
    block = own;
    nodes.push({ node, from: text.length });
    text += node.data.replace(/\s/g, " ");
  }
  const low = text.toLowerCase(), wanted = needle.replace(/\s/g, " ");
  let first = 0;
  for (let at = low.indexOf(wanted); at >= 0 && ranges.length < 2000; at = low.indexOf(wanted, at + wanted.length)) {
    while (nodes[first + 1] && nodes[first + 1]!.from <= at) first++;
    let last = first;
    while (nodes[last + 1] && nodes[last + 1]!.from < at + wanted.length) last++;
    const range = new Range(), a = nodes[first]!, b = nodes[last]!;
    range.setStart(a.node, Math.min(a.node.length, at - a.from));
    range.setEnd(b.node, Math.min(b.node.length, at + wanted.length - b.from));
    ranges.push(range);
  }
  return ranges;
}

/** The browser paints the marks, so nothing in the file is drawn again. The one a person is at is stronger. */
export function paint(ranges: Range[], now?: Range) {
  if (typeof CSS === "undefined" || !("highlights" in CSS)) return;
  CSS.highlights.set("tangle-find", new Highlight(...ranges));
  if (now) CSS.highlights.set("tangle-find-now", new Highlight(now));
  else CSS.highlights.delete("tangle-find-now");
}
export function unpaint() {
  if (typeof CSS === "undefined" || !("highlights" in CSS)) return;
  CSS.highlights.delete("tangle-find");
  CSS.highlights.delete("tangle-find-now");
}
/** Put the match about a third of the way down, unless it already stands well inside the page. Pictures above it load later and push it
 *  down, so it is held there until the reader moves the page. */
export function bring(content: Element | null | undefined, match: () => Range | undefined) {
  const show = () => {
    const now = match(), box = now?.getBoundingClientRect();
    let view = now?.startContainer.parentElement;
    while (view && (view.scrollHeight <= view.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(view).overflowY))) view = view.parentElement;
    if (!view || !box?.height) return;
    const frame = view.getBoundingClientRect();
    if (box.top < frame.top + frame.height * .08 || box.bottom > frame.top + frame.height * .7) view.scrollTop += box.top - frame.top - frame.height / 3;
  };
  show();
  if (!content) return () => {};
  const moves = ["wheel", "touchstart", "pointerdown", "keydown"], sizes = new ResizeObserver(show);
  const leave = () => { sizes.disconnect(); for (const name of moves) content.removeEventListener(name, leave); };
  sizes.observe(content);
  for (const name of moves) content.addEventListener(name, leave, { passive: true });
  return leave;
}

