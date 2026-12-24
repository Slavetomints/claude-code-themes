// The things that make each weather look like itself in a still frame, not only in motion:
// a cloud deck, a thunderhead on the horizon, lightning bolts, drops and trickles on the
// glass, icicles, snow and hail piled in the pane corners, wind lines, and a tornado with
// its debris. Pure pixel work on a `w * h` buffer; the scenes decide where and when.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import { mixColor as mix } from './conditions'
import type { Conditions } from './conditions'
import { makeClouds, paintClouds } from './season'
import type { Cloud } from './season'

type Rand = () => number

/** Is it any kind of rain (rain on the glass, ripples on the lake)? */
export const isRainy = (c: Conditions) => c.precip === 'rain' || c.precip === 'drizzle' || c.precip === 'freezing' || c.precip === 'mix'

/** Does snow settle and dust the trees? */
export const isSnowy = (c: Conditions) => c.precip === 'snow' || c.precip === 'mix' || (c.isBlowing && c.haze !== 'dust')

/** 0.5, 1 or 2 by intensity. */
export const amountOf = (c: Conditions) => (c.intensity === 'heavy' ? 2 : c.intensity === 'light' ? 0.5 : 1)

/**
 * A solid deck of cloud across the top of the sky for an overcast day, with a lumpy
 * underside and a darker base. `isSky(i)` says which pixels are still open sky; the deck
 * only covers those, and they stop being sky.
 */
export const drawCloudDeck = (
  base: Uint32Array,
  sky: Uint8Array,
  w: number,
  top: number,
  bottom: number,
  color: number,
  shade: number,
  S: number,
  depth = 0.38,
) => {
  for (let x = 0; x < w; x++) {
    const t = x / S
    const edge = Math.round(top + (bottom - top) * depth + (Math.sin(t * 0.31) * 1.6 + Math.sin(t * 0.83 + 1) * 0.9 + Math.sin(t * 0.13 + 2) * 1.2) * S)
    for (let y = top; y <= Math.min(edge, bottom); y++) {
      const i = y * w + x
      if (!sky[i]) continue
      const fromEdge = edge - y
      // Billows: a lighter band every few rows, the underside darkest.
      const billow = Math.sin(t * 0.5 + y * 0.7) > 0.6 ? 0.12 : 0
      base[i] = fromEdge < S ? shade : mix(color, shade, Math.min(1, fromEdge < 3 * S ? 0.45 : 0.15 - billow))
      sky[i] = 0
    }
  }
}

/** A towering thunderhead on the horizon around x = `cx`, its anvil spreading at the top. */
export const drawThunderhead = (base: Uint32Array, sky: Uint8Array, w: number, cx: number, top: number, horizon: number, color: number, rim: number, S: number) => {
  const height = horizon - top
  for (let y = top; y <= horizon; y++) {
    const t = (y - top) / height
    // Anvil at the top, a narrower neck, a broad billowing base.
    const half = (t < 0.18 ? 12 - t * 20 : t < 0.45 ? 6.5 + (t - 0.18) * 6 : 8.2 + (t - 0.45) * 10) * S + Math.sin(y * 0.9) * S * 0.8
    for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
      if (x < 0 || x >= w) continue
      const i = y * w + x
      if (!sky[i]) continue
      const edge = half - Math.abs(x - cx)
      base[i] = edge < 1.2 || y === top ? rim : mix(color, rim, x < cx ? 0.12 : 0)
      sky[i] = 0
    }
  }
}

/** A lightning bolt: the pixel indexes it lights. */
export type Bolt = number[]

/**
 * A jagged lightning bolt from (x0, y0) down to y1, with a branch or two, as pixel
 * indexes. Keeps to pixels `isOpen` allows (glass, not the window's wood).
 */
