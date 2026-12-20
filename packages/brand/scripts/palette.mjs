// Palette inputs and role derivation. gen-ladders.mjs is the only writer.
// L is OKLCH lightness ×100. Dark chroma grows with L; light chroma recedes
// toward paper. Ink takes the theme's own hue at a whisper of chroma (INK_CHROMA),
// so text, planes and lines read as one neutral family and the accent alone
// signals interaction.
import { hslHex } from './css-resolve.mjs'

// hue, chroma, [page, chrome, card, raised, overlay, hairline, backdrop], accent hue
const CACHE = new Map()
const THEMES = {
  aubergine: [295, .25, [20.5, 25.2, 29.9, 34.6, 39.3, 42, 15.8], 258],
  'aubergine-light': [299, .017, [95.5, 98, 100, 95.2, 100, 86, 90.5], 258],
  intelligence: [301.5, .095, [15, 19.7, 24.4, 29.1, 33.8, 37, 10.3], 246],
  hospitality: [151, .03, [16.9, 21.6, 31.1, 37.9, 42, 42, 12.2], 153],
  'hospitality-light': [140, .016, [91.6, 96.9, 100, 95.5, 100, 85, 88], 153],
  agents: [308, .022, [18, 22.7, 27.4, 32.1, 36.8, 40, 13.3], 246],
  'agents-light': [318, .006, [100, 98, 100, 95.2, 100, 86, 90.5], 246],
  website: [284, .225, [16.2, 20.9, 25.6, 30.3, 35, 39, 11.5], 246],
  'website-light': [286, .012, [95.5, 98, 100, 95.2, 100, 86, 90.5], 246],
}
// Direct shell samples. Each pair is dark, light; omitted entries inherit Spring.
const SPRING = {
  page: ['#0b0a13', '#eceef4'], rail: ['#0b0a13', '#eceef4'], panel: ['#191826', '#ffffff'],
  field: ['#242335', '#f4f4f8'], overlay: ['#302f45', '#ffffff'], edge: ['#3d3c51', '#d7d9e4'],
  current: ['#242335', '#d7d9e4'], primary: ['#e7e6ee', '#212227'], secondary: ['#c7c7ce', '#3f4147'],
  muted: ['#aaaab1', '#5c5d64'], dim: ['#99999f', '#696b71'], fill: ['#5f53cc', '#5f53cc'],
  mark: ['#8c83e5', '#6457db'], accent: ['#ccc7fd', '#3822f6'], focus: ['#ccc7fd', '#5f53cc'],
  success: ['#3ccf91', '#12805a'], warning: ['#f29a2e', '#a35a00'], danger: ['#e5484d', '#c4282e'],
  cable: ['#4f4b7e', '#b9b4ea'], pulse: ['#b1a9ff', '#8c83e5'],
  shadow: ['0 16px 40px rgb(0 0 0 / .5), 0 2px 8px rgb(0 0 0 / .35), inset 0 1px 0 rgb(255 255 255 / .06)',
    '0 16px 40px rgb(24 22 48 / .16), 0 2px 8px rgb(24 22 48 / .08), 0 0 0 1px rgb(24 22 48 / .07)'],
  lift: ['inset 0 1px 0 rgb(255 255 255 / .04)', '0 1px 2px rgb(24 22 48 / .06), 0 6px 24px rgb(24 22 48 / .05)'],
}
const SHELLS = {
  spring: SPRING,
  ink: { ...SPRING, page: ['#0b0a13', '#ffffff'], rail: ['#141320', '#f4f4fa'], panel: ['#141320', '#ffffff'],
    field: ['#1e1d2d', '#f4f4fa'], current: ['#29283b', '#e0e0e9'], overlay: ['#34324a', '#ffffff'],
    edge: ['#3f3e59', '#d6d6e0'], muted: ['#b0b0b7', '#5c5d64'], dim: ['#b0b0b7', '#5c5d64'], accent: ['#ccc7fd', '#4b3fbf'],
    cable: ['#34324a', '#e0e0e9'], shadow: ['0 2px 6px rgb(0 0 0/.3), 0 16px 40px rgb(0 0 0/.5)',
      '0 1px 2px rgb(30 24 70/.06), 0 4px 12px rgb(30 24 70/.06), 0 18px 40px rgb(30 24 70/.12)'] },
  desk: { ...SPRING, field: ['#242335', '#efeff4'], current: SPRING.panel, overlay: ['#3d3c51', '#ffffff'],
    edge: ['#494763', '#d3d3df'], accent: ['#ccc7fd', '#5246c8'], cable: ['#3a3668', '#c9c5ef'],
    pulse: ['#c9c3ff', '#9d94f0'], success: ['#3ccf91', '#0f7046'], warning: ['#f29a2e', '#8f4c00'],
    shadow: ['0 18px 44px -14px rgb(0 0 0/.75), 0 4px 14px -6px rgb(0 0 0/.55), inset 0 1px 0 rgb(255 255 255/.07)',
      '0 18px 44px -14px rgb(28 24 64/.26), 0 4px 14px -6px rgb(28 24 64/.14)'] },
  lamp: { ...SPRING, panel: ['#16132a', '#ffffff'], field: ['#242335', '#ececf3'], current: ['#1b1a23', '#ffffff'],
    mark: ['#8c83ea', '#6457db'], dim: ['#99999f', '#5c5d64'], success: ['#3ccf91', '#136c47'],
    warning: ['#f5a54a', '#8f4c00'], danger: ['#e5484d', '#b4232a'],
    shadow: ['0 22px 50px -14px rgba(0,0,0,.7), 0 3px 10px rgba(0,0,0,.35)', '0 18px 44px -14px rgba(28,24,64,.26), 0 2px 8px rgba(28,24,64,.08)'],
    lift: ['inset 0 1px 0 rgba(255,255,255,.035)', '0 1px 2px rgba(28,24,64,.05), 0 8px 30px -20px rgba(28,24,64,.18)'] },
}
export const DEFAULT_LOOK = 'spring'
export const LOOKS = Object.keys(SHELLS)
const shellAliases = { dark: DEFAULT_LOOK, light: DEFAULT_LOOK, tangle: DEFAULT_LOOK, arena: 'desk', super: 'lamp' }
function shellFor(name, dark) {
  const key = name.replace(/-light$/, '')
  const shell = SHELLS[shellAliases[key] ?? key]
  return shell && Object.fromEntries(Object.entries(shell).map(([role, pair]) => [role, pair[dark ? 0 : 1]]))
}
export const CATEGORY = { violet: 272, orange: 22, teal: 172, blue: 209, pink: 322, brown: 24, cyan: 192, lime: 84 }
const STATUS = { success: 155, warning: 38, danger: 0, info: 201 }
const WHITE = '#ffffff'
const BLACK = '#000000'
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
export const hexOf = (channels) => '#' + channels.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')
const linear = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const luminances = new Map()
export function luminance(hex) {
  if (!luminances.has(hex)) luminances.set(hex, rgb(hex).map(linear).reduce((v, c, i) => v + c * [.2126, .7152, .0722][i], 0))
  return luminances.get(hex)
}
export const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05)
export const mix = (a, b, t) => hexOf(rgb(a).map((v, i) => v * t + rgb(b)[i] * (1 - t)))
function lab(hex) {
  const [r, g, b] = rgb(hex).map(linear)
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
  const m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
  const s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675778 * s]
}
export function hsl(hex) {
  const [r, g, b] = rgb(hex), hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2
  const hue = !d ? 0 : 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)
  const round = (n) => +n.toFixed(4)
  return `${round(hue)} ${round(d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0)}% ${round(l * 100)}%`
}
export function lch(L, C, hue) {
  const a = C * Math.cos(hue * Math.PI / 180), b = C * Math.sin(hue * Math.PI / 180)
  const l = (L / 100 + .3963377774 * a + .2158037573 * b) ** 3
  const m = (L / 100 - .1055613458 * a - .0638541728 * b) ** 3
  const s = (L / 100 - .0894841775 * a - 1.291485548 * b) ** 3
  const encode = (c) => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055
  return hexOf([4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(encode))
}
// Search quantized sRGB, the actual output gamut. Every contrast target has
// rounding headroom; no browser-dependent gamut clipping is needed at runtime.
function solve(make, accepts, descending = false) {
  let previous
  for (let n = 0; n <= 10000; n++) {
    const value = make((descending ? 10000 - n : n) / 100)
    // Adjacent steps often round to the same sRGB triplet.
    if (value === previous) continue
    if (accepts(value)) return value
    previous = value
  }
  throw new Error('Palette has no colour satisfying its contrast target')
}
// OKLCH chroma of every ink tier. A hue-0 grey beside violet-tinted planes read
// as a third neutral; at 0.01 the ink joins the planes' family and stays grey.
const INK_CHROMA = .01
const inkOn = (planes, target, dark, make) => solve(make, (c) => planes.every((p) => contrast(c, p) >= target), !dark)
const colour = (hue, sat, L) => hslHex(hue, sat, L)
const hueInk = (hue, sat, planes, target, dark) => inkOn(planes, target, dark, (L) => colour(hue, sat, L))
const alpha = (hex, opacity) => `rgb(${rgb(hex).map((c) => Math.round(c * 255)).join(' ')} / ${opacity})`

// Every product uses the same ink vocabulary. Account for each supported
// plane before solving it, including the highest nested Hospitality card.
const envelope = (dark) => [...Object.values(SHELLS).flatMap(s => ['page', 'panel', 'rail', 'field', 'overlay'].map(k => s[k][dark ? 0 : 1])), ...Object.entries(THEMES).filter(([key]) => (key !== 'light' && !key.endsWith('-light')) === dark)
  .flatMap(([key, [h, c, levels]]) => [...levels.slice(0, 5), ...(key === 'hospitality' ? [43.9] : [])]
    .map((L) => lch(L, L === 100 ? 0 : dark ? c * L / 100 : c, h)))]

export function palette(name) {
  if (CACHE.has(name)) return CACHE.get(name)
  const dark = name !== 'light' && !name.endsWith('-light')
  const shell = shellFor(name, dark)
  const [hue, chroma, levels, accentHue] = THEMES[name] ?? [287, .01, [], 246]
  const plane = (L) => lch(L, L === 100 ? 0 : dark ? chroma * L / 100 : chroma, hue)
  const [page, chrome, card, raised, overlay, hairline, backdrop] = shell ? [shell.page, shell.rail, shell.panel, shell.field, shell.overlay, shell.edge, dark ? mix(BLACK, shell.page, .46) : mix(shell.edge, shell.page, .6)] : levels.map(plane)
  const planes = [page, chrome, card, raised, overlay, ...(shell ? [shell.current] : []), ...(name === 'hospitality' ? [plane(43.9)] : [])]
  const ink = (L) => lch(L, INK_CHROMA, hue)
  const legible = (sample, grounds, floor) => {
    if (grounds.every(p => contrast(sample, p) >= floor)) return sample
    const [h, s] = hsl(sample).split(' ').map(parseFloat)
    return hueInk(h, s, grounds, floor, dark)
  }
  const dim = shell ? legible(shell.dim, planes, 4.5) : inkOn(planes, 4.58, dark, ink)
  const muted = shell?.muted ?? inkOn([...planes, dim], 1.22, dark, (L) => {
    const c = ink(L)
    return planes.every((p) => contrast(c, p) >= 5.55) ? c : dim
  })
  // Primary ink is the strongest neutral at or under the 15.9:1 reading
  // ceiling on every plane, kept 1.2:1 off pure black or white, and never
  // weaker than the 9:1 floor it replaced. Titles and body therefore sit well
  // apart from the metadata ink, which the 4.5:1 floor and the tier step pin
  // near the plane. Secondary sits halfway between them, as a ratio.
  const weakest = (c) => Math.min(...planes.map((p) => contrast(c, p)))
  const floor = inkOn(planes, Math.min(9, ...planes.map((p) => contrast(dark ? WHITE : BLACK, p) - .15)), dark, ink)
  const ceiling = solve(ink,
    (c) => contrast(c, dark ? WHITE : BLACK) >= 1.2 && planes.every((p) => contrast(c, p) <= 15.9), dark)
  const primary = shell?.primary ?? (weakest(ceiling) > weakest(floor) ? ceiling : floor)
  const secondary = shell?.secondary ?? inkOn(planes, Math.max(6.85, Math.sqrt(weakest(primary) * weakest(muted))), dark, ink)
  const fill = shell?.fill ?? solve((L) => colour(accentHue, 54, L), (c) => contrast(WHITE, mix(WHITE, c, .1)) >= 4.7, true)
  const accentPlanes = ['dark', 'light'].includes(name) ? envelope(dark) : planes
  const accent = shell?.accent ?? hueInk(accentHue, 92, [...accentPlanes, ...accentPlanes.map((p) => mix(fill, p, .2))], 4.65, dark)
  const mark = shell?.mark ?? hueInk(accentHue, 65, planes, dark ? 4 : 4.6, dark)
  const line = shell?.mark ?? hueInk(accentHue, 85, planes, 3.5, dark)
  const h = (token) => `hsl(var(--${token}))`
  const v = (token) => `var(--${token})`
  const out = {
    'hsl-background': hsl(page), 'hsl-card': hsl(card), 'hsl-secondary': hsl(raised), 'hsl-muted': v('hsl-secondary'),
    'hsl-popover': hsl(overlay), 'hsl-input': hsl(shell?.field ?? chrome), 'hsl-accent': v('hsl-secondary'),
    'hsl-border': hsl(hairline), 'hsl-foreground': hsl(primary), 'hsl-muted-foreground': hsl(muted),
    'hsl-primary': hsl(fill), 'hsl-ring': hsl(shell?.focus ?? (dark ? accent : fill)), 'hsl-primary-foreground': '0 0% 100%',
    'text-primary': h('hsl-foreground'), 'text-secondary': secondary, 'text-muted': muted, 'text-dim': dim,
    'md3-outline': h('hsl-muted-foreground'), 'md3-outline-variant': h('hsl-border'),
    'md3-surface': h('hsl-background'), 'md3-surface-dim': backdrop, 'md3-surface-bright': h('hsl-popover'),
    'md3-surface-container-lowest': dark ? v('md3-surface-dim') : h('hsl-card'),
    'md3-surface-container-low': h(['dark', 'light'].includes(name) ? 'hsl-input' : 'sidebar-background'), 'md3-surface-container': h('hsl-card'),
    'md3-surface-container-high': h('hsl-secondary'), 'md3-surface-container-highest': h('hsl-popover'),
    'md3-surface-variant': v('md3-surface-container-high'), 'md3-on-surface': v('text-primary'), 'md3-on-surface-variant': v('text-muted'),
    'sidebar-background': shell ? hsl(shell.rail) : name === 'dark' ? v('hsl-input') : name === 'light' ? v('hsl-card') : hsl(chrome),
    'sidebar-accent': shell ? hsl(shell.current) : v('hsl-secondary'), 'sidebar-border': v('hsl-border'), 'sidebar-foreground': v('hsl-foreground'),
    'sidebar-primary': v('hsl-primary'), 'sidebar-primary-foreground': v('hsl-primary-foreground'), 'sidebar-ring': v('hsl-ring'),
    'sidebar-accent-foreground': v('hsl-foreground'),
    'brand-primary': mark, 'brand-cool': line, 'accent-text': accent,
    'brand-glow': v('accent-text'), 'brand-vibrant': v('brand-primary'),
    'brand-purple': mix(WHITE, accent, .35), 'brand-strong': mix(BLACK, fill, .5),
    'brand-strong-text': WHITE, 'btn-primary-bg': h('hsl-primary'), 'btn-primary-hover': mix(WHITE, fill, .1),
    'btn-primary-text': WHITE, 'btn-cta-bg': v('btn-primary-bg'), 'btn-cta-text': v('btn-primary-text'),
    'md3-primary': v('accent-text'), 'md3-primary-dim': v('btn-primary-bg'), 'md3-primary-container': v('btn-primary-bg'),
    'md3-on-secondary': dark ? v('brand-purple') : WHITE, 'md3-on-primary': WHITE, 'md3-on-primary-container': dark ? v('brand-purple') : WHITE,
    'md3-primary-fixed': dark ? v('accent-text') : mix(accent, WHITE, .12),
    'md3-inverse-primary': dark ? v('btn-primary-bg') : mix(WHITE, mark, .4), 'md3-surface-tint': v('accent-text'),
    'md3-inverse-surface': dark ? WHITE : ink(lab(colour(0, 0, 18))[0] * 100), 'md3-inverse-on-surface': dark ? BLACK : WHITE,
    'border-subtle': h('hsl-border'), 'border-default': h('hsl-border'), 'border-hover': alpha(primary, .28),
    'bg-hover': `color-mix(in srgb, var(--accent-text) ${dark ? 7 : 5}%, transparent)`,
    'bg-selection': `color-mix(in srgb, var(--btn-primary-bg) ${dark ? 28 : 16}%, transparent)`,
    'accent-surface-soft': `color-mix(in srgb, var(--accent-text) ${dark ? 7 : 5}%, transparent)`,
    'accent-surface-strong': `color-mix(in srgb, var(--btn-primary-bg) ${dark ? 30 : 13}%, transparent)`,
    'border-accent': `color-mix(in srgb, var(--brand-cool) ${dark ? 35 : 20}%, transparent)`,
    'border-accent-hover': `color-mix(in srgb, var(--brand-cool) ${dark ? 50 : 36}%, transparent)`,
    'accent-gradient-strong': 'linear-gradient(135deg, var(--btn-primary-bg), var(--btn-primary-hover))',
    'on-media': WHITE, 'surface-neutral-text': v('text-muted'), 'surface-neutral-bg': v('depth-3'), 'surface-neutral-border': v('border-subtle'),
  }
  if (shell) Object.assign(out, {
    'shadow-overlay': shell.shadow, 'shadow-card': shell.lift,
    'chat-progress-track': shell.cable, 'chat-progress-pulse': shell.pulse,
  })
  for (const suffix of ['card', 'popover', 'secondary', 'accent']) out[`hsl-${suffix}-foreground`] = v('hsl-foreground')
  for (const [i, role] of ['md3-surface', 'md3-surface-container', 'md3-surface-container-high', 'md3-surface-container-highest'].entries()) out[`depth-${i + 1}`] = v(role)
  for (const [token, role] of Object.entries({ root: 'depth-1', dark: 'depth-1', section: 'depth-1', card: 'depth-2', elevated: 'depth-4' })) out[`bg-${token}`] = v(role)
  out['bg-input'] = h('hsl-input')
  // Shared status inks must also survive named planes, including their 10%
  // destructive tint. Solve once against all modes' planes, never by product.
  const statusPlanes = envelope(dark)
  for (const [tone, statusHue] of Object.entries(STATUS)) {
    const sample = shell?.[tone] ?? (shell && tone === 'info' ? shell.accent : undefined)
    const ink = sample ?? solve((L) => colour(statusHue, tone === 'danger' ? 75 : 65, L),
      (c) => statusPlanes.every((p) => contrast(c, p) >= 5.3 && contrast(c, mix(c, p, .1)) >= 4.65), !dark)
    let wash = mix(ink, card, .06)
    if (dark) {
      const lifted = shell
        ? L => mix(mix(ink, shell.secondary, .5), card, L / 100)
        : L => colour(statusHue, 22, L)
      wash = solve(lifted, c => luminance(c) > luminance(card) && contrast(c, card) >= (shell ? 1.30 : 1.32))
    }
    const channel = tone === 'danger' ? 'destructive' : tone
    out[`hsl-${channel}`] = hsl(ink)
    out[`surface-${tone}-text`] = h(`hsl-${channel}`)
    out[`surface-${tone}-bg`] = wash
    out[`surface-${tone}-border`] = mix(ink, wash, .3)
  }
  out['hsl-destructive-foreground'] = dark ? '0 0% 0%' : '0 0% 100%'
  // The run mix is ordered by luminance so a six-pixel bar stays countable in
  // greyscale. Target ratios, unlike equal L steps, guarantee that separation.
  const track = luminance(raised)
  const first = dark ? (track + .05) * 3.05 - .05 : (track + .05) / 3.05 - .05
  for (const [i, [role, h]] of Object.entries({ cancelled: 230, 'in-flight': 201, failed: 0, waiting: 38, succeeded: 155 }).entries()) {
    const target = dark ? (first + .05) * 1.22 ** i - .05 : (first + .05) / 1.22 ** (4 - i) - .05
    out[`run-mix-${role}`] = solve((L) => colour(h, role === 'cancelled' ? 12 : 60, L), (c) => luminance(c) >= target)
  }
  if (!['dark', 'light'].includes(name)) {
    out['bg-root'] = h('hsl-background')
    out['md3-surface'] = v('bg-root')
    Object.assign(out, { 'hsl-raised': v('hsl-secondary'), 'hsl-raised-2': v('hsl-popover'),
      // Dark fields step up the ladder (page to card, card to raised, raised to
      // the overlay) and one step down on the top plane, so the popover stays
      // the lightest plane. Light alternates paper and well.
      'well-page': dark ? card : WHITE, 'well-card': dark ? raised : page,
      'well-raised': dark ? overlay : WHITE, 'well-raised-2': dark ? raised : page })
  }
  if (name.startsWith('hospitality')) {
    out['hsl-destructive'] = palette(dark ? 'dark' : 'light')['hsl-destructive']
    out['hsl-input'] = dark ? hsl(backdrop) : '0 0% 100%'
    out['hsl-raised'] = v('hsl-secondary')
    out['hsl-raised-2'] = hsl(plane(dark ? 43.9 : 100))
    out['well-page'] = dark ? backdrop : WHITE
    out['well-card'] = dark ? backdrop : plane(94.9)
    out['well-raised'] = dark ? plane(22.1) : WHITE
    out['well-raised-2'] = dark ? plane(22.1) : plane(94.9)
    out['field-border'] = plane(dark ? 68.3 : 60)
    out['border-strong'] = out['field-border']
    out['text-dim'] = out['text-muted']
    for (const [tone, statusHue] of Object.entries({ ...STATUS, neutral: 140 })) {
      if (tone === 'info') continue
      const wash = lch(dark ? 37.7 : 92, tone === 'neutral' ? .01 : .04, tone === 'danger' ? 25 : statusHue === 38 ? 80 : statusHue)
      out[`surface-${tone}-bg`] = wash
      out[`surface-${tone}-text`] = hueInk(statusHue, tone === 'neutral' ? 4 : 60, [wash], 5.1, dark)
      out[`surface-${tone}-border`] = mix(out[`surface-${tone}-text`], wash, .3)
    }
  }
  for (const [i, tier] of ['c', 'b', 'a', 's'].entries()) out[`chart-tier-${tier}`] = colour(accentHue, 55, dark ? 42 + i * 13 : 76 - i * 15)
  if (shell) {
    // The dot keeps its sampled colour. Small text must also read on its tinted plate.
    for (const tone of Object.keys(STATUS)) {
      const channel = tone === 'danger' ? 'destructive' : tone
      const sample = hslHex(...out['hsl-' + channel].split(' ').map(parseFloat))
      const grounds = [...planes, out['surface-' + tone + '-bg']]
      // Destructive is public text on tinted surfaces even outside a shell.
      if (tone === 'danger') grounds.push(...envelope(dark))
      let readable = legible(sample, grounds, 4.51)
      if (tone === 'danger' && grounds.some(p => contrast(readable, mix(readable, p, .1)) < 4.5)) {
        const [h, s] = hsl(sample).split(' ').map(parseFloat)
        readable = solve(L => colour(h, s, L), c => grounds.every(p => contrast(c, mix(c, p, .1)) >= 4.51), !dark)
      }
      out['surface-' + tone + '-text'] = readable
      if (tone === 'danger') out['hsl-destructive'] = hsl(readable)
    }
    const [h, s] = hsl(shell.edge).split(' ').map(parseFloat)
    out['field-border'] = hueInk(h, s, planes, 3.01, dark)
  }
  CACHE.set(name, out)
  return out
}

export function renderPalette(template, name) {
  const roles = palette(name)
  return template.replace(/@palette-([a-z][a-z0-9-]*)@/g, (_, role) => {
    if (!(role in roles)) throw new Error(`${name}: unknown palette role ${role}`)
    const value = roles[role]
    return value.startsWith('#') && !/^(well-|field-border|border-strong|surface-|on-media)/.test(role) ? `hsl(${hsl(value)})` : value
  }).replace(/(--(?!tone-)[a-z0-9-]+: )([\d.]+ [\d.]+% [\d.]+%);/g, (_, key, value) => `${key}${value}; /* ${hslHex(...value.split(' ').map(parseFloat))} */`)
}

export function tone(name, mode) {
  const hue = CATEGORY[name], dark = mode === 'dark', p = palette(mode)
  const card = hslHex(...p['hsl-card'].split(' ').map(parseFloat))
  const page = hslHex(...p['hsl-background'].split(' ').map(parseFloat))
  const muted = hslHex(...p['hsl-secondary'].split(' ').map(parseFloat))
  const sat = name === 'brown' ? 36 : name === 'lime' ? 60 : 80
  const fill = solve((L) => colour(hue, sat, L), (c) => contrast(WHITE, mix(WHITE, c, .1)) >= 4.7, true)
  const fills = dark
    ? [1.32, 1.47, 1.62].map((target) => solve((L) => colour(hue, 32, L), (c) => luminance(c) > luminance(card) && contrast(c, card) >= target))
    : [.065, .12, .18].map((t) => mix(fill, WHITE, t))
  const planes = envelope(dark)
  const text = hueInk(hue, sat, [...fills, ...planes], 4.65, dark)
  const icon = hueInk(hue, sat, [...fills, ...planes], 3.15, dark)
  const tints = [...planes, page, card, muted].flatMap((p) => [.1, .15, .2].map((t) => mix(fill, p, t)))
  const ink = hueInk(hue, sat, [...planes, page, card, ...fills, ...tints], 4.65, dark)
  const ring = dark ? ink : fill
  if (contrast(mix(ring, card, .8), card) < 3) throw new Error(`${name} ${mode}: focus border below 3:1`)
  const inverse = palette('light')['md3-inverse-surface']
  if (contrast(mix(WHITE, icon, .4), inverse) < 4.5) throw new Error(`${name}: inverse accent below 4.5:1`)
  if (dark && contrast(mix(WHITE, ink, .35), mix(BLACK, fill, .5)) < 4.5) throw new Error(`${name}: softened accent below 4.5:1`)
  return { bg: fills[0], 'bg-hover': fills[1], 'bg-selected': fills[2], border: mix(icon, fills[0], .5), 'border-selected': icon, text, icon,
    fill: hsl(fill), ring: hsl(ring), mark: icon, line: icon, ink }
}

export function tones(mode) {
  const entries = Object.keys(CATEGORY).map((name) => [name, tone(name, mode)])
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const [a, b] = [entries[i], entries[j]]
      const [p, q] = [lab(a[1].icon), lab(b[1].icon)]
      const distance = Math.hypot(...p.map((v, k) => v - q[k])) * 100
      if (distance < 5.5) throw new Error(`${mode}: ${a[0]} and ${b[0]} icons only ${distance.toFixed(1)} apart in OKLab; floor 5.5`)
    }
  }
  return Object.fromEntries(entries)
}

