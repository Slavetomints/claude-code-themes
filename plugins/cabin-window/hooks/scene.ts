import { applyLighting, atmosphere, CLEAR, mixColor, windPush } from './conditions'
import type { Conditions, Lighting } from './conditions'
import {
  amountOf,
  drawCloudDeck,
  drawIcicles,
  drawPile,
  drawThunderhead,
  isRainy,
  isSnowy,
  makeBolt,
  makeDrops,
  makeGusts,
  moveDrops,
  moveGusts,
  paintBolt,
  paintDebris,
  paintDrops,
  paintGusts,
  paintRipples,
} from './weather-fx'
import type { Bolt, Drop, Gust } from './weather-fx'
import { driftFor, isFast, makeClouds, moveClouds, moveSpeck, newSpeck, paintButterfly, paintClouds, speckDensity, speckGlow } from './season'
import type { Cloud, Drift, Season, Speck } from './season'

// A night view out a cabin window: pine tops, something drifting past, a candle on the sill.
// The season sets the colors and what drifts: snow, petals, fireflies or leaves.
// Pure pixel math, no engine calls, so it can be rendered outside Claude Code too.
// The pixel grid is `w` columns by `h = rows * 2`: each terminal cell holds two pixels
// stacked with an upper half block, so a pixel is roughly square.

const WINTER = {
  skyTop: 0x0a0f24,
  skyLow: 0x1f2d50,
  star: 0xd8e0ff,
  starDim: 0x6f7aa8,
  moon: 0xf4ecd0,
  moonShade: 0xd9cfb0,
  moonHalo: 0x2c3a62,
  farTree: 0x1c3140,
  farSnow: 0x8296ad,
  nearTree: 0x0e271f,
  nearTreeLit: 0x143428,
  nearSnow: 0xe6eef7,
  nearSnowShade: 0xaebdd0,
  /** What drifts past: near specks take one of these, far ones fade toward `speckFar`. */
  speck: [0xffffff] as readonly number[],
  speckFar: 0x9fb0c8,
  frost: 0xc8d8ee,
  /** How thick the frost in the pane corners is: 1 for winter, 0 for none. */
  frostAmt: 1,
  wood: 0x5c3b22,
  woodDark: 0x3d2615,
  woodLight: 0x7d5433,
  sillTop: 0x8a5d37,
  wax: 0xeee2c6,
  waxShade: 0xcbbd9e,
  flame: [0xffd27a, 0xffb347, 0xff9a3c, 0xffe3a3] as readonly number[],
  glow: 0xffa04a,
  mug: 0xb04a42,
  mugDark: 0x82342f,
  cocoa: 0x4a2c1c,
  steam: 0xb8b8c4,
  hasSteam: true,
  // The lake in the middle of the view, and the beach around it.
  lakeDeep: 0x2e5478,
  lakeShallow: 0x4a78a0,
  lakeGlint: 0xe6f2ff,
  sand: 0xe6eef7,
  sandShade: 0xaebdd0,
  /** Frozen over: cracks in the ice and rare glints instead of ripples. */
  isFrozen: true,
  /** Daytime: the moon is a sun, clouds instead of stars, a potted flower instead of the candle. */
  isDay: false,
  cloud: 0xffffff,
  cloudShade: 0xdce8f4,
  flower: 0xff79c6,
  /** How often a needle catches light (or, in spring, a blossom shows). */
  litChance: 0.12,
  // The sky and weather fields; `atmosphere` sets them for the hour and the weather.
  showOrb: true,
  starAmt: 1,
  cloudAmt: 0,
  rain: 0x5a6a80,
  fog: 0x30343e,
  fogAmt: 0,
}
export type Palette = Omit<typeof WINTER, 'speck' | 'flame'> & { speck: readonly number[]; flame: readonly number[] }

// Same window, same trees, same moon: only the colors and what drifts past change.
// Winter by daylight: bright snow, blue sky, the lake iced over.
const WINTER_DAY: Palette = {
  ...WINTER,
  skyTop: 0x7fb0e0,
  skyLow: 0xdceaf6,
  moon: 0xfffbe8,
  moonShade: 0xfff0c0,
  moonHalo: 0xeef6ff,
  farTree: 0x4a6a78,
  farSnow: 0xe8f0f8,
  nearTree: 0x1f4a3a,
  nearTreeLit: 0x2a5a48,
  nearSnow: 0xffffff,
  nearSnowShade: 0xc8d8ea,
  speckFar: 0xdfe6ee,
  frostAmt: 0.6,
  lakeDeep: 0x4f90bc,
  lakeShallow: 0x7cb8dc,
  lakeGlint: 0xffffff,
  sand: 0xf4f8fc,
  sandShade: 0xc8d8ea,
  isDay: true,
  cloud: 0xffffff,
  cloudShade: 0xdce6f0,
  flower: 0xd9434f,
}

/** The season's palette at this hour and in this weather, and the darkening for the land. */
export const scenePalette = (season: Season, c: Conditions): { pal: Palette; lighting: Lighting } => {
  const { pal, lighting } = atmosphere<Palette>(season === 'winter' ? WINTER_DAY : PALETTES[season], season === 'winter' ? WINTER : undefined, season, c, {
    lakeGlint: 0xd8e0ff,
  })
  return { pal: settle(pal, c), lighting }
}

/** Snow settles on the trees and the beach in any season; freezing rain glazes them. */
const settle = (p: Palette, c: Conditions): Palette => {
  if (isSnowy(c) || c.precip === 'hail') {
    const snow = p.isDay ? 0xf4f8fc : 0xd8e2ee
    return {
      ...p,
      farSnow: mix(p.farSnow, snow, 0.75),
      nearSnow: snow,
      nearSnowShade: mix(snow, 0x9fb0c8, 0.35),
      sand: mix(p.sand, snow, 0.8),
      sandShade: mix(p.sandShade, snow, 0.65),
      litChance: Math.min(p.litChance, 0.08),
    }
  }
  if (c.precip === 'freezing' || c.precip === 'sleet') {
    return { ...p, nearSnow: 0xdcecf8, nearSnowShade: 0xa8c8e0, farSnow: mix(p.farSnow, 0xc8dcec, 0.6), frostAmt: Math.max(p.frostAmt, 0.8) }
  }
  return p
}

/** How the window looked before it watched the weather: winter at night, the rest by day. */
export const defaultConditions = (season: Season): Conditions => ({ ...CLEAR, phase: season === 'winter' ? 'night' : 'day' })