export const makeBolt = (w: number, x0: number, y0: number, y1: number, S: number, rand: Rand, isOpen: (x: number, y: number) => boolean): Bolt => {
  const out: Bolt = []
  const walk = (x: number, y: number, end: number, drift: number, isBranch: boolean) => {
    while (y <= end) {
      if (isOpen(x, y)) out.push(y * w + x)
      y++
      if (rand() < 0.45) x += rand() < 0.5 + drift ? 1 : -1
      if (!isBranch && rand() < 0.07) walk(x, y, Math.min(end, y + Math.round((4 + rand() * 6) * S)), rand() < 0.5 ? 0.3 : -0.3, true)
    }
  }
  walk(x0, y0, y1, (rand() - 0.5) * 0.3, false)
  return out
}

/** Draws a bolt: a white core and a violet glow beside it. */
export const paintBolt = (px: Uint32Array, w: number, bolt: Bolt, strength: number) => {
  const set = new Set(bolt)
  for (const i of bolt) {
    for (const d of [-1, 1, -w, w]) {
      const j = i + d
      if (j >= 0 && j < px.length && !set.has(j)) px[j] = mix(px[j]!, 0xb8b0ff, 0.45 * strength)
    }
  }
  for (const i of bolt) px[i] = mix(px[i]!, 0xfaf8ff, strength)
}

/** A raindrop on the glass, with the trail it leaves as it slides. */
export type Drop = { x: number; y: number; trail: number; slide: number }

/** Raindrops on the glass, some with a trickle behind them. */
export const makeDrops = (count: number, rand: Rand, isGlass: (x: number, y: number) => boolean, w: number, top: number, bottom: number, S: number, trails = 0.2): Drop[] => {
  const drops: Drop[] = []
  for (let tries = 0; drops.length < count && tries < count * 20; tries++) {
    const x = Math.floor(rand() * w)
    const y = top + Math.floor(rand() * (bottom - top))
    if (!isGlass(x, y)) continue
    const trail = rand() < trails ? Math.round((1 + rand() * 4) * S) : 0
    drops.push({ x, y, trail, slide: trail && rand() < 0.5 ? 0.02 + rand() * 0.05 : 0 })
  }
  return drops
}

/** Slides the drops that slide; one that reaches the bottom starts again near the top. */
export const moveDrops = (drops: Drop[], top: number, bottom: number, rand: Rand) => {
  for (const d of drops) {
    if (!d.slide) continue
    d.y += d.slide
    if (d.y > bottom - 1) {
      d.y = top + rand() * (bottom - top) * 0.4
      d.trail = 0
    } else if (d.trail < 14) d.trail += d.slide
  }
}

/** A drop is a bright point with a dark lip under it; a trickle is a faint line above. */
export const paintDrops = (px: Uint32Array, w: number, drops: Drop[], isGlass: (x: number, y: number) => boolean, isIcy: boolean) => {
  const bright = isIcy ? 0xeaf6ff : 0xffffff
  for (const d of drops) {
    const x = d.x
    const y = Math.round(d.y)
    for (let k = 1; k <= Math.round(d.trail); k++) if (isGlass(x, y - k)) px[(y - k) * w + x] = mix(px[(y - k) * w + x]!, bright, 0.22)
    if (isGlass(x, y)) px[y * w + x] = mix(px[y * w + x]!, bright, isIcy ? 0.7 : 0.55)
    if (isGlass(x, y + 1)) px[(y + 1) * w + x] = mix(px[(y + 1) * w + x]!, 0x000000, 0.3)
  }
}

/** Icicles hanging from the top rail into each pane: pale tips, longest near the middle. */
export const drawIcicles = (base: Uint32Array, w: number, top: number, S: number, rand: Rand, isGlass: (x: number, y: number) => boolean) => {
  for (let x = 0; x < w; x += 1 + Math.floor(rand() * 3)) {
    if (!isGlass(x, top)) continue
    const len = 1 + Math.floor(rand() * rand() * 5 * S)
    for (let k = 0; k < len; k++) {
      const y = top + k
      if (!isGlass(x, y)) break
      base[y * w + x] = mix(0xeaf6ff, 0x9ec4e0, k / (len + 1))
    }
  }
}