// The same samples drive automatic and explicitly pinned code surfaces.
function codeColours(mode) {
  const shell = shellFor(DEFAULT_LOOK, mode === 'dark')
  const ground = mode === 'dark' ? shell.page : shell.panel
  const p = palette(mode)
  return {
    surface: ground, edge: shell.edge, 'edge-active': shell.focus, rule: shell.edge,
    text: shell.primary, output: shell.secondary, dim: shell.muted, prompt: shell.accent,
    done: p['surface-success-text'], selection: mix(shell.mark, ground, .18),
    'token-keyword': shell.accent, 'token-string': p['surface-success-text'],
    'token-function': shell.mark, 'token-number': p['surface-warning-text'], 'token-comment': shell.muted,
    'copy-fill': shell.field, 'copy-fill-active': shell.current, 'copy-edge': shell.edge,
    'copy-edge-active': shell.focus, 'copy-text': shell.primary, 'copy-icon': shell.secondary,
    // Inline code reads in the ordinary text colour on its quiet chip; a red ink was tried and dropped.
    'inline-fill': shell.field, 'inline-edge': shell.edge, 'inline-ink': shell.primary,
  }
}
function codeDeclarations(mode) {
  const dark = codeColours('dark'), light = codeColours('light')
  return Object.keys(dark).map(role => {
    const value = mode === 'dark' ? dark[role] : mode === 'light' ? light[role] : `light-dark(${light[role]}, ${dark[role]})`
    return `  --code-${role}: ${value};`
  }).join('\n')
}

