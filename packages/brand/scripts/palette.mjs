import { CATEGORY, DEFAULT_LOOK, LOOKS, palette, shellFor, hsl, mix, colour, hueInk, solve, envelope, luminance, contrast, lab, WHITE, BLACK, dimensions, sheetSettings } from '../src/design-sheet.mjs'
import { hslHex } from './css-resolve.mjs'
export { CATEGORY, DEFAULT_LOOK, LOOKS, palette, hsl, contrast, mix, lch, luminance, rgb, hexOf } from '../src/design-sheet.mjs'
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

// Code samples keep their own keyword ink, apart from the links around them.
const CODE_KEYWORD = { dark: '#ccc7fd', light: '#3822f6' }

// The same samples drive automatic and explicitly pinned code surfaces.
function codeColours(mode) {
  const shell = shellFor(DEFAULT_LOOK, mode === 'dark')
  const ground = mode === 'dark' ? shell.page : shell.panel
  const p = palette(mode)
  return {
    surface: ground, edge: shell.edge, 'edge-active': shell.focus, rule: shell.edge,
    text: shell.primary, output: shell.secondary, dim: shell.muted, prompt: CODE_KEYWORD[mode],
    done: p['surface-success-text'], selection: mix(shell.mark, ground, .18),
    'token-keyword': CODE_KEYWORD[mode], 'token-string': p['surface-success-text'],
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
  const working = `light-dark(${shellFor(DEFAULT_LOOK, false).working}, ${shellFor(DEFAULT_LOOK, true).working})`
  const [tokens, named] = source.replaceAll('@working@', working).replace(/\/\* code:(auto|dark|light) \*\//g, (_, mode) => codeDeclarations(mode)).split('/* named-themes.css */')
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
  const atomic = Object.entries(dimensions(sheetSettings({ extends: DEFAULT_LOOK })))
  const sheetDefaults = atomic.length ? '\n:root, [data-theme="dark"], [data-theme="light"], [data-theme="spring"], [data-theme="spring-light"] {\n'+atomic.map(([k,v])=>'  --'+k+': '+v+';').join('\n')+'\n}\n' : ''
  return [tokens + sheetDefaults, named.replace('/* shell-presets:placeholder */', presets)].map((css, file) => css.replace(/([^{}]*)\{([^{}]*)\}/g, (_, selector, body) => {
    if (!body.includes('@palette-')) return `${selector}{${body}}`
    const theme = selector.match(/data-theme="([a-z-]+)"/)
    let name = file && theme ? theme[1] : /\.light\s*$|data-theme\$="-light"/.test(selector) ? 'light' : 'dark'
    if (['hospitality', 'website'].includes(name) && !selector.includes('.dark[')) name += '-light'
    if (file && !body.includes('--hsl-background:')) name = 'light'
    return `${selector}{${renderPalette(body, name)}}`
  }).trim() + '\n')
}