/**
 * Snow, hail or slush heaped against the bottom of each pane, deepest in the corners.
 * `depth` is in pixels at the middle of a pane.
 */
export const drawPile = (base: Uint32Array, w: number, bottom: number, depth: number, color: number, shade: number, rand: Rand, isGlass: (x: number, y: number) => boolean, isPellets: boolean) => {
  // Find each pane's span along the bottom row.
  let x = 0
  while (x < w) {
    while (x < w && !isGlass(x, bottom)) x++
    const left = x
    while (x < w && isGlass(x, bottom)) x++
    const right = x - 1
    if (right <= left) continue
    for (let px = left; px <= right; px++) {
      const t = (px - left) / Math.max(1, right - left)
      const corner = Math.max(0, 1 - Math.min(t, 1 - t) * 6)
      const hgt = Math.round(depth * (1 + corner * 1.6) + Math.sin(px * 0.7) * 0.8)
      for (let k = 0; k < hgt; k++) {
        const y = bottom - k
        if (!isGlass(px, y)) break
        const isTop = k === hgt - 1
        if (isPellets) base[y * w + px] = rand() < 0.55 ? color : isTop ? mix(base[y * w + px]!, color, 0.5) : shade
        else base[y * w + px] = isTop ? mix(color, shade, 0.3) : k < hgt * 0.4 ? shade : color
      }
    }
  }
}

/** A wind line streaming across the view; `lap` counts its trips across. */
export type Gust = { x: number; y: number; len: number; speed: number; lap?: number }

/**
 * How far back off the edge a gust starts its next trip: a share of its length that looks
 * random but comes from the gust and its lap, so the same scene draws the same on a rerun.
 */
const restartAt = (g: Gust) => {
  g.lap = (g.lap ?? 0) + 1
  // Its speed is in the hash too, so two gusts at the same height and length don't move in step.
  const h = Math.imul((g.y | 0) * 73856093 ^ (g.len | 0) * 19349663 ^ Math.round(g.speed * 1000) * 2654435 ^ g.lap * 83492791, 2654435761) >>> 0
  return g.len * ((h % 1000) / 1000)
}

/** Wind lines streaming across the view. */
export const makeGusts = (count: number, rand: Rand, w: number, top: number, bottom: number, S: number): Gust[] =>
  Array.from({ length: count }, () => ({
    x: rand() * w,
    y: Math.round(top + rand() * (bottom - top)),
    len: Math.round((6 + rand() * 10) * S),
    speed: (1.2 + rand() * 1.4) * S,
  }))

/** Moves the wind lines on a frame, starting each again off the left edge once it's gone off the right. */
export const moveGusts = (gusts: Gust[], w: number) => {
  for (const g of gusts) {
    g.x += g.speed
    if (g.x - g.len > w) g.x = -restartAt(g)
  }
}

/** A gust is a faint line, brightest at its head, with a little curl at the end. */
export const paintGusts = (px: Uint32Array, w: number, gusts: Gust[], color: number, isOpen: (x: number, y: number) => boolean) => {
  for (const g of gusts) {
    for (let k = 0; k < g.len; k++) {
      const x = Math.round(g.x) - k
      const y = g.y + (k > g.len - 3 ? -1 : 0)
      if (isOpen(x, y)) px[y * w + x] = mix(px[y * w + x]!, color, 0.45 * (1 - k / g.len))
    }
  }
}

/** A tornado out on the horizon: its middle, its top and foot, and the air it shows in. */
export type Funnel = { x: number; top: number; bottom: number; air: Uint8Array }

/**
 * Where a tornado shows: every pixel nothing was drawn over since `before` was copied from
 * `base`. Copy it once the sky and its cloud deck are down and check once the land, trees
 * and buildings are drawn, and the funnel passes in front of the clouds but behind them.
 */
export const openAir = (base: Uint32Array, before: Uint32Array) => {
  const air = new Uint8Array(base.length)
  for (let i = 0; i < base.length; i++) if (base[i] === before[i]) air[i] = 1
  return air
}