export const PALETTES: Record<Season, Palette> = {
  winter: WINTER,
  spring: {
    ...WINTER,
    skyTop: 0x9cc4ec,
    skyLow: 0xf6dce6,
    moonHalo: 0xfbeef0,
    farTree: 0x7aa08a,
    farSnow: 0xf0c0d4,
    nearTree: 0x4a8058,
    nearTreeLit: 0xffb7d5,
    nearSnow: 0xc8f0a8,
    nearSnowShade: 0xffd0e2,
    speck: [0xffb7d5, 0xffd6e7, 0xffffff, 0xff9ec7],
    speckFar: 0xf0c8d8,
    frost: 0xa8c4e0,
    frostAmt: 0,
    mug: 0x6f8fb0,
    mugDark: 0x4f6a88,
    cocoa: 0x9a5a20,
    lakeDeep: 0x7aa4cc,
    lakeShallow: 0xa8c8e4,
    lakeGlint: 0xffffff,
    sand: 0xe8d8b8,
    sandShade: 0xd0bc98,
    isFrozen: false,
    moon: 0xfffbe8,
    moonShade: 0xfff0c0,
    isDay: true,
    flower: 0xff79c6,
    litChance: 0.25,
    cloudShade: 0xf4e0ea,
  },
  summer: {
    ...WINTER,
    skyTop: 0x1f6fd8,
    skyLow: 0x7cc8ff,
    moon: 0xffffe8,
    moonHalo: 0xbfe6ff,
    farTree: 0x2f6a3a,
    farSnow: 0x3f8a40,
    nearTree: 0x14501f,
    nearTreeLit: 0x22702e,
    nearSnow: 0x4caa3c,
    nearSnowShade: 0x3a9030,
    speck: [0xff9a3c, 0xffffff, 0xffd23a, 0x8fd0ff],
    speckFar: 0xffe0a0,
    frostAmt: 0,
    mug: 0xbfe3ee,
    mugDark: 0x8fbccb,
    cocoa: 0xf3d24a,
    hasSteam: false,
    lakeDeep: 0x0f6ab0,
    lakeShallow: 0x2fb0d8,
    lakeGlint: 0xffffff,
    sand: 0xf4d890,
    sandShade: 0xd8b868,
    isFrozen: false,
    moonShade: 0xffee80,
    isDay: true,
    flower: 0xffd23a,
    cloudShade: 0xd8ecff,
  },
  autumn: {
    ...WINTER,
    skyTop: 0x5a8cc8,
    skyLow: 0xd8e0e8,
    moon: 0xfff0c8,
    moonShade: 0xffe0a0,
    moonHalo: 0xf0f0f0,
    farTree: 0x8a5a3a,
    farSnow: 0xc07a3a,
    nearTree: 0x2a4a2a,
    nearTreeLit: 0x8a5a1e,
    nearSnow: 0xf0a040,
    nearSnowShade: 0xd0602e,
    speck: [0xe8833a, 0xd9534f, 0xe3b34c, 0xb8562e],
    speckFar: 0xc89060,
    frost: 0xc8d0e0,
    frostAmt: 0,
    cocoa: 0xb8752a,
    lakeDeep: 0x3a6a9a,
    lakeShallow: 0x6a90b8,
    lakeGlint: 0xfff4e0,
    sand: 0xc8b08a,
    sandShade: 0xa08a68,
    isFrozen: false,
    cloud: 0xf4f4f4,
    cloudShade: 0xd0d4dc,
    isDay: true,
    flower: 0xe8833a,
  },
}

export type Flake = Speck
export type Wisp = { x: number; y: number; age: number }
/** Something afloat on the lake: a duck, a boat. `x` is its middle, in pixels. */
export type Floater = { x: number; y: number; dir: 1 | -1; speed: number; sprite: readonly string[] }

export type Scene = {
  /** Pixels per old pixel: 2 draws the view at twice the detail each way. */
  S: number
  /** In pixels: `columns * S` by `rows * 2 * S`. */
  w: number
  h: number
  pal: Palette
  drift: Drift
  /** The still picture: sky, moon, trees, frost and wood. */
  base: Uint32Array
  /** 1 where the window's wood is, so snow falls behind it. */
  solid: Uint8Array
  /** Pixel indexes of open water (or ice), for the ripples. */
  water: number[]
  /** 1 where open sky shows, so clouds pass behind the trees. */
  sky: Uint8Array
  clouds: Cloud[]
  floaters: Floater[]
  /** Each pixel row's lake extent, `[left, right]`, or undefined off the water. */
  lakeRows: ([number, number] | undefined)[]
  stars: { x: number; y: number; phase: number }[]
  flakes: Flake[]
  wisps: Wisp[]
  paneTop: number
  paneBottom: number
  candleX: number
  mugX: number
  /** Specks, steam and the meteor move in old-pixel units; paint scales them by S. */
  meteor: { x: number; y: number; age: number } | undefined
  /** Frames left of a lightning flash, and whether the storm is overhead or off in the distance. */
  flash: number
  lightning: Conditions['lightning']
  /** Sideways push the wind gives what falls. */
  push: number
  /** The land's darkening, for sprites and specks painted after the scene was built. */
  lighting: Lighting
  cond: Conditions
  /** The bolt of the current flash, if any. */
  bolt: Bolt
  /** Where a distant storm's lightning lives: its thunderhead. */
  storm: { x: number; top: number; bottom: number } | undefined
  /** A tornado's foot, for its debris. */
  funnel: { x: number; y: number } | undefined
  drops: Drop[]
  gusts: Gust[]
  tick: number
}

// Small seeded PRNG, so the same width always grows the same forest.
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const mix = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, t))
  const ch = (s: number) => {
    const x = (a >> s) & 0xff
    const y = (b >> s) & 0xff
    return Math.round(x + (y - x) * k) << s
  }
  return ch(16) | ch(8) | ch(0)
}

/** How much finer than one half block per pixel the band draws. See toCellsFine. */
export const SCALE = 2

// Sprites for what floats on the lake, facing right. '.' is clear.
const DUCK = ['....gg.', '....ggy', '.bbbbb.', 'bbbbbb.'] as const
const BOAT = ['.o......o.', 'rr......rr', 'rrrrrrrrrr', '.dddddddd.'] as const
const SPRITE_INK: Record<string, number> = { g: 0x2f7a3a, y: 0xf0c040, b: 0x8a6a4a, r: 0xc0503a, d: 0x8a3a2a, o: 0xd8b878 }

