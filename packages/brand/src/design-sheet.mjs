import { hslHex } from './css-resolve.mjs'
import inherited from './styles/sheet-inheritance.generated.json' with { type: 'json' }
import spring from '../looks/spring.json' with { type: 'json' }
import ink from '../looks/ink.json' with { type: 'json' }
import desk from '../looks/desk.json' with { type: 'json' }
import lamp from '../looks/lamp.json' with { type: 'json' }
import aubergine from '../looks/products/aubergine.json' with { type: 'json' }
import aubergine_light from '../looks/products/aubergine-light.json' with { type: 'json' }
import intelligence from '../looks/products/intelligence.json' with { type: 'json' }
import hospitality from '../looks/products/hospitality.json' with { type: 'json' }
import hospitality_light from '../looks/products/hospitality-light.json' with { type: 'json' }
import agents from '../looks/products/agents.json' with { type: 'json' }
import agents_light from '../looks/products/agents-light.json' with { type: 'json' }
import website from '../looks/products/website.json' with { type: 'json' }
import website_light from '../looks/products/website-light.json' with { type: 'json' }
const looks = { spring, ink, desk, lamp }
const products = {"aubergine": aubergine,
  "aubergine-light": aubergine_light,
  "intelligence": intelligence,
  "hospitality": hospitality,
  "hospitality-light": hospitality_light,
  "agents": agents,
  "agents-light": agents_light,
  "website": website,
  "website-light": website_light}
const THEMES = Object.fromEntries(Object.entries(products).map(([name, p]) => [name,[p.hue,p.chroma,p.ladder,p.accentHue]]))

