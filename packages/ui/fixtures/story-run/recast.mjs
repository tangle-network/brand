// Re-encode an asciinema v2 recording so each frame writes only the screen cells that changed.
// A real terminal (xterm.js headless, the same parser the replay uses) plays the original; at the end of each window of
// events the script compares every cell with the last frame and writes CUP + SGR + text for the changed runs only.
// In a recording that switches to the alternate screen, events before the switch are kept byte for byte (the shell line
// that starts the run).
// It then plays the new recording in a second terminal and checks every cell and the cursor match at every frame.
// With a drop phrase, every frame whose screen shows that phrase is cut whole: the screen holds the last kept frame until
// the next one, and no text is changed. The recording is then written as changed cells from its first event.
// usage: node recast.mjs <headless module dir> <in.cast> <out.cast> [windowMs] [drop phrase]  (windowMs 0: one frame per original event)
import { createRequire } from 'node:module';
import fs from 'node:fs';

const [modDir, input, output, windowArg, drop] = process.argv.slice(2);
const { Terminal } = createRequire(import.meta.url)(modDir);
const windowMs = Number(windowArg ?? 0);

const lines = fs.readFileSync(input, 'utf8').split('\n').filter((l) => l.trim());
const header = JSON.parse(lines[0]);
const events = lines.slice(1).map((l) => JSON.parse(l));
const cols = header.width, rows = header.height;
const make = () => new Terminal({ cols, rows, scrollback: 0, allowProposedApi: true });
const write = (t, s) => new Promise((r) => t.write(s, r));

const P16 = 0x1000000, P256 = 0x2000000, RGB = 0x3000000;
function color(mode, value, base, ext) {
  if (mode === P16) return [String((value < 8 ? base : base + 60) + (value % 8))];
  if (mode === P256) return [`${ext};5;${value}`];
  if (mode === RGB) return [`${ext};2;${(value >> 16) & 255};${(value >> 8) & 255};${value & 255}`];
  return [];
}
function sgrOf(c) {
  const p = ['0'];
  if (c.isBold()) p.push('1'); if (c.isDim()) p.push('2'); if (c.isItalic()) p.push('3'); if (c.isUnderline()) p.push('4');
  if (c.isBlink()) p.push('5'); if (c.isInverse()) p.push('7'); if (c.isInvisible()) p.push('8'); if (c.isStrikethrough()) p.push('9');
  if (c.isOverline && c.isOverline()) p.push('53');
  p.push(...color(c.getFgColorMode(), c.getFgColor(), 30, 38), ...color(c.getBgColorMode(), c.getBgColor(), 40, 48));
  return p.join(';');
}
// Every cell as [text, width, sgr]; a wide character's second cell has width 0.
function snap(t) {
  const b = t.buffer.active, cell = b.getNullCell(), grid = [];
  for (let y = 0; y < rows; y++) {
    const line = b.getLine(b.viewportY + y), row = [];
    for (let x = 0; x < cols; x++) { line.getCell(x, cell); row.push([cell.getChars(), cell.getWidth(), sgrOf(cell)]); }
    grid.push(row);
  }
  return { type: b.type, grid, cx: b.cursorX, cy: b.cursorY };
}
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

function diff(prev, next, state) {
  let out = '';
  for (let y = 0; y < rows; y++) {
    const p = prev.grid[y], n = next.grid[y];
    let x = 0;
    while (x < cols) {
      if (same(p[x], n[x])) { x++; continue; }
      let start = x; if (n[start][1] === 0 && start > 0) start--; // begin a wide character at its first cell
      let end = x, gap = 0;
      for (let i = x; i < cols; i++) { if (same(p[i], n[i])) { if (++gap > 4) break; } else { gap = 0; end = i; } }
      if (end + 1 < cols && n[end + 1][1] === 0) end++;
      out += `\x1b[${y + 1};${start + 1}H`;
      for (let i = start; i <= end; i++) {
        const c = n[i];
        if (c[1] === 0) continue;
        if (c[2] !== state.sgr) { out += `\x1b[${c[2]}m`; state.sgr = c[2]; }
        if (c[0] === '') {
          // An erased cell: erase it the same way (ECH), so it stays empty rather than holding a space.
          let j = i; while (j + 1 <= end && n[j + 1][0] === '' && n[j + 1][1] === 1 && n[j + 1][2] === c[2]) j++;
          const k = j - i + 1;
          out += k === 1 ? '\x1b[X' : `\x1b[${k}X`;
          if (j < end) out += k === 1 ? '\x1b[C' : `\x1b[${k}C`;
          i = j;
        } else out += c[0];
      }
      x = end + 1;
    }
  }
  if (out || next.cx !== prev.cx || next.cy !== prev.cy) {
    const edge = next.grid[next.cy][cols - 1];
    if (next.cx === cols && edge[0] !== '' && edge[1] === 1) {
      // The cursor waits past the last column after a write there: write that cell again to leave it in the same place.
      out += `\x1b[${next.cy + 1};${cols}H`;
      if (edge[2] !== state.sgr) { out += `\x1b[${edge[2]}m`; state.sgr = edge[2]; }
      out += edge[0];
    } else out += `\x1b[${next.cy + 1};${next.cx + 1}H`;
  }
  return out;
}

