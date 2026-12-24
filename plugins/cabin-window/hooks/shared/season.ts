// The season a theme shows, and what drifts past in each one.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import { mix } from './pixels'

/** A season of the year. */
export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
/** Every season, starting with winter. */
export const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']

const OPPOSITE: Record<Season, Season> = { winter: 'summer', spring: 'autumn', summer: 'winter', autumn: 'spring' }

/**
 * Meteorological seasons: in the north Dec to Feb is winter, and so on; south of the
 * equator (`lat` below zero) they run the other way, so January is summer in Sydney.
 */
export const seasonOf = (date: Date, lat?: number): Season => {
  const m = date.getMonth()
  const north: Season = m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'
  return lat !== undefined && lat < 0 ? OPPOSITE[north] : north
}

/** The season shown: a season pinned in the options wins, then the calendar for your hemisphere. */
export const resolveSeason = (option: unknown, lat?: number, date: Date = new Date()): Season =>
  typeof option === 'string' && (SEASONS as readonly string[]).includes(option) ? (option as Season) : seasonOf(date, lat)

/** How the specks in the air move: snow falls, rain streaks, petals and leaves tumble, fireflies wander. */
export type Drift = 'snow' | 'rain' | 'drizzle' | 'sleet' | 'hail' | 'mix' | 'dust' | 'drift' | 'ash' | 'petal' | 'leaf' | 'firefly' | 'butterfly' | 'none'

/** What `driftFor` reads: the weather and the hour. */
type Weather = { precip: string; phase: string; isBlowing: boolean; haze: string }

/**
 * What drifts past: whatever is falling, when something is reported falling; blowing snow
 * or dust when it's blowing; otherwise the season's own, petals, leaves, butterflies by day
 * and fireflies by night, and nothing in a clear winter.
 */
export const driftFor = (season: Season, c: Weather): Drift => {
  switch (c.precip) {
    case 'snow':
      return 'snow'
    case 'rain':
    case 'freezing':
      return 'rain'
    case 'drizzle':
      return 'drizzle'
    case 'sleet':
      return 'sleet'
    case 'hail':
      return 'hail'
    case 'mix':
      return 'mix'
  }
  // Blowing snow with nothing falling streams low along the ground; ash drifts down gray.
  if (c.isBlowing) return c.haze === 'dust' ? 'dust' : 'drift'
  if (c.haze === 'ash') return 'ash'
  if (season === 'winter') return 'none'
  if (season === 'spring') return 'petal'
  if (season === 'summer') return c.phase === 'night' ? 'firefly' : 'butterfly'
  return 'leaf'
}

/** Fireflies and butterflies wander instead of falling, and there are fewer of them. */
export const isWanderer = (drift: Drift) => drift === 'firefly' || drift === 'butterfly'

/** Specks that fall fast and straight, drawn as streaks or pellets. */
export const isFast = (drift: Drift) => drift === 'rain' || drift === 'drizzle' || drift === 'sleet' || drift === 'hail'

/** How many old pixels of air hold one speck, at an intensity. */
export const speckDensity = (drift: Drift, intensity: string) => {
  if (drift === 'none') return Infinity
  if (isWanderer(drift)) return 160
  // Rain falls thick enough to read against a gray sky; a mix is mostly rain, so a bit denser than snow.
  const base =
    drift === 'petal' || drift === 'leaf' ? 90 : drift === 'rain' ? 22 : drift === 'drizzle' ? 10 : drift === 'hail' ? 22 : drift === 'sleet' ? 16 : drift === 'mix' ? 28 : drift === 'dust' || drift === 'drift' ? 16 : drift === 'ash' ? 30 : 40
  return intensity === 'heavy' ? base * 0.5 : intensity === 'light' ? base * 1.8 : base
}

/** One thing in the air. In a `mix`, `isSnow` says which kind this one is. */
export type Speck = { x: number; y: number; vy: number; phase: number; isNear: boolean; color: number; isSnow?: boolean }