/** A tornado's color: green-gray by day, near black at night. */
export const funnelColor = (isNight: boolean) => (isNight ? 0x10140e : 0x3a4238)

/**
 * A tornado, drawn fresh each frame: a dark column from the cloud base at `top` down to the
 * ground at `bottom`, narrowing as it drops and twisting more the lower it gets, so its foot
 * whips from side to side. It only covers open sky (`isSky`), so whatever stands in front
 * hides it. `width` is its half-width at the top, in old pixels. Returns where its foot is,
 * for the debris.
 */
export const paintFunnel = (
  px: Uint32Array,
  w: number,
  cx: number,
  top: number,
  bottom: number,
  S: number,
  tick: number,
  color: number,
  isSky: (i: number) => boolean,
  width = 5,
) => {
  const span = Math.max(1, bottom - top)
  let foot = cx
  for (let y = top; y <= bottom; y++) {
    const t = (y - top) / span
    const half = (1 - t) * width * S + 1
    const off = Math.sin(((y - top) / S) * 0.5 + tick * 0.2) * 2 * t * S
    for (let x = Math.floor(cx + off - half); x <= cx + off + half; x++) {
      const i = y * w + x
      if (x >= 0 && x < w && y >= 0 && i < px.length && isSky(i)) px[i] = mix(px[i]!, color, 0.85)
    }
    foot = cx + off
  }
  return { x: Math.round(foot), y: bottom }
}

/** Debris whirling around a tornado's foot. */
export const paintDebris = (px: Uint32Array, w: number, cx: number, cy: number, S: number, tick: number, isOpen: (x: number, y: number) => boolean) => {
  for (let k = 0; k < 14; k++) {
    const a = tick * 0.25 + (k * Math.PI * 2) / 14 + Math.sin(k * 1.7)
    const r = (3 + (k % 4) * 1.5) * S
    const x = Math.round(cx + Math.cos(a) * r)
    const y = Math.round(cy - Math.abs(Math.sin(a)) * r * 0.45 - (k % 3) * S)
    if (isOpen(x, y)) px[y * w + x] = k % 3 === 0 ? 0x5a4a3a : 0x3a3430
  }
}

/** Ripples where rain hits the lake: a few pixels light up each frame. */
export const paintRipples = (px: Uint32Array, water: readonly number[], tick: number, chance: number, color: number) => {
  for (const i of water) {
    const h = (Math.imul(i, 2654435761) ^ Math.imul(tick, 40503)) >>> 0
    if (h % 1000 < chance * 1000) px[i] = mix(px[i]!, color, 0.6)
  }
}

/**
 * The sky's own weather, for a scene without a weather engine: clouds when it's partly
 * cloudy or overcast, wind lines on a windy day, a thunderhead off on the horizon for a
 * distant storm, and a tornado. The sky spans `x0` to `x1` and `top` to `horizon`.
 */
export type SkyWeather = {
  clouds: Cloud[]
  cloud: number
  shade: number
  gusts: Gust[]
  gust: number
  funnel: { x: number; top: number; bottom: number } | undefined
  /** The sky's left and right edges: clouds and gusts drift across and come round again. */
  x0: number
  x1: number
  S: number
}

/**
 * Makes a scene's `SkyWeather`. Call it once the scene's `sky` mask is final: a distant
 * storm's thunderhead is drawn straight into `base` there, and cleared out of `sky`.
 */