const src = make();
const outEvents = [];
let i = 0;
// Byte for byte until the alternate screen starts.
const alt = events.some((e) => e[2].includes('\x1b[?1049h'));
while (alt && !drop && i < events.length && !/\x1b\[\?1049h/.test(events[i][2])) { outEvents.push(events[i]); await write(src, events[i][2]); i++; }
const kept = outEvents.length;
const blank = () => ({ type: 'alternate', grid: Array.from({ length: rows }, () => Array.from({ length: cols }, () => ['', 1, '0'])), cx: 0, cy: 0 });
const last = { normal: snap(src), alternate: blank() };
let type = 'normal';
const state = { sgr: null };
let cursorShown = !src._core.coreService.isCursorHidden;
const check = [];
const dropped = [];
const text = (g) => g.grid.map((r) => r.map((c) => c[0] || ' ').join('')).join('\n');
while (i < events.length) {
  const start = events[i][0];
  let at = start;
  do { await write(src, events[i][2]); at = events[i][0]; i++; } while (i < events.length && (events[i][0] - start) * 1000 < windowMs);
  const next = snap(src);
  if (drop && text(next).includes(drop)) { dropped.push(at); if (windowMs === 0) outEvents.push([Number(at.toFixed(6)), 'o', '']); continue; }
  let out = '';
  if (next.type !== type) {
    out += next.type === 'alternate' ? '\x1b[0m\x1b[?1049h\x1b[H\x1b[2J' : '\x1b[0m\x1b[?1049l';
    state.sgr = '0';
    if (next.type === 'alternate') last.alternate = blank();
    type = next.type;
  }
  out += diff(last[type], next, state);
  const shown = !src._core.coreService.isCursorHidden;
  if (shown !== cursorShown) { out += shown ? '\x1b[?25h' : '\x1b[?25l'; cursorShown = shown; }
  // With a zero window every original event keeps its moment, even one that changed nothing, so the replay paces the same.
  if (out || windowMs === 0) { outEvents.push([Number(at.toFixed(6)), 'o', out]); check.push([outEvents.length - 1, next]); }
  last[type] = next;
}
// Play the result in a fresh terminal and compare every frame with the original's screen at that moment.
const verify = make();
let bad = 0, c = 0;
for (let k = 0; k < outEvents.length; k++) {
  await write(verify, outEvents[k][2]);
  if (c >= check.length || check[c][0] !== k) continue;
  const want = check[c++][1], got = snap(verify);
  const eq = got.type === want.type && got.cx === want.cx && got.cy === want.cy && got.grid.every((r, y) => r.every((cell, x) => same(cell, want.grid[y][x])));
  if (!eq) { if (!bad) { console.error('first mismatch at frame', k, outEvents[k][0], got.type, want.type, got.cx, want.cx, got.cy, want.cy); let n = 0; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!same(got.grid[y][x], want.grid[y][x]) && n++ < 8) console.error(y, x, JSON.stringify(got.grid[y][x]), JSON.stringify(want.grid[y][x])); } bad++; }
}
const body = [JSON.stringify(header), ...outEvents.map((e) => JSON.stringify(e))].join('\n') + '\n';
fs.writeFileSync(output, body);
console.log(JSON.stringify({ input: fs.statSync(input).size, output: body.length, events: events.length, frames: outEvents.length, windowMs, framesChecked: c, keptVerbatim: kept, droppedFrames: dropped.length, droppedFrom: dropped[0], droppedTo: dropped.at(-1), keptFramesShowingDrop: drop ? check.filter(([, g]) => text(g).includes(drop)).length : 0, mismatched: bad, durationS: events.at(-1)[0] }));