export const makeScene = (
  columns: number,
  rows: number,
  seed = 1,
  season: Season = 'winter',
  cond: Conditions = defaultConditions(season),
  S = SCALE,
): Scene => {
  const { pal: PAL, lighting } = scenePalette(season, cond)
  const drift = driftFor(season, cond)
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng(seed * 7919 + columns)
  const base = new Uint32Array(w * h)
  const solid = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const paneTop = S
  const paneBottom = h - 3 * S - 1 // last pane row; below it the rail and the sill
  const span = paneBottom - paneTop
  const skyAt = (y: number) => mix(PAL.skyTop, PAL.skyLow, (y - paneTop) / span)

  // Sky.
  for (let y = 0; y < h; y++) {
    const c = skyAt(y)
    for (let x = 0; x < w; x++) base[at(x, y)] = c
  }

  // Moon (or sun), with a faint halo, about three quarters across.
  const mx = Math.floor(w * 0.72)
  const my = paneTop + 3 * S
  const r = 2.4 * S
  // Pixels that give their own light, which the night's darkening leaves alone.
  const glowing = new Uint8Array(w * h)
  for (let y = paneTop; y <= paneBottom && PAL.showOrb; y++) {
    for (let x = Math.max(0, mx - 9 * S); x < Math.min(w, mx + 9 * S); x++) {
      const d = Math.hypot(x - mx, y - my)
      if (d <= r) base[at(x, y)] = x - mx + (y - my) > 1.2 * S ? PAL.moonShade : PAL.moon
      else if (d <= r + 3 * S) base[at(x, y)] = mix(base[at(x, y)]!, PAL.moonHalo, 1 - (d - r) / (3 * S))
      else continue
      glowing[at(x, y)] = 1
    }
  }

  // Stars in the upper sky, kept clear of the moon.
  const stars: Scene['stars'] = []
  const starRows = Math.max(1, Math.floor(span * 0.55))
  const starCount = PAL.isDay ? 0 : Math.floor(((w * starRows) / (35 * S * S)) * PAL.starAmt)
  for (let i = 0; i < starCount; i++) {
    const x = Math.floor(rand() * w)
    const y = paneTop + Math.floor(rand() * starRows)
    if (PAL.showOrb && Math.hypot(x - mx, y - my) < r + 4 * S) continue
    if (base[at(x, y)] !== skyAt(y)) continue
    stars.push({ x, y, phase: rand() * Math.PI * 2 })
  }

  // Before the trees: an overcast deck, a thunderhead off on the horizon, a funnel cloud.
  // `open` marks sky they may cover; each covers it in turn.
  const open = new Uint8Array(w * h)
  for (let y = paneTop; y <= paneBottom; y++) for (let x = 0; x < w; x++) if (base[at(x, y)] === skyAt(y)) open[at(x, y)] = 1
  if (cond.cloud === 'overcast') {
    const depth = cond.lightning === 'near' || cond.isFunnel ? 0.55 : cond.precip !== 'none' ? 0.47 : 0.38
    drawCloudDeck(base, open, w, paneTop, paneBottom, PAL.cloud, PAL.cloudShade, S, depth)
  }
  let storm: Scene['storm']
  if (cond.lightning === 'distant') {
    const stx = Math.floor(w * 0.24)
    const stTop = paneTop + Math.round(span * 0.06)
    const stBottom = paneTop + Math.round(span * 0.6)
    drawThunderhead(base, open, w, stx, stTop, stBottom, PAL.isDay ? 0x5a6070 : 0x262a36, PAL.isDay ? 0xe8ecf2 : 0x4a5062, S)
    storm = { x: stx, top: stTop + Math.round(span * 0.15), bottom: stBottom }
  }
  let funnel: Scene['funnel']
  if (cond.isFunnel) {
    // A dark twisting column from the cloud base to the ground, with a lighter rim so it
    // shows against a night sky too.
    const fx = Math.floor(w * 0.84)
    const fTop = paneTop + Math.round(span * 0.2)
    const fBottom = paneTop + Math.round(span * 0.82)
    const dark = PAL.isDay ? mix(PAL.skyLow, 0x2a2e36, 0.8) : 0x14161c
    const rim = PAL.isDay ? mix(dark, PAL.skyLow, 0.45) : 0x5a6272
    for (let y = fTop; y <= fBottom; y++) {
      const t = (y - fTop) / (fBottom - fTop)
      const half = (1 - t) ** 1.5 * 7 * S + 0.8
      const fcx = fx + Math.sin(t * 5) * 2 * S * t
      for (let x = Math.floor(fcx - half); x <= Math.ceil(fcx + half); x++) {
        if (x < 0 || x >= w) continue
        base[at(x, y)] = Math.abs(x - fcx) > half - 1.2 ? rim : (x + y) % 5 === 0 ? mix(dark, rim, 0.3) : dark
      }
    }
    funnel = { x: fx + Math.round(Math.sin(5) * 2 * S), y: fBottom }
  }

  // Pines: a layer far off, then a nearer, taller one. Only their tops show.
  // Each pine is a stack of tiers, each tier a short triangle a little wider than the one
  // above; snow (or new growth, or blossom) sits on the top row of every tier.
  // The lake sits in the middle third, low in the pane; near trees leave room for its beach.
  const lakeCx = Math.floor(w / 2)
  const lakeHalf = Math.max(5 * S, Math.round(w * 0.18))
  const grow = (layer: 1 | 2, gapMin: number, gapMax: number, tipMin: number, tipMax: number) => {
    const body = layer === 1 ? PAL.farTree : PAL.nearTree
    const gap = () => (gapMin + Math.floor(rand() * (gapMax - gapMin))) * S
    let x = Math.floor(rand() * gapMax * S) - 2 * S
    while (x < w + 4 * S) {
      if (layer === 2 && Math.abs(x - lakeCx) < lakeHalf + 4 * S) {
        x += gap()
        continue
      }
      const tip = Math.round(tipMin + rand() * (tipMax - tipMin))
      const tierPx = (layer === 1 ? 2 : 3) * S
      for (let y = tip; y <= paneBottom; y++) {
        const dy = y - tip
        const tier = Math.floor(dy / tierPx)
        const inPx = dy % tierPx
        const half = tier * S + inPx
        for (let dx = -half; dx <= half; dx++) {
          const px = x + dx
          if (px < 0 || px >= w) continue
          const adx = Math.abs(dx)
          const isTop = dy === 0 || (inPx === 0 && adx >= half - S) || (inPx === 0 && adx <= S && tier > 0)
          let c: number = body
          if (layer === 2) {
            if (isTop) c = rand() < 0.25 ? PAL.nearSnowShade : PAL.nearSnow
            else if (inPx >= 1 && inPx <= S && adx >= half - S + 1 && rand() < 0.5) c = PAL.nearSnowShade
            else if (rand() < PAL.litChance) c = PAL.nearTreeLit
          } else if (isTop && rand() < 0.75) c = PAL.farSnow
          base[at(px, y)] = c
        }
      }
      x += gap()
    }
  }
  grow(1, 4, 8, paneTop + Math.round(span * 0.3), paneTop + Math.round(span * 0.5))
  // Fog and smoke thicken with distance: the sky and the far trees sink into it before the
  // near trees and the lake are drawn. Mist lies low instead (see paint).
  if (PAL.fogAmt > 0 && cond.haze !== 'mist') {
    const far = Math.min(0.85, PAL.fogAmt * 1.6)
    for (let y = paneTop; y <= paneBottom; y++) for (let x = 0; x < w; x++) base[at(x, y)] = mix(base[at(x, y)]!, PAL.fog, far)
  }
  grow(2, 7, 14, paneTop + Math.round(span * 0.3), paneTop + Math.round(span * 0.65))

  // The lake: a dim far shore under the far pines, water widening toward us with the
  // treeline mirrored in it, and a beach along the near edge and up both sides.
  const before = base.slice()
  const water: number[] = []
  const lakeRows: Scene['lakeRows'] = new Array(h).fill(undefined)
  const lakeTop = paneBottom - Math.max(3 * S, Math.round(span * 0.45))
  const beachRows = (span >= 12 * S ? 2 : 1) * S
  const waterBottom = paneBottom - beachRows
  const halfAt = (y: number) => {
    const t = (y - lakeTop) / Math.max(1, paneBottom - lakeTop)
    // Rounded at the far end, widest at the near shore, with a little wobble.
    return lakeHalf * (0.35 + 0.65 * Math.sqrt(t)) + Math.sin((y / S) * 1.7) * 0.8 * S
  }
  const isFloating = new Uint8Array(w * h)
  for (let y = lakeTop; y <= paneBottom; y++) {
    const half = halfAt(y)
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - lakeCx)
      let c: number | undefined
      if (y === lakeTop) {
        if (dx <= half && rand() < 0.85) c = mix(PAL.sandShade, PAL.farTree, 0.35 + rand() * 0.2)
      } else if (y > waterBottom) {
        if (dx <= half + 3 * S + (paneBottom - y)) c = rand() < 0.2 ? PAL.sandShade : PAL.sand
      } else if (dx <= half) {
        const depth = (y - lakeTop) / Math.max(1, waterBottom - lakeTop)
        c = mix(PAL.lakeDeep, PAL.lakeShallow, depth * 0.6 + rand() * 0.04)
        // The far trees and the sky, upside down and broken up by ripples.
        const srcY = 2 * lakeTop - y
        const srcX = x + Math.round(Math.sin(y * 2.1) * 0.6 * S)
        if (srcY >= paneTop && srcX >= 0 && srcX < w) {
          const src = before[at(srcX, srcY)]!
          if (src !== skyAt(srcY)) c = mix(c, src, PAL.isFrozen ? 0.08 : 0.3 * (1 - depth * 0.5))
        }
        // A dark rim where the water meets the shore, so the lake reads as a lake.
        if (dx > half - 1 || y === lakeTop + 1) c = mix(c, 0x0c1420, 0.35)
        else if (cond.wind === 'windy' && !PAL.isFrozen && rand() < 0.06) {
          // Whitecaps on a windy day.
          c = mix(c, 0xffffff, 0.75)
          isFloating[at(x, y)] = 1
          water.push(at(x, y))
        } else water.push(at(x, y))
      } else if (dx <= half + 2 * S) {
        c = dx <= half + S ? PAL.sand : PAL.sandShade
      }
      if (c !== undefined) base[at(x, y)] = c
    }
    if (y > lakeTop && y <= waterBottom) lakeRows[y] = [Math.ceil(lakeCx - half), Math.floor(lakeCx + half)]
  }
  const onLake = (x: number, y: number) => {
    const row = lakeRows[y]
    return row !== undefined && x >= row[0] && x <= row[1]
  }
  // Cracks across the ice: short wandering lines, mostly sideways.
  if (PAL.isFrozen) {
    for (let k = 0; k < Math.max(3, Math.round(lakeHalf / (3 * S))); k++) {
      let x = lakeCx + Math.round((rand() * 2 - 1) * lakeHalf * 0.8)
      let y = lakeTop + 2 + Math.floor(rand() * Math.max(1, waterBottom - lakeTop - 2))
      for (let n = 0; n < 5 * S + rand() * 6 * S; n++) {
        if (!onLake(x, y)) break
        base[at(x, y)] = mix(base[at(x, y)]!, PAL.lakeGlint, 0.55)
        isFloating[at(x, y)] = 1
        x += rand() < 0.5 ? 1 : -1
        if (rand() < 0.3) y += rand() < 0.5 ? 1 : -1
      }
    }
  }
  // Fallen leaves afloat in autumn, two pixels each.
  if (season === 'autumn') {
    for (let k = 0; k < Math.round(lakeHalf / S); k++) {
      const y = lakeTop + 1 + Math.floor(rand() * Math.max(1, waterBottom - lakeTop))
      const row = lakeRows[y]
      if (!row) continue
      const x = row[0] + Math.floor(rand() * (row[1] - row[0]))
      const c = PAL.speck[Math.floor(rand() * PAL.speck.length)]!
      for (const lx of [x, x + 1]) {
        if (!onLake(lx, y)) continue
        base[at(lx, y)] = c
        isFloating[at(lx, y)] = 1
      }
    }
  }
  const openWater = water.filter(i => !isFloating[i])

  // Ducks paddling in spring, a rowboat drifting in summer.
  const floaters: Floater[] = []
  const launch = (sprite: readonly string[], depth: number, speed: number) => {
    const y = Math.round(lakeTop + 1 + depth * (waterBottom - lakeTop - 1))
    const row = lakeRows[y]
    if (!row || row[1] - row[0] < sprite[0]!.length * 3) return
    floaters.push({ x: row[0] + rand() * (row[1] - row[0]), y, dir: rand() < 0.5 ? 1 : -1, speed, sprite })
  }
  if (season === 'spring') {
    launch(DUCK, 0.55, 0.05)
    launch(DUCK, 0.75, 0.04)
  } else if (season === 'summer') {
    launch(BOAT, 0.7, 0.03)
  }

  // Open sky is whatever still has the plain gradient; clouds draw only there.
  const sky = new Uint8Array(w * h)
  for (let y = paneTop; y <= paneBottom; y++) {
    const c = skyAt(y)
    for (let x = 0; x < w; x++) if (base[at(x, y)] === c) sky[at(x, y)] = 1
  }
  // Clouds as the weather has them: none when clear, a few big billows when partly cloudy,
  // ragged scud under the deck when overcast, long thin streaks when it's windy.
  const isWindy = cond.wind === 'windy'
  const clouds =
    PAL.cloudAmt > 0
      ? makeClouds(
          rand,
          Math.max(2, Math.round((columns / 30) * (cond.cloud === 'overcast' ? 2.5 : 1.6) * (isWindy ? 1.5 : 1))),
          w,
          paneTop + (cond.cloud === 'overcast' ? Math.round(span * 0.35) : 6 * S),
          paneTop + Math.round(span * (cond.cloud === 'overcast' ? 0.55 : 0.42)),
          (isWindy ? 14 : 8) * S,
          (isWindy ? 30 : cond.cloud === 'overcast' ? 18 : 22) * S,
          S,
          isWindy ? 0.25 : cond.cloud === 'overcast' ? 0.45 : 1.1,
          isWindy ? 8 : 1,
        )
      : []

  // The window: posts, mullions, top rail, bottom rail and the sill.
  const panes = Math.max(1, Math.round((columns - 4) / 40))
  const posts = new Set<number>()
  for (let k = 0; k < 2 * S; k++) {
    posts.add(k)
    posts.add(w - 1 - k)
  }
  for (let i = 1; i < panes; i++) {
    const px = Math.round((w * i) / panes)
    for (let k = -S; k < S; k++) posts.add(px + k)
  }
  const grain = (x: number, y: number) => {
    const n = Math.sin(Math.floor(x / S) * 0.9 + Math.floor(y / S) * 12.9898) * 43758.5453
    return n - Math.floor(n)
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let c: number | undefined
      if (y >= h - 2 * S) c = y === h - 2 * S ? PAL.sillTop : mix(PAL.wood, PAL.woodDark, 0.35 + grain(x, 0) * 0.3)
      else if (y < S || y >= h - 3 * S) c = mix(PAL.wood, PAL.woodDark, grain(x, y) * 0.45)
      else if (posts.has(x)) {
        const isLeftEdge = !posts.has(x - 1)
        c = isLeftEdge ? mix(PAL.woodLight, PAL.wood, grain(0, y) * 0.5) : mix(PAL.wood, PAL.woodDark, 0.3 + grain(x, y) * 0.3)
      }
      if (c !== undefined) {
        base[at(x, y)] = c
        solid[at(x, y)] = 1
        sky[at(x, y)] = 0
      }
    }
  }

  const isPane = (x: number, y: number) => x >= 0 && x < w && y >= paneTop && y <= paneBottom && !solid[at(x, y)]
  // Icicles hang from the top rail in freezing rain.
  if (cond.precip === 'freezing') drawIcicles(base, w, paneTop, S, rand, isPane)
  // What falls piles up against the bottom of each pane.
  if (isSnowy(cond) || cond.precip === 'hail' || cond.precip === 'sleet') {
    const isHail = cond.precip === 'hail'
    const isSlush = cond.precip === 'sleet' || cond.precip === 'mix'
    const depth = (isHail ? 1 : isSlush ? 0.8 : cond.isBlowing ? 2.4 : 1.2) * amountOf(cond) * S
    const color = isSlush ? 0xb8c2cc : 0xf6f9fc
    drawPile(base, w, paneBottom, depth, color, isSlush ? 0x8a96a4 : 0xc8d6e4, rand, isPane, isHail)
  }

  // Frost creeping in from each pane's lower corners.
  if (PAL.frostAmt > 0) {
    for (let y = paneTop; y <= paneBottom; y++) {
      for (let x = 0; x < w; x++) {
        if (solid[at(x, y)]) continue
        let left = x
        while (left > 0 && !solid[at(left - 1, y)]) left--
        let right = x
        while (right < w - 1 && !solid[at(right + 1, y)]) right++
        const d = Math.min(Math.hypot(x - left, paneBottom - y), Math.hypot(right - x, paneBottom - y))
        const reach = (3.5 + rand() * 1.5) * S
        if (d < reach && rand() < 0.75) base[at(x, y)] = mix(base[at(x, y)]!, PAL.frost, (0.55 * (1 - d / reach) + 0.1) * PAL.frostAmt)
      }
    }
  }

  // Specks live in old-pixel units, so they fall at the same pace at any scale.
  const flakes: Flake[] = []
  const top = paneTop / S
  const bottom = paneBottom / S
  // Fireflies and butterflies are fewer than snowflakes, or the view looks like static.
  const flakeCount = Math.floor((columns * (bottom - top + 1)) / speckDensity(drift, cond.intensity))
  for (let i = 0; i < flakeCount; i++) flakes.push(newSpeck(drift, PAL.speck, rand, columns, top, bottom, true))

  // Rain on the glass: drops, some trickling down. Thicker the harder it rains.
  // Drizzle leaves fine beads with no trickles; freezing rain, icy beads that stay put.
  const isBeads = cond.precip === 'drizzle' || cond.precip === 'freezing'
  const drops =
    isRainy(cond) || cond.lightning === 'near'
      ? makeDrops(Math.round(((columns * rows) / (isBeads ? 9 : 18)) * amountOf(cond)), rand, isPane, w, paneTop, paneBottom, S, isBeads ? 0 : cond.intensity === 'heavy' ? 0.45 : 0.2)
      : []
  // Wind lines when it blows.
  const gusts = cond.wind === 'windy' || cond.isBlowing ? makeGusts(Math.round(columns / 9), rand, w, paneTop + S, paneBottom - 2 * S, S) : cond.wind === 'breezy' ? makeGusts(Math.round(columns / 20), rand, w, paneTop + S, paneBottom - 2 * S, S) : []

  // Night, dusk and gloom darken everything outdoors; the sky, the moon and the window's own
  // wood keep their colors.
  applyLighting(base, lighting, i => sky[i] === 1 || solid[i] === 1 || glowing[i] === 1)

  const candleX = Math.max(4, Math.min(columns - 8, Math.floor(columns * 0.16))) * S
  return {
    S,
    w,
    h,
    pal: PAL,
    drift,
    base,
    solid,
    water: openWater,
    sky,
    clouds,
    floaters,
    lakeRows,
    stars,
    flakes,
    wisps: [],
    paneTop,
    paneBottom,
    candleX,
    mugX: candleX + 4 * S,
    meteor: undefined,
    flash: 0,
    lightning: cond.lightning,
    push: windPush(cond.wind),
    lighting,
    cond,
    bolt: [],
    storm,
    funnel,
    drops,
    gusts,
    tick: 0,
  }
}