export const CATEGORY = { violet: 272, orange: 22, teal: 172, blue: 209, pink: 322, brown: 24, cyan: 192, lime: 84 }
const STATUS = { success: 155, warning: 38, danger: 0, info: 201 }
const WHITE = '#ffffff'
const BLACK = '#000000'
export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
export const hexOf = (channels) => '#' + channels.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')
const linear = (v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4
const luminances = new Map()
export function luminance(hex) {
  if (luminances.size > 32768) luminances.clear()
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

function derivePalette(name, shell) {
  const dark = name !== 'light' && !name.endsWith('-light')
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
  const floor = shell?.primary ?? inkOn(planes, Math.min(9, ...planes.map((p) => contrast(dark ? WHITE : BLACK, p) - .15)), dark, ink)
  const ceiling = shell?.primary ?? solve(ink,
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
  // Waiting is grey, as its word and hourglass are. Three steps lighter than the
  // blue-grey of cancelled keep the two apart for every kind of colour vision.
  const track = luminance(raised)
  const first = dark ? (track + .05) * 3.05 - .05 : (track + .05) / 3.05 - .05
  for (const [i, [role, [h, s]]] of Object.entries({ cancelled: [230, 12], 'in-flight': [201, 60], failed: [0, 60], waiting: [240, 4], succeeded: [155, 60] }).entries()) {
    const target = dark ? (first + .05) * 1.22 ** i - .05 : (first + .05) / 1.22 ** (4 - i) - .05
    out[`run-mix-${role}`] = solve((L) => colour(h, s, L), (c) => luminance(c) >= target)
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
  return out
}


export const DEFAULT_LOOK = 'spring'
export const LOOKS = Object.keys(looks)
export const defaults = {
  type: {
    sans: '"Inter Variable", "Inter", "Geist", ui-sans-serif, system-ui, -apple-system, sans-serif',
    mono: '"Geist Mono", "JetBrains Mono", ui-monospace, monospace',
    base: 16,
    ratio: 1.2,
    weight: 600
  },
  shape: { radius: 8 },
  space: { density: 1 },
  depth: { step: 1, shadow: 1, highlight: 1 },
  motion: { speed: 1, spring: 1.56 }
}
// min, max and edit increment are shared by validation and the inspector.
export const ranges = {
  base: [14, 22, 0.5],
  ratio: [1.05, 1.45, 0.01],
  weight: [400, 800, 10],
  radius: [0, 20, 0.5],
  density: [0.7, 1.6, 0.05],
  step: [0, 2, 0.05],
  shadow: [0, 3, 0.05],
  highlight: [0, 3, 0.05],
  speed: [0.4, 2, 0.05],
  spring: [0, 2.5, 0.01]
}
const shellAliases = { dark: 'spring', light: 'spring', tangle: 'spring', arena: 'desk', super: 'lamp' }
const internal = { text: 'primary', raised: 'field', brand: 'fill' }
const pair = (v) => (Array.isArray(v) ? v : [v, v])
const SHELLS = Object.fromEntries(
  LOOKS.map((name) => [
    name,
    Object.fromEntries(
      Object.entries({ ...spring.color, ...looks[name].color, ...spring.finish, ...looks[name].finish }).map(
        ([k, v]) => [internal[k] ?? k, pair(v)]
      )
    )
  ])
)
export function shellFor(name, dark) {
  const key = name.replace(/-light$/, '')
  const shell = SHELLS[shellAliases[key] ?? key]
  return shell && Object.fromEntries(Object.entries(shell).map(([k, v]) => [k, v[dark ? 0 : 1]]))
}
export { colour, hueInk, solve, envelope, lab, WHITE, BLACK }

const round = (n) => Number(n.toFixed(4))
function object(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(label + ' must be an object')
}
function keys(value, allowed, group) {
  object(value, group)
  for (const key of Object.keys(value))
    if (!Object.hasOwn(allowed, key)) throw new Error('Unknown field ' + group + '.' + key)
}

const length = '-?(?:\\d*\\.)?\\d+(?:px)?'
const number = '(?:\\d*\\.)?\\d+'
const rgbColor = 'rgba?\\(\\s*' + number + '(?:[ ,]+' + number + '){2}(?:\\s*[/,]\\s*' + number + ')?\\s*\\)'
const layer = '(?:inset\\s+)?(?:' + length + '\\s+){2,4}' + rgbColor
const shadowLayers = new RegExp('^' + layer + '(?:,\\s*' + layer + ')*$')

export function sheetSettings(sheet) {
  keys(sheet, { extends: '', color: {}, finish: {}, ...defaults }, 'sheet')
  const base = sheet.extends ?? DEFAULT_LOOK
  if (!Object.hasOwn(looks, base)) throw new Error('Unknown look ' + base)
  const preset = looks[base]
  const settings = { extends: base }
  for (const [group, fields] of Object.entries(defaults)) {
    if (sheet[group] !== undefined) keys(sheet[group], fields, group)
    settings[group] = { ...fields, ...spring[group], ...preset[group], ...sheet[group] }
    for (const [field, value] of Object.entries(settings[group])) {
      if (field === 'sans' || field === 'mono') {
        if (
          typeof value !== 'string' ||
          value.length > 200 ||
          !/^[\w "'-]+(?:,\s*[\w "'-]+)*$/.test(value) ||
          !value.trim()
        )
          throw new Error(field + ' needs a font family')
      } else {
        const [min, max] = ranges[field]
        if (!Number.isFinite(value) || value < min || value > max)
          throw new Error(field + ' must be between ' + min + ' and ' + max)
      }
    }
  }
  for (const group of ['color', 'finish']) {
    if (sheet[group] !== undefined) keys(sheet[group], spring[group], group)
    settings[group] = { ...spring[group], ...preset[group], ...sheet[group] }
    for (const [field, value] of Object.entries(settings[group])) {
      const values = pair(value)
      const valid = group === 'color' ? /^#[0-9a-f]{6}$/i : shadowLayers
      if (values.length !== 2 || values.some((v) => typeof v !== 'string' || !valid.test(v)))
        throw new Error(
          field + (group === 'color' ? ' needs #rrggbb in both modes' : ' needs a shadow in both modes')
        )
    }
  }
  return settings
}

export function dimensions({ type, shape, space, motion }) {
  const out = {}
  if (type.sans !== defaults.type.sans) out['font-sans'] = out['font-display'] = type.sans
  if (type.mono !== defaults.type.mono) out['font-mono'] = type.mono
  if (type.base !== 16 || type.ratio !== 1.2) {
    // Scale around the shipped optical sizes, keeping the 12px reading floor. The ratio spreads sizes above body
    // text only: a wider ratio used to shrink captions and labels to the floor while headings grew.
    for (const [i, [key, size]] of Object.entries({
      xs: 12,
      sm: 14,
      base: 16,
      lg: 18,
      xl: 20,
      '2xl': 24,
      '3xl': 30,
      '4xl': 36
    }).entries()) {
      out['text-' + key] = out['font-size-' + key] =
        round(Math.max(12, ((size * type.base) / 16) * (type.ratio / 1.2) ** Math.max(0, i - 2)) / 16) + 'rem'
    }
    out['sheet-body-size'] = out['type-body'] = out['text-base']
    out['type-secondary'] = round((type.base * 15) / 16) + 'px'
    // Component styles with an optical pixel size multiply by this, so labels, rows and captions follow the base.
    out['sheet-type'] = String(round(type.base / 16))
    out['type-composer'] = out['text-xl']
    out['font-size-label'] = out['text-sm']
    out['code-font-size'] = out['display-control-font-size'] = out['type-secondary']
    for (const key of ['font-size-hero', 'font-size-display'])
      out[key] = 'calc(' + inherited.dark[key] + ' * var(--sheet-type, 1))'
    out['control-text-sm'] = out['text-xs']
    for (const [key, rem] of Object.entries({ 'control-height-sm': 2, 'control-height': 2.25, 'control-height-lg': 2.75 }))
      out[key] = round(rem * type.base / 16) + 'rem'
    out['control-text-md'] = out['text-sm']
    out['control-text-lg'] = out['text-base']
  }
  if (type.weight !== 600)
    out['font-weight-semibold'] =
      out['text-page--font-weight'] =
      out['text-section--font-weight'] =
        String(type.weight)
  if (shape.radius !== 8)
    for (const [key, size] of Object.entries({
      tag: 4,
      control: 8,
      card: 12,
      dialog: 16,
      sm: 4,
      md: 8,
      lg: 12,
      xl: 12,
      '2xl': 16,
      '3xl': 24,
      container: 16,
      cover: 16,
      sheet: 16,
      composer: 26
    }))
      out['radius-' + key] = round((size * shape.radius) / 8) + 'px'
  if (space.density !== 1) {
    out.spacing = round(4 * space.density) + 'px'
    out['sheet-density'] = String(space.density)
    for (const n of [1, 2, 3, 4, 5, 6, 8, 10, 12]) out['space-' + n] = round(n * 4 * space.density) + 'px'
  }
  if (motion.speed !== 1) {
    out['sheet-speed'] = String(motion.speed)
    for (const [key, ms] of Object.entries({
      instant: 90,
      fast: 150,
      base: 240,
      slow: 360,
      stream: 420,
      arrive: 600,
      ambient: 2000,
      press: 140,
      pop: 180,
      settle: 420
    }))
      out['duration-' + key] = round(ms / motion.speed) + 'ms'
  }
  if (motion.spring !== 1.56)
    out['work-settle'] =
      out['chat-spring'] =
      out['composer-spring'] =
        'cubic-bezier(.34,' + motion.spring + ',.64,1)'
  return out
}
function checkedRatio(mode, role, ink, surface, ground, floor) {
  const ratio = contrast(ink, ground)
  if (ratio < floor)
    throw new Error(
      mode + ' ' + role + ' on ' + surface + ' is ' + ratio.toFixed(2) + ':1. Needs ' + floor + ':1.'
    )
  return ratio
}

const recentRoles = new Map()
function compileMode(sheet, settings, mode, warnings) {
  const dark = mode === 'dark'
  const index = dark ? 0 : 1
  const get = (v) => pair(v)[index]
  const shell = Object.fromEntries(Object.entries(settings.color).map(([k, v]) => [internal[k] ?? k, get(v)]))
  shell.shadow = get(settings.finish.shadow)
  shell.lift = get(settings.finish.lift)
  const baseline = shellFor(settings.extends, dark)
  // Move related neutral samples by the same channel difference as their
  // parent. An explicitly painted role always takes precedence.
  for (const [parent, children] of [
    ['page', ['rail']],
    ['panel', ['raised', 'overlay', 'current', 'edge']]
  ]) {
    if (!sheet.color?.[parent] || shell[parent] === baseline[parent]) continue
    const before = rgb(baseline[parent]),
      after = rgb(shell[parent])
    for (const child of children) {
      if (sheet.color[child]) continue
      const role = internal[child] ?? child
      shell[role] = hexOf(rgb(baseline[role]).map((v, i) => v + after[i] - before[i]))
    }
  }
  const { step, highlight, shadow } = settings.depth
  if (step !== 1) {
    const anchor = dark ? shell.page : shell.panel
    for (const key of ['page', 'rail', 'panel', 'field', 'overlay']) shell[key] = mix(shell[key], anchor, step)
  }
  if (highlight !== 1 || shadow !== 1) {
    for (const key of ['lift', 'shadow']) {
      // Preserve the reference's shadow offsets and its independent top light.
      const source = shell[key]
      shell[key] = source
        .split(/,\s*(?![^()]*\))/)
        .map((layer) => {
          const strength = layer.includes('inset') ? highlight : shadow
          return layer.replace(
            /([/,]\s*)([.\d]+)\)$/,
            (_, sep, opacity) => sep + round(Math.min(1, Number(opacity) * strength)) + ')'
          )
        })
        .join(', ')
      if (!source.includes('inset') && highlight > 1)
        shell[key] += ', inset 0 1px 0 ' + alpha(WHITE, round(Math.min(1, (highlight - 1) * 0.5)))
      if (key === 'lift' && !source.includes(',') && shadow > 1)
        shell.lift += ', 0 4px 16px ' + alpha(BLACK, round((shadow - 1) * 0.22))
    }
  }
  const surfaces = { page: shell.page, panel: shell.panel, raised: shell.field, overlay: shell.overlay }
  const grounds = [...Object.entries(surfaces), ['rail', shell.rail], ['selected', shell.current]]
  const metrics = { body: Infinity, mark: Infinity, steps: [] }
  for (const [name, ground] of grounds)
    metrics.body = Math.min(metrics.body, checkedRatio(mode, 'text', shell.primary, name, ground, 4.5))
  const brandEdited =
    sheet.color?.brand !== undefined && get(sheet.color.brand) !== shellFor(settings.extends, dark).fill
  if (brandEdited) {
    const [h, s] = hsl(shell.fill).split(' ').map(parseFloat)
    const planes = grounds.map(([, ground]) => ground)
    if (!sheet.color.accent) shell.accent = hueInk(h, s, planes, 4.65, dark)
    if (!sheet.color.mark) shell.mark = hueInk(h, s, planes, 3.2, dark)
    if (!sheet.color.focus) shell.focus = shell.accent
    if (!sheet.color.cable) shell.cable = mix(shell.mark, shell.page, 0.45)
    if (!sheet.color.pulse) shell.pulse = mix(WHITE, shell.mark, 0.35)
  }
  const onFill = contrast(WHITE, shell.fill) >= 4.5 ? WHITE : BLACK
  const lighter = mix(WHITE, shell.fill, 0.1)
  const hoverFill = contrast(onFill, lighter) >= 4.5 ? lighter : mix(BLACK, shell.fill, 0.1)
  for (const [role, c] of [
    ['fill', shell.fill],
    ['hover fill', hoverFill]
  ])
    checkedRatio(mode, 'button text', onFill, role, c, 4.5)
  // The quietest ink is close to its floor on the shipped planes. Move it
  // just enough for a deeper plane unless the author supplied an exact sample.
  if (!sheet.color?.dim && grounds.some(([, ground]) => contrast(shell.dim, ground) < 4.5)) {
    const sample = shell.dim
    shell.dim = solve(
      (amount) => mix(dark ? WHITE : BLACK, sample, amount / 100),
      (ink) => grounds.every(([, ground]) => contrast(ink, ground) >= 4.5)
    )
  }
  for (const [name, ground] of grounds) {
    for (const role of ['secondary', 'muted', 'dim', 'accent'])
      metrics.body = Math.min(metrics.body, checkedRatio(mode, role + ' text', shell[role], name, ground, 4.5))
    metrics.mark = Math.min(metrics.mark, checkedRatio(mode, 'mark', shell.mark, name, ground, 3))
    metrics.mark = Math.min(metrics.mark, checkedRatio(mode, 'working light', shell.working, name, ground, 3))
    checkedRatio(mode, 'focus', shell.focus, name, ground, 3)
  }
  const entries = Object.entries(surfaces)
  for (let i = 1; i < entries.length; i++) {
    const [a, p] = entries[i - 1],
      [b, q] = entries[i]
    const distance = Math.abs(lab(p)[0] - lab(q)[0]) * 100
    metrics.steps.push(round(distance))
    if (dark && lab(q)[0] < lab(p)[0]) warnings.push(mode + ' ' + b + ' is darker than ' + a + '.')
    if (distance < 2)
      warnings.push(
        mode +
          ' ' +
          a +
          ' and ' +
          b +
          ' differ by ' +
          distance.toFixed(1) +
          ' lightness points. Aim for 2 or more.'
      )
  }
  const scope = settings.extends === 'spring' ? mode : settings.extends + (dark ? '' : '-light')
  // Shape, type and spacing drags reuse the expensive colour solve. Bound the
  // cache so repeated colour drags in a long-lived application stay small.
  const key = JSON.stringify([scope, shell])
  if (!recentRoles.has(key)) {
    if (recentRoles.size >= 16) recentRoles.delete(recentRoles.keys().next().value)
    recentRoles.set(key, derivePalette(scope, shell))
  }
  const tokens = { ...recentRoles.get(key), ...dimensions(settings) }
  tokens['chat-gold'] = shell.working
  tokens['btn-primary-hover'] = hoverFill
  tokens['btn-primary-text'] = tokens['md3-on-primary'] = onFill
  tokens['hsl-primary-foreground'] = hsl(onFill)
  const repaint =
    (sheet.color && Object.keys(sheet.color).some((k) => k !== 'working' && get(sheet.color[k]) !== baseline[internal[k] ?? k])) ||
    step !== 1
  if (repaint)
    Object.assign(tokens, {
      'chat-rail': shell.rail,
      'chat-panel': shell.panel,
      'chat-field': shell.field,
      'chat-popover': shell.overlay,
      'chat-row-selected': shell.current,
      'chat-menu-hover': shell.edge,
      'chat-menu-nested': shell.field,
      'code-surface': dark ? shell.page : shell.panel,
      'code-edge': shell.edge,
      'code-text': shell.primary,
      'code-output': shell.secondary,
      'code-dim': shell.muted,
      'code-token-comment': shell.muted,
      'code-token-string': tokens['surface-success-text'],
      'code-token-number': tokens['surface-warning-text'],
      'code-token-keyword': shell.accent,
      'code-token-function': shell.accent,
      'composer-desk-field': shell.field,
      'composer-lamp-field': shell.field
    })
  if (brandEdited)
    Object.assign(tokens, {
      'composer-ring-a': shell.accent,
      'composer-ring-b': shell.mark,
      'composer-orbit-light': shell.mark,
      'composer-halo': alpha(shell.mark, 0.14),
      'composer-glow': alpha(shell.mark, 0.22),
      'run-cable': shell.mark,
      'run-casing': shell.cable,
      'run-pulse': shell.pulse,
      'chart-focus': shell.mark,
      'code-token-keyword': shell.accent
    })
  // Keep the installed finishes' pulse samples until an author paints the working light.
  if (sheet.color?.working) {
    // Authors can choose a 3:1 mark. Its accompanying words still need body contrast.
    if (grounds.some(([, ground]) => contrast(shell.working, ground) < 4.5))
      tokens['chat-working-text'] = shell.secondary
    for (const key of ['chat-progress-pulse', 'run-pulse', 'composer-pulse', 'composer-desk-pulse', 'composer-lamp-pulse'])
      tokens[key] = shell.working
  }
  return { tokens, metrics }
}

/** Compile and validate both modes before returning either one. No DOM or file access. */
function compile(sheet, includeInherited) {
  const settings = sheetSettings(sheet),
    warnings = []
  const dark = compileMode(sheet, settings, 'dark', warnings)
  const light = compileMode(sheet, settings, 'light', warnings)
  for (const [mode, result] of [
    ['dark', dark],
    ['light', light]
  ]) {
    if (!includeInherited) continue
    const name = settings.extends + (mode === 'light' ? '-light' : '')
    result.tokens = {
      'duration-press': '140ms',
      'duration-pop': '180ms',
      'duration-settle': '420ms',
      ...inherited.dark,
      ...(mode === 'light' ? inherited.light : {}),
      ...inherited[name],
      ...result.tokens
    }
  }
  return {
    dark: dark.tokens,
    light: light.tokens,
    warnings,
    metrics: { dark: dark.metrics, light: light.metrics }
  }
}
export function compileSheet(sheet = {}) {
  return compile(sheet, true)
}
const cachedPalettes = new Map()
export function palette(name) {
  if (!cachedPalettes.has(name)) {
    const dark = name !== 'light' && !name.endsWith('-light')
    const key = name.replace(/-light$/, '')
    const look = shellAliases[key] ?? key
    if (name === 'tangle-light' || name === 'tangle')
      cachedPalettes.set(name, derivePalette(name, shellFor(name, dark)))
    else if (Object.hasOwn(looks, look)) {
      const compiled = compile({ extends: look }, false)
      cachedPalettes.set(name, compiled[dark ? 'dark' : 'light'])
    } else cachedPalettes.set(name, derivePalette(name))
  }
  return cachedPalettes.get(name)
}

/** CSS to append after Brand. Use the existing look for inherited static tokens. */
export function sheetStyles(
  compiled,
  selectors = { dark: '[data-design-mode="dark"]', light: '[data-design-mode="light"]' }
) {
  return ['dark', 'light']
    .map((mode) => {
      const declarations = Object.entries(compiled[mode])
      const print = (entries) => entries.map(([name, value]) => '  --' + name + ': ' + value + ';').join('\n')
      const durations = declarations.filter(([name]) => name.startsWith('duration-'))
      const rule = selectors[mode] + ' {\n  color-scheme: ' + mode + ';\n' + print(declarations) + '\n}'
      const body = compiled[mode]['sheet-body-size']
        ? '\n' + selectors[mode] + ' body {font-size:var(--sheet-body-size)}'
        : ''
      return durations.length
        ? rule +
            body +
            '\n@media (prefers-reduced-motion: reduce) {\n' +
            selectors[mode] +
            ' {\n' +
            print(durations.map(([name]) => [name, '0ms'])) +
            '\n  --stagger-step: 0ms;\n}\n}'
        : rule + body
    })
    .join('\n')
}