export const makeSkyWeather = (
  c: Conditions,
  base: Uint32Array,
  sky: Uint8Array,
  w: number,
  x0: number,
  x1: number,
  top: number,
  horizon: number,
  S: number,
  isNight: boolean,
  rand: Rand,
): SkyWeather => {
  const span = Math.max(1, horizon - top)
  const wide = Math.max(1, x1 - x0)
  const isWindy = c.wind === 'windy'
  const isStorm = c.lightning === 'near' || c.isFunnel
  const isOvercast = c.cloud === 'overcast'
  const count = c.cloud === 'clear' ? 0 : Math.max(2, Math.round((wide / (30 * S)) * (isOvercast ? 2.5 : 1.6) * (isWindy ? 1.5 : 1)))
  const clouds = makeClouds(
    rand,
    count,
    w,
    top + (isOvercast ? Math.round(span * 0.3) : 2 * S),
    top + Math.round(span * (isOvercast ? 0.6 : 0.45)),
    (isWindy ? 14 : 8) * S,
    (isWindy ? 30 : isOvercast ? 20 : 22) * S,
    S,
    isWindy ? 0.25 : isOvercast ? 0.45 : 1.1,
  )
  for (const cl of clouds) cl.x = x0 + ((cl.x - x0 + wide) % wide)
  const [cloud, shade] = isOvercast
    ? isNight
      ? [isStorm ? 0x22262e : 0x2e333e, isStorm ? 0x14171c : 0x1c2028]
      : [isStorm ? 0x6a707a : 0xa4aab4, isStorm ? 0x4a4f58 : 0x80868f]
    : isNight
      ? [0x4a5468, 0x2a3040]
      : [0xf6f8fc, 0xc8d0dc]
  if (c.lightning === 'distant') {
    drawThunderhead(base, sky, w, Math.round(x0 + wide * 0.15), top + Math.round(span * 0.05), horizon, isNight ? 0x262a36 : 0x5a6070, isNight ? 0x4a5062 : 0xe8ecf2, S)
  }
  return {
    clouds,
    cloud,
    shade,
    gusts: isWindy ? makeGusts(Math.max(3, Math.round(wide / (18 * S))), rand, wide, top, horizon, S).map(g => ({ ...g, x: g.x + x0 })) : [],
    gust: isNight ? 0x9aa4b8 : 0xffffff,
    funnel: c.isFunnel ? { x: Math.round(x0 + wide * 0.7), top, bottom: horizon } : undefined,
    x0,
    x1,
    S,
  }
}

/** Moves a scene's sky weather on a frame: its clouds and wind lines drift across (the funnel twists as it's painted). */
export const stepSkyWeather = (s: SkyWeather) => {
  for (const c of s.clouds) {
    c.x += c.speed
    if (c.x > s.x1) c.x = s.x0 - c.len
  }
  for (const g of s.gusts) {
    g.x += g.speed
    if (g.x - g.len > s.x1) g.x = s.x0 - restartAt(g)
  }
}

/** Paints a scene's `SkyWeather` onto `px`, only on its open `sky`. */
export const paintSkyWeather = (px: Uint32Array, w: number, s: SkyWeather, sky: Uint8Array, tick: number, isNight: boolean) => {
  paintClouds(px, sky, w, s.clouds, s.cloud, s.shade, mix, s.S)
  if (s.funnel) paintFunnel(px, w, s.funnel.x, s.funnel.top, s.funnel.bottom, s.S, tick, funnelColor(isNight), i => sky[i] === 1)
  if (s.gusts.length) paintGusts(px, w, s.gusts, s.gust, (x, y) => x >= 0 && x < w && y >= 0 && sky[y * w + x] === 1)
}

/**
 * Freezing rain glazes whatever it lands on: a cold sheen over every pixel `isSurface`
 * allows, and here and there a glint of ice catching the light.
 */
export const paintGlaze = (px: Uint32Array, tick: number, isSurface: (i: number) => boolean, isNight: boolean) => {
  const sheen = isNight ? 0x6a8aa8 : 0xd4ecfa
  for (let i = 0; i < px.length; i++) {
    if (!isSurface(i)) continue
    let c = mix(px[i]!, sheen, 0.16)
    const glint = (Math.imul(i, 2654435761) ^ Math.imul(tick >> 2, 40503)) >>> 0
    if (glint % 1000 < 6) c = mix(c, 0xffffff, 0.85)
    px[i] = c
  }
}