/** Moves what drifts, the steam, the boats and the flame one step on. */
export const step = (s: Scene, rand: () => number = Math.random) => {
  s.tick++
  const S = s.S
  const cols = s.w / S
  const top = s.paneTop / S
  const bottom = s.paneBottom / S
  for (let i = 0; i < s.flakes.length; i++) {
    if (!moveSpeck(s.drift, s.flakes[i]!, s.tick, cols, top, bottom, s.push)) {
      s.flakes[i] = newSpeck(s.drift, s.pal.speck, rand, cols, top, bottom, false)
    }
  }
  for (const wisp of s.wisps) {
    wisp.y -= 0.18
    wisp.x += Math.sin((s.tick + wisp.age * 3) * 0.3) * 0.25
    wisp.age++
  }
  moveClouds(s.clouds, s.w)
  // Floaters paddle along their row and turn around at the shore.
  for (const f of s.floaters) {
    const row = s.lakeRows[f.y]
    if (!row) continue
    const halfLen = f.sprite[0]!.length / 2
    f.x += f.dir * f.speed * S
    if (f.x + halfLen > row[1] - 1) f.dir = -1
    if (f.x - halfLen < row[0] + 1) f.dir = 1
  }
  s.wisps = s.wisps.filter(wisp => wisp.age < 18 && wisp.y > top)
  if (s.pal.hasSteam && s.tick % 7 === 0) s.wisps.push({ x: s.mugX / S + 0.5, y: s.h / S - 6, age: 0 })
  // In a thunderstorm, now and then a flash of lightning.
  if (s.flash > 0) s.flash--
  else if (s.lightning !== 'none' && rand() < (s.lightning === 'near' ? 0.006 : 0.005)) strike(s, rand)
  moveDrops(s.drops, s.paneTop, s.paneBottom, rand)
  moveGusts(s.gusts, s.w)
  // Now and then a shooting star crosses the sky.
  if (s.meteor) {
    s.meteor.x -= 1.7
    s.meteor.y += 0.5
    s.meteor.age++
    if (s.meteor.age > 16) s.meteor = undefined
  } else if (!s.pal.isDay && rand() < 0.004) {
    s.meteor = { x: cols * (0.2 + rand() * 0.8), y: top + rand() * 2, age: 0 }
  }
}