/** A new speck. `isAnywhere` scatters it through the air; otherwise it starts just above `top`. */
export const newSpeck = (
  drift: Drift,
  colors: readonly number[],
  rand: () => number,
  w: number,
  top: number,
  bottom: number,
  isAnywhere: boolean,
): Speck => {
  const isNear = rand() < 0.4
  const color = colors[Math.floor(rand() * colors.length)]!
  // Fireflies live low, among the trees; butterflies fly a little higher. Neither falls.
  if (isWanderer(drift)) {
    const lowTop = top + (bottom - top) * (drift === 'firefly' ? 0.35 : 0.15)
    return { x: rand() * w, y: lowTop + rand() * (bottom - lowTop), vy: 0, phase: rand() * Math.PI * 2, isNear, color }
  }
  const startY = isAnywhere ? top + rand() * (bottom - top) : top - rand() * 3
  if (drift === 'mix') {
    // More rain than snow, so a mix reads wet, not as plain snow.
    const isSnow = rand() < 0.4
    return { x: rand() * w, y: startY, vy: isSnow ? 0.15 + rand() * 0.2 : 0.7 + rand() * 0.4, phase: rand() * Math.PI * 2, isNear, color: isSnow ? 0xffffff : colors[colors.length - 1]!, isSnow }
  }
  if (isFast(drift)) {
    const speed = drift === 'drizzle' ? 0.6 : drift === 'hail' ? 1.3 : drift === 'sleet' ? 1.1 : 1
    return { x: rand() * w, y: startY, vy: (isNear ? 0.9 + rand() * 0.4 : 0.55 + rand() * 0.2) * speed, phase: rand() * Math.PI * 2, isNear, color }
  }
  if (drift === 'dust' || drift === 'drift') {
    // Ground drift stays in the lower part of the view.
    const low = drift === 'drift' ? top + (bottom - top) * 0.55 : top
    return { x: rand() * w, y: low + rand() * (bottom - low), vy: 0.02 + rand() * 0.05, phase: rand() * Math.PI * 2, isNear, color }
  }
  const speed = drift === 'snow' ? 1 : drift === 'petal' ? 0.7 : 0.85
  return {
    x: rand() * w,
    y: isAnywhere ? top + rand() * (bottom - top) : top - rand() * 3,
    vy: (isNear ? 0.22 + rand() * 0.16 : 0.08 + rand() * 0.09) * speed,
    phase: rand() * Math.PI * 2,
    isNear,
    color,
  }
}

/** Moves one speck a step. Returns false once it has fallen out past `bottom`. */
export const moveSpeck = (drift: Drift, f: Speck, tick: number, w: number, top: number, bottom: number, push = 0): boolean => {
  if (isWanderer(drift)) {
    const pace = drift === 'butterfly' ? 2 : 1
    f.x += (Math.sin(tick * 0.031 * pace + f.phase) * 0.12 + Math.sin(tick * 0.007 + f.phase * 3) * 0.05) * pace
    f.y += Math.cos(tick * 0.027 * pace + f.phase * 2) * 0.06 * pace
    const lowTop = top + (bottom - top) * (drift === 'firefly' ? 0.3 : 0.1)
    if (f.y < lowTop) f.y = lowTop
    if (f.y > bottom) f.y = bottom
  } else if (isFast(drift) || (drift === 'mix' && !f.isSnow)) {
    f.y += f.vy
    f.x += -f.vy * 0.18 + push * 1.2
  } else if (drift === 'dust' || drift === 'drift') {
    // Blowing dust and drifting snow race sideways, rising and dipping a little.
    f.x += (f.isNear ? 1.1 : 0.6) * Math.max(push, 0.4) * 1.5
    f.y += Math.sin(tick * 0.1 + f.phase) * 0.08 + f.vy - 0.035
    const low = drift === 'drift' ? top + (bottom - top) * 0.5 : top
    if (f.y < low) f.y = low
  } else {
    const sway = drift === 'snow' || drift === 'mix' || drift === 'ash' ? 1 : drift === 'petal' ? 2.2 : 3
    f.y += f.vy
    f.x += Math.sin(tick * 0.06 + f.phase) * (f.isNear ? 0.18 : 0.1) * sway + (drift === 'snow' || drift === 'mix' ? 0.03 : 0.08) + push * (f.isNear ? 1.4 : 0.9)
  }
  if (f.x >= w) f.x -= w
  if (f.x < 0) f.x += w
  return drift === 'dust' || drift === 'drift' ? f.y <= bottom : f.y <= bottom + 1
}