export function renderTemplates(source) {
  const [tokens, named] = source.replace(/\/\* code:(auto|dark|light) \*\//g, (_, mode) => codeDeclarations(mode)).split('/* named-themes.css */')
  if (!named) throw new Error('Palette template has no named-theme section')
  const presets = ['ink', 'desk', 'lamp'].flatMap(look => ['dark', 'light'].map(mode => {
    const suffix = mode === 'light' ? '-light' : ''
    const old = { desk: 'arena', lamp: 'super' }[look]
    const selectors = [look, ...(old ? [old] : [])].map(key => `[data-theme="${key}${suffix}"]`)
    const name = look + suffix
    const roles = Object.entries(palette(name)).filter(([key]) => key !== 'on-media')
    const body = roles.map(([key]) => `  --${key}: @palette-${key}@;`).join('\n')
    return `${selectors.join(',\n')} {\n${renderPalette(body, name)}\n}`
  })).join('\n')
  return [tokens, named.replace('/* shell-presets:placeholder */', presets)].map((css, file) => css.replace(/([^{}]*)\{([^{}]*)\}/g, (_, selector, body) => {
    if (!body.includes('@palette-')) return `${selector}{${body}}`
    const theme = selector.match(/data-theme="([a-z-]+)"/)
    let name = file && theme ? theme[1] : /\.light\s*$|data-theme\$="-light"/.test(selector) ? 'light' : 'dark'
    if (['hospitality', 'website'].includes(name) && !selector.includes('.dark[')) name += '-light'
    if (file && !body.includes('--hsl-background:')) name = 'light'
    return `${selector}{${renderPalette(body, name)}}`
  }).trim() + '\n')
}