/** A flash of lightning, with its bolt: overhead, from the clouds down; distant, inside the thunderhead. */
export const strike = (s: Scene, rand: () => number = Math.random) => {
  const isGlass = (x: number, y: number) => x >= 0 && x < s.w && y >= s.paneTop && y <= s.paneBottom && !s.solid[y * s.w + x]
  const span = s.paneBottom - s.paneTop
  if (s.lightning === 'distant' && s.storm) {
    s.bolt = makeBolt(s.w, s.storm.x + Math.round((rand() - 0.5) * 6 * s.S), s.storm.top, s.storm.bottom, s.S, rand, isGlass)
    s.flash = 2
  } else {
    let x = Math.floor(rand() * s.w)
    for (let k = 0; k < 20 && !isGlass(x, s.paneTop + 2); k++) x = Math.floor(rand() * s.w)
    s.bolt = makeBolt(s.w, x, s.paneTop, s.paneTop + Math.round(span * (0.55 + rand() * 0.3)), s.S, rand, isGlass)
    s.flash = 4
  }
}

/** The current frame as pixels, `w * h`. */
export const paint = (s: Scene, rand: () => number = Math.random): Uint32Array => {
  const { w, h, S } = s
  const PAL = s.pal
  const px = s.base.slice()
  const at = (x: number, y: number) => y * w + x
  const put = (x: number, y: number, c: number) => {
    if (x >= 0 && x < w && y >= 0 && y < h) px[at(x, y)] = c
  }
  const isGlass = (x: number, y: number) => x >= 0 && x < w && y >= s.paneTop && y <= s.paneBottom && !s.solid[at(x, y)]
  // Colors painted after the scene was built take the same darkening the land did.
  const lit = (c: number) => s.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), c)

  for (const star of s.stars) {
    if (!s.sky[at(star.x, star.y)]) continue
    const t = (Math.sin(s.tick * 0.05 + star.phase * 5) + 1) / 2
    const cur = px[at(star.x, star.y)]!
    px[at(star.x, star.y)] = mix(cur, t > 0.75 ? PAL.star : PAL.starDim, 0.4 + t * 0.6)
  }

  paintClouds(px, s.sky, w, s.clouds, PAL.cloud, PAL.cloudShade, mix, S)

  // Moonlight (or sunlight) on the water: short glints that drift and fade. Ice glints far less often.
  const edge = 0.95
  for (const i of PAL.isFrozen ? [] : s.water) {
    const x = i % w
    const y = (i - x) / w
    const t = Math.sin(s.tick * 0.03 + Math.floor(x / (3 * S)) * 2.3 + Math.floor(y / S) * 4.1 + (y % S) * 1.3)
    if (t > edge) px[i] = mix(px[i]!, PAL.lakeGlint, ((t - edge) / (1 - edge)) * 0.7)
  }

  // Rain dimples the lake; a downpour sweeps sheets of rain across the view.
  if (isRainy(s.cond) || s.cond.precip === 'hail' || s.cond.precip === 'sleet') paintRipples(px, s.water, s.tick, 0.012 * amountOf(s.cond), PAL.lakeGlint)
  if (s.cond.intensity === 'heavy' && (isRainy(s.cond) || s.cond.precip === 'snow')) {
    for (let y = s.paneTop; y <= s.paneBottom; y++) {
      for (let x = 0; x < w; x++) {
        if (s.solid[at(x, y)]) continue
        const band = Math.sin((x + y * 0.3 - s.tick * 0.8 * S) / (7 * S))
        if (band > 0.55) px[at(x, y)] = mix(px[at(x, y)]!, PAL.speckFar, (band - 0.55) * 0.5)
      }
    }
  }

  // Ducks and boats, with a pale ripple trailing behind.
  for (const f of s.floaters) {
    const sprite = f.sprite
    const sw = sprite[0]!.length
    const x0 = Math.round(f.x - sw / 2)
    const y0 = f.y - sprite.length + 1
    for (let r = 0; r < sprite.length; r++) {
      for (let c = 0; c < sw; c++) {
        const ch = sprite[r]![f.dir === 1 ? c : sw - 1 - c]!
        const ink = SPRITE_INK[ch]
        if (ink !== undefined) put(x0 + c, y0 + r, lit(ink))
      }
    }
    const wake = f.dir === 1 ? x0 - 1 : x0 + sw
    for (let k = 0; k < 3 * S; k++) {
      const x = wake - f.dir * k
      if (isGlass(x, f.y + 1)) px[at(x, f.y + 1)] = mix(px[at(x, f.y + 1)]!, PAL.lakeGlint, 0.5 * (1 - k / (3 * S)))
    }
  }

  if (s.meteor) {
    const m = s.meteor
    for (let k = 0; k < 6 * S; k++) {
      const x = Math.round((m.x + (k / S) * 1.7) * S)
      const y = Math.round((m.y - (k / S) * 0.5) * S)
      if (!isGlass(x, y)) continue
      px[at(x, y)] = mix(px[at(x, y)]!, 0xffffff, (1 - m.age / 17) * (1 - k / (6 * S)))
    }
  }

  for (const f of s.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isGlass(x, y)) continue
    if (s.drift === 'butterfly') {
      const color = f.isNear ? f.color : PAL.speckFar
      paintButterfly((bx, by, t) => {
        if (isGlass(bx, by)) px[at(bx, by)] = mix(px[at(bx, by)]!, color, t)
      }, { ...f, x: f.x * S, y: f.y * S }, s.tick)
      continue
    }
    if (s.drift === 'snow' || s.drift === 'drift' || s.drift === 'ash' || (s.drift === 'mix' && f.isSnow)) {
      // Flakes: near ones a soft plus, far ones a point; in a strong wind, streaks.
      const color = s.drift === 'ash' ? lit(f.color) : f.color
      const isStreak = s.drift === 'drift' || s.push >= 0.7
      if (isStreak) {
        const len = f.isNear ? 3 * S : 2 * S
        for (let k = 0; k < len; k++) if (isGlass(x - k, y)) px[at(x - k, y)] = mix(px[at(x - k, y)]!, color, (f.isNear ? 0.9 : 0.55) * (1 - k / len))
        continue
      }
      if (!f.isNear) {
        px[at(x, y)] = mix(px[at(x, y)]!, PAL.speckFar, 0.85)
        continue
      }
      px[at(x, y)] = color
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (isGlass(x + dx, y + dy)) px[at(x + dx, y + dy)] = mix(px[at(x + dx, y + dy)]!, color, s.cond.intensity === 'heavy' ? 0.75 : 0.45)
      }
      continue
    }
    if (s.drift === 'sleet' || s.drift === 'hail' || s.drift === 'dust') {
      // Pellets: one pixel, two for near hail, with a faint trail.
      const size = s.drift === 'hail' ? (f.isNear ? 3 : 2) : s.drift === 'sleet' && f.isNear ? 2 : 1
      const color = s.drift === 'dust' ? lit(f.color) : f.color
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
        if (size === 3 && (dx === 1) === (dy === 1) && dx !== 1) continue
        if (isGlass(x + dx, y + dy)) px[at(x + dx, y + dy)] = f.isNear ? color : mix(px[at(x + dx, y + dy)]!, PAL.speckFar, 0.8)
      }
      if (s.drift !== 'dust' && isGlass(x, y - 1)) px[at(x, y - 1)] = mix(px[at(x, y - 1)]!, color, 0.3)
      continue
    }
    if (isFast(s.drift) || (s.drift === 'mix' && !f.isSnow)) {
      // A short slanted streak, longer for the near drops; drizzle is barely a dash.
      const len = s.drift === 'drizzle' ? 1 : (f.isNear ? 3 : 2) * S * (s.cond.intensity === 'heavy' ? 2 : 1)
      for (let k = 0; k < len; k++) {
        const rx = x + Math.round((k / S) * (0.18 - s.push * 1.2) * S)
        const ry = y - k
        if (isGlass(rx, ry)) px[at(rx, ry)] = mix(px[at(rx, ry)]!, f.isNear ? f.color : PAL.speckFar, (f.isNear ? 0.75 : 0.5) * (1 - k / len))
      }
      continue
    }
    const glow = speckGlow(s.drift, f, s.tick)
    if (glow <= 0) continue
    if (s.drift === 'firefly') {
      // A soft halo around the near ones, then the light itself.
      if (f.isNear) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (isGlass(x + dx, y + dy)) px[at(x + dx, y + dy)] = mix(px[at(x + dx, y + dy)]!, f.color, 0.3 * glow)
        }
      }
      px[at(x, y)] = mix(px[at(x, y)]!, f.isNear ? f.color : PAL.speckFar, glow)
      continue
    }
    const color = s.drift === 'mix' ? f.color : lit(f.color)
    px[at(x, y)] = f.isNear ? color : mix(px[at(x, y)]!, PAL.speckFar, 0.85)
    // Near petals and leaves are a touch bigger than snow.
    if (f.isNear && (s.drift === 'petal' || s.drift === 'leaf') && isGlass(x + 1, y)) px[at(x + 1, y)] = mix(px[at(x + 1, y)]!, color, 0.7)
  }

  // Fog and haze over everything near (the distance was fogged when the scene was built);
  // mist only as a low band over the lake; lightning lights the whole view for a moment.
  const isMist = s.cond.haze === 'mist'
  const isFar = s.lightning === 'distant'
  const flash = s.flash <= 0 ? 0 : isFar ? 0.12 : s.flash >= 3 ? 0.3 : 0.14
  if (flash > 0 || PAL.fogAmt > 0) {
    const span = s.paneBottom - s.paneTop
    for (let y = s.paneTop; y <= s.paneBottom; y++) {
      const t = (y - s.paneTop) / span
      const fog = isMist ? PAL.fogAmt * 3.2 * Math.max(0, 1 - Math.abs(t - 0.78) / 0.2) : PAL.fogAmt * 0.6
      for (let x = 0; x < w; x++) {
        if (s.solid[at(x, y)]) continue
        let c = px[at(x, y)]!
        if (fog > 0) c = mix(c, PAL.fog, Math.min(0.9, fog))
        if (flash > 0 && (!isFar || s.sky[at(x, y)])) c = mix(c, 0xe8ecff, flash)
        px[at(x, y)] = c
      }
    }
  }
  if (s.flash > 0 && s.bolt.length) paintBolt(px, w, s.bolt, s.flash >= 2 ? 1 : 0.55)
  if (s.funnel) paintDebris(px, w, s.funnel.x, s.funnel.y, S, s.tick, isGlass)
  if (s.gusts.length) paintGusts(px, w, s.gusts, PAL.isDay ? 0xffffff : 0x9aa4b8, isGlass)
  // Drops sit on the glass itself, in front of everything outside.
  if (s.drops.length) paintDrops(px, w, s.drops, isGlass, s.cond.precip === 'freezing')

  // The sill things are drawn in old pixels, S by S, so they keep their size.
  const cx = s.candleX
  const sill = h - 2 * S
  const blk = (dx: number, up: number, c: number) => {
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) put(cx + dx * S + xx, sill - up * S + yy, c)
  }
  const flicker = rand()
  const flameColor = PAL.flame[Math.floor(flicker * PAL.flame.length)]!
  const isTall = flicker > 0.7
  const glowStrength = 0.3 + flicker * 0.12

  if (PAL.isDay) {
    // By day a potted flower sits where the candle burns at night.
    blk(0, 1, 0xc0603a)
    blk(1, 1, 0x8a4428)
    blk(0, 2, 0xc0603a)
    blk(1, 2, 0x8a4428)
    blk(-1, 3, 0x4a9a4a)
    blk(2, 3, 0x3f8040)
    blk(0, 3, 0x4a9a4a)
    blk(1, 3, 0x3f8040)
    blk(0, 4, PAL.flower)
    blk(1, 4, mix(PAL.flower, 0x000000, 0.2))
    blk(0, 5, mix(PAL.flower, 0xffffff, 0.2))
  } else {
    // Warm glow first, so the candle and mug sit on top of it.
    const gy = sill - 3 * S
    const reach = 11 * S
    for (let y = Math.max(0, gy - 6 * S); y < h; y++) {
      for (let x = Math.max(0, cx - 12 * S); x < Math.min(w, cx + 13 * S); x++) {
        const d = Math.hypot(x - cx, (y - gy) * 1.2)
        if (d < reach) px[at(x, y)] = mix(px[at(x, y)]!, PAL.glow, glowStrength * (1 - d / reach) ** 1.6)
      }
    }

    blk(0, 1, PAL.wax)
    blk(0, 2, PAL.wax)
    blk(1, 1, PAL.waxShade)
    blk(1, 2, PAL.waxShade)
    blk(0, 3, flameColor)
    if (isTall) blk(0, 4, mix(flameColor, PAL.flame[0]!, 0.5))
    else blk(flicker < 0.15 ? 1 : 0, 3, flameColor)
  }

  // A mug of something seasonal, steaming when it is hot.
  const mugDx = (s.mugX - cx) / S
  blk(mugDx, 1, PAL.mug)
  blk(mugDx + 1, 1, PAL.mug)
  blk(mugDx, 2, PAL.cocoa)
  blk(mugDx + 1, 2, PAL.cocoa)
  blk(mugDx + 2, 1, PAL.mugDark)
  blk(mugDx + 2, 2, PAL.mugDark)
  for (const wisp of s.wisps) {
    const x = Math.round(wisp.x * S)
    const y = Math.round(wisp.y * S)
    if (x < 0 || x >= w || y < 0 || y >= h) continue
    put(x, y, mix(px[at(x, y)]!, PAL.steam, 0.55 * (1 - wisp.age / 18)))
  }

  return px
}