/** How much of a speck shows this tick, 0 to 1. Fireflies blink; the rest are steady. */
export const speckGlow = (drift: Drift, f: Speck, tick: number) => {
  if (drift !== 'firefly') return 1
  const t = Math.sin(tick * 0.09 + f.phase * 7)
  return t < 0.2 ? 0 : (t - 0.2) / 0.8
}

/**
 * A cloud: `y` is its flat base, `len` its width, `tall` how high it billows (in pixels),
 * and `seed` shapes its bumps. Windy clouds are long and low; fair-weather cumulus tall.
 */
export type Cloud = { x: number; y: number; len: number; tall: number; seed: number; speed: number }

/** A count of clouds scattered across a w-pixel sky, shaped by the wind. */
export const makeClouds = (
  rand: () => number,
  count: number,
  w: number,
  yMin: number,
  yMax: number,
  lenMin: number,
  lenMax: number,
  scale = 1,
  tallness = 1,
  speedUp = 1,
): Cloud[] =>
  Array.from({ length: count }, () => {
    const len = Math.round(lenMin + rand() * (lenMax - lenMin))
    return {
      x: rand() * w,
      y: Math.round(yMin + rand() * Math.max(0, yMax - yMin)),
      len,
      tall: Math.max(2 * scale, Math.round(len * 0.32 * tallness)),
      seed: rand() * 100,
      speed: (0.012 + rand() * 0.02) * scale * speedUp,
    }
  })

/** Drifts the clouds on a frame, wrapping each back to the left edge once it's gone off the right. */
export const moveClouds = (clouds: Cloud[], w: number) => {
  for (const c of clouds) {
    c.x += c.speed
    if (c.x > w) c.x = -c.len
  }
}

/**
 * Draws puffy cumulus onto `px`, only where `sky` marks open sky, so they pass behind
 * everything: a flat base, a bumpy top made of a few round billows, lit on top and shaded
 * along the base.
 */
export const paintClouds = (
  px: Uint32Array,
  sky: Uint8Array,
  w: number,
  clouds: Cloud[],
  color: number,
  shade: number,
  mix: (a: number, b: number, t: number) => number,
  scale = 1,
) => {
  const h = px.length / w
  const lit = mix(color, 0xffffff, 0.35)
  for (const c of clouds) {
    const x0 = Math.round(c.x)
    for (let dx = 0; dx <= c.len; dx++) {
      const t = dx / c.len
      // The outline: a dome over the whole cloud with two or three billows on it.
      const dome = Math.sqrt(Math.max(0, Math.sin(Math.PI * t)))
      const bumps = 0.72 + 0.28 * Math.abs(Math.sin(t * Math.PI * (2 + (c.seed % 2)) + c.seed))
      const top = Math.round(c.tall * dome * bumps)
      const x = x0 + dx
      if (x < 0 || x >= w) continue
      for (let k = 0; k <= top; k++) {
        const y = c.y - k
        if (y < 0 || y >= h || !sky[y * w + x]) continue
        const tone = k < scale ? shade : k >= top - scale + 1 && top > 2 * scale ? lit : color
        px[y * w + x] = mix(px[y * w + x]!, tone, 0.92)
      }
    }
  }
}