// The block characters a cell can draw at 2 by 4 detail, each with the sub-pixels its
// foreground covers (bit r * 2 + c). A shape and its inverse draw the same with the colors
// swapped, so each pair appears once. All are Block Elements, which terminals draw
// themselves rather than from the font, so they tile without seams.
const FINE_GLYPHS: readonly (readonly [number, number])[] = [
  [0x2580, 0x0f], // upper half
  [0x2582, 0xc0], // lower quarter
  [0x2586, 0xfc], // lower three quarters
  [0x258c, 0x55], // left half
  [0x2598, 0x05], // quadrant upper left
  [0x259d, 0x0a], // quadrant upper right
  [0x2596, 0x50], // quadrant lower left
  [0x2597, 0xa0], // quadrant lower right
  [0x259a, 0xa5], // upper left and lower right
  [0x259e, 0x5a], // upper right and lower left
]

/**
 * Packs `(columns * 2) * (rows * 4)` pixels into a Raster's `cells`. Each cell takes the
 * block character and two colors that come closest to its eight pixels: a quarter, half or
 * three-quarter split for horizons and shorelines, quadrants for edges that run up and down.
 */
export const toCellsFine = (columns: number, rows: number, px: Uint32Array): string => {
  const w = columns * 2
  const words = new Uint32Array(columns * rows * 3)
  const r = new Float64Array(8)
  const g = new Float64Array(8)
  const b = new Float64Array(8)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      for (let k = 0; k < 8; k++) {
        const p = px[(row * 4 + (k >> 1)) * w + col * 2 + (k & 1)]!
        r[k] = (p >> 16) & 0xff
        g[k] = (p >> 8) & 0xff
        b[k] = p & 0xff
      }
      let best = 0
      let bestErr = Infinity
      let bestFg = 0
      let bestBg = 0
      for (let gi = 0; gi < FINE_GLYPHS.length; gi++) {
        const mask = FINE_GLYPHS[gi]![1]
        let fr = 0
        let fg = 0
        let fb = 0
        let fn = 0
        let br = 0
        let bg = 0
        let bb = 0
        let bn = 0
        for (let k = 0; k < 8; k++) {
          if ((mask >> k) & 1) {
            fr += r[k]!
            fg += g[k]!
            fb += b[k]!
            fn++
          } else {
            br += r[k]!
            bg += g[k]!
            bb += b[k]!
            bn++
          }
        }
        fr /= fn
        fg /= fn
        fb /= fn
        br /= bn
        bg /= bn
        bb /= bn
        let err = 0
        for (let k = 0; k < 8; k++) {
          const isFg = (mask >> k) & 1
          const dr = r[k]! - (isFg ? fr : br)
          const dg = g[k]! - (isFg ? fg : bg)
          const db = b[k]! - (isFg ? fb : bb)
          err += dr * dr + dg * dg + db * db
        }
        if (err < bestErr - 1e-6) {
          bestErr = err
          best = gi
          bestFg = (Math.round(fr) << 16) | (Math.round(fg) << 8) | Math.round(fb)
          bestBg = (Math.round(br) << 16) | (Math.round(bg) << 8) | Math.round(bb)
        }
        if (err === 0) break
      }
      const i = (row * columns + col) * 3
      words[i] = FINE_GLYPHS[best]![0]
      words[i + 1] = bestFg & 0xf8f8f8
      words[i + 2] = bestBg & 0xf8f8f8
    }
  }
  return toBase64(words)
}

/** A scene's frame as a Raster's `cells`, at whatever scale it was made. */
export const sceneCells = (s: Scene, px: Uint32Array): string =>
  s.S === 2 ? toCellsFine(s.w / 2, s.h / 4, px) : toCells(s.w, s.h / 2, px)

const toBase64 = (words: Uint32Array) => {
  const bytes = new Uint8Array(words.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

/** Packs `w * (rows * 2)` pixels into a Raster's `cells`: one upper half block per cell, top pixel as foreground. */
export const toCells = (w: number, rows: number, px: Uint32Array): string => {
  const words = new Uint32Array(w * rows * 3)
  for (let row = 0; row < rows; row++) {
    for (let x = 0; x < w; x++) {
      const i = (row * w + x) * 3
      words[i] = 0x2580
      words[i + 1] = px[2 * row * w + x]! & 0xf8f8f8
      words[i + 2] = px[(2 * row + 1) * w + x]! & 0xf8f8f8
    }
  }
  return toBase64(words)
}