/** A butterfly: one pixel with its wings shut, three with them open. */
export const paintButterfly = (put: (x: number, y: number, t: number) => void, f: Speck, tick: number) => {
  const x = Math.floor(f.x)
  const y = Math.round(f.y)
  put(x, y, 1)
  if (Math.floor(tick / 2 + f.phase * 10) % 2 === 0) {
    put(x - 1, y, 0.85)
    put(x + 1, y, 0.85)
  }
}

/** How a theme wants its falling weather drawn, for `paintSpeck`. */
export type SpeckLook = {
  S: number
  /** What far specks fade toward. */
  far: number
  /** A downpour draws longer streaks and fuller flakes. */
  isHeavy: boolean
  /** Rain that ices on contact: each drop ends in a bright bead. */
  isIcy: boolean
  /** One step along a streak, from the drop back up its tail: `[0.18, -1]` leans it with the wind. */
  tail: readonly [number, number]
  /** Sideways wind; from 0.7 snow blows past as streaks. */
  push: number
}

/** Mixes `color` into the pixel at (x, y) by `t`, if that pixel is open. */
export type SpeckPut = (x: number, y: number, color: number, t: number) => void

/**
 * Draws one speck of what falls at (x, y), each kind its own way so they never read alike:
 * rain a slanted streak, drizzle a dash, freezing rain a short streak ending in an ice bead,
 * sleet a small pellet, hail a chunk, snow a soft plus (a point far off), blowing snow a
 * streak; in a mix each speck is rain or snow. Returns false for what it doesn't draw
 * (petals, leaves, fireflies, butterflies), which each theme paints its own way.
 */
export const paintSpeck = (drift: Drift, f: Speck, x: number, y: number, look: SpeckLook, put: SpeckPut, color = f.color): boolean => {
  const { S } = look
  if (drift === 'snow' || drift === 'drift' || drift === 'ash' || (drift === 'mix' && f.isSnow)) {
    if (drift === 'drift' || look.push >= 0.7) {
      const len = f.isNear ? 3 * S : 2 * S
      for (let k = 0; k < len; k++) put(x - k, y, color, (f.isNear ? 0.9 : 0.55) * (1 - k / len))
      return true
    }
    if (!f.isNear) {
      put(x, y, look.far, 0.85)
      return true
    }
    put(x, y, color, 1)
    const arm = look.isHeavy ? 0.75 : drift === 'mix' ? 0.3 : 0.45
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(x + dx, y + dy, color, arm)
    return true
  }
  if (drift === 'sleet' || drift === 'hail' || drift === 'dust') {
    // Pellets: sleet a dot (two for near ones) with a faint trail, hail a chunk.
    const size = drift === 'hail' ? (f.isNear ? 3 : 2) : drift === 'sleet' && f.isNear ? 2 : 1
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        if (size === 3 && dx !== 1 && dy !== 1) continue
        if (f.isNear) put(x + dx, y + dy, color, 1)
        else put(x + dx, y + dy, look.far, 0.8)
      }
    }
    if (drift !== 'dust') for (let k = 1; k <= S; k++) put(x, y - k, color, 0.3 / k)
    return true
  }
  if (isFast(drift) || drift === 'mix') {
    const [tx, ty] = look.tail
    const len =
      drift === 'drizzle' ? (f.isNear ? 2 : 1) : look.isIcy ? (f.isNear ? 2 * S : S + 1) : (f.isNear ? 3 : 2) * S * (look.isHeavy ? 2 : 1)
    for (let k = 0; k < len; k++) {
      put(x + Math.round(k * tx), y + Math.round(k * ty), f.isNear ? color : look.far, (f.isNear ? 0.8 : 0.5) * (1 - k / len))
    }
    // Freezing rain: the drop glazes as it lands, a bright bead at its foot.
    if (look.isIcy && drift !== 'drizzle') put(x, y, 0xffffff, f.isNear ? 0.95 : 0.6)
    return true
  }
  return false
}

/**
 * The colors of what falls, for a scene without a palette of its own: rain darker than a day
 * sky and lighter than a night one, freezing rain icy, snow, sleet and hail white.
 */
export const fallColors = (precip: string, isNight: boolean): { speck: readonly number[]; far: number } => {
  const rain = precip === 'freezing' ? (isNight ? 0xb8e8f8 : 0x3a8aa8) : isNight ? 0xa8b8d0 : 0x5a6a84
  const snow = isNight ? 0x9fb0c8 : 0xdfe6ee
  if (precip === 'snow' || precip === 'sleet' || precip === 'hail' || precip === 'none') return { speck: [0xffffff, 0xf4f8ff], far: snow }
  if (precip === 'mix') return { speck: [0xffffff, rain], far: snow }
  return { speck: [rain], far: mix(rain, isNight ? 0x1a1e2a : 0xc8ccd4, 0.5) }
}

/**
 * What falls through one region of a scene that has no weather engine of its own: rain,
 * snow, sleet, hail, a mix, blowing snow or dust, each drawn its own way by `paintSpeck`.
 * The region is in pixels; the specks move in old pixels from its corner. `thick` multiplies
 * how many there are, for a small region (a window) that would otherwise get only a few.
 */
export type Fall = { drift: Drift; specks: Speck[]; x0: number; y0: number; cols: number; rows: number; S: number; colors: readonly number[]; far: number }

/** A region's drift and its specks, for the season and the conditions; nothing falls when nothing should. */
export const makeFall = (
  season: Season,
  c: Weather & { intensity: string },
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  S: number,
  isNight: boolean,
  rand: () => number,
  thick = 1,
): Fall => {
  const d = driftFor(season, c)
  // Only weather: the seasons' petals, leaves and fireflies are the scene's own business.
  const drift = d === 'petal' || d === 'leaf' || isWanderer(d) ? 'none' : d
  const { speck, far } = fallColors(c.isBlowing && c.precip === 'none' ? 'snow' : c.precip, isNight)
  const colors = drift === 'dust' ? [0xd8b888, 0xc8a070] : drift === 'ash' ? [0xd0ccc8, 0xb8b4b0] : speck
  const cols = Math.max(1, Math.round((x1 - x0) / S))
  const rows = Math.max(1, Math.round((y1 - y0) / S))
  const count = drift === 'none' ? 0 : Math.floor(((cols * rows) / speckDensity(drift, c.intensity)) * thick)
  const specks = Array.from({ length: count }, () => newSpeck(drift, colors, rand, cols, 0, rows, true))
  return { drift, specks, x0, y0, cols, rows, S, colors, far: drift === 'dust' ? 0xb89868 : far }
}

/** Moves a region's specks on a frame, pushed sideways by the wind, replacing each that leaves. */
export const stepFall = (f: Fall, tick: number, push: number, rand: () => number) => {
  for (let i = 0; i < f.specks.length; i++) {
    if (!moveSpeck(f.drift, f.specks[i]!, tick, f.cols, 0, f.rows - 1, push)) f.specks[i] = newSpeck(f.drift, [f.specks[i]!.color], rand, f.cols, 0, f.rows - 1, false)
  }
}

/** Paints a `Fall` onto `px`, only where `isOpen` allows. */
export const paintFall = (
  px: Uint32Array,
  w: number,
  f: Fall,
  c: { intensity: string; precip: string },
  push: number,
  isOpen: (x: number, y: number) => boolean,
) => {
  const look = { S: f.S, far: f.far, isHeavy: c.intensity === 'heavy', isIcy: c.precip === 'freezing', tail: [0.18 - push * 1.2, -1], push } as const
  const put = (x: number, y: number, color: number, t: number) => {
    if (isOpen(x, y)) px[y * w + x] = t >= 1 ? color : mix(px[y * w + x]!, color, t)
  }
  for (const s of f.specks) {
    const x = f.x0 + Math.floor(s.x * f.S)
    const y = f.y0 + Math.round(s.y * f.S)
    if (isOpen(x, y)) paintSpeck(f.drift, s, x, y, look, put)
  }
}
