// The welcome card: one wide night scene. A log cabin and a snowman on the left, the
// title in chunky pixel letters across the sky (snow on top, icicles under, fairy lights
// strung below), smoke from the chimney, falling snow, the odd shooting star.
// That is winter. Spring, summer and autumn keep the layout and swap the snowman for
// tulips, a sunflower or jack-o'-lanterns, and the snow for petals, fireflies or leaves.
// It sizes itself to the terminal: wider and taller terminals get bigger letters.

import { mix, rng, SCALE, toCells, toCellsFine } from './scene'
import { applyLighting, atmosphere, CLEAR, mixColor, windPush } from './conditions'
import type { Conditions, Lighting } from './conditions'
import { drawCloudDeck, drawThunderhead, isRainy, isSnowy, makeBolt, makeGusts, moveGusts, paintBolt, paintDebris, paintGusts } from './weather-fx'
import type { Bolt, Gust } from './weather-fx'
import { driftFor, isFast, makeClouds, moveClouds, moveSpeck, newSpeck, paintButterfly, paintClouds, speckDensity, speckGlow } from './season'
import type { Cloud, Drift, Season, Speck } from './season'

const WINTER = {
  skyTop: 0x0a0f24,
  skyLow: 0x22315a,
  star: 0xd8e0ff,
  moon: 0xf4ecd0,
  moonShade: 0xd9cfb0,
  moonHalo: 0x2c3a62,
  farTree: 0x1c3140,
  farSnow: 0x8296ad,
  tree: 0x0e271f,
  treeLit: 0x143428,
  snow: 0xe6eef7,
  snowShade: 0xaebdd0,
  snowDeep: 0x8a9bb5,
  log: 0x6b4226,
  logDark: 0x553319,
  logEnd: 0x8a5d37,
  trim: 0x3d2615,
  door: 0x3a2414,
  knob: 0xe0a64a,
  brick: 0x7a3b2e,
  brickDark: 0x5e2c22,
  window: [0xffc86b, 0xffb347, 0xffd58a] as readonly number[],
  mullion: 0x4a2c18,
  lamp: 0xffb04a,
  smoke: 0x9aa0b0,
  speck: [0xffffff] as readonly number[],
  speckFar: 0x9fb0c8,
  letterTop: 0xffc46b,
  letterLow: 0xff6f9a,
  letterShadow: 0x170d22,
  icicle: 0xcfe3f5,
  wire: 0x3b4058,
  bulbs: [0xff5f6d, 0xffc94a, 0x6ee7a0, 0x6fb8ff, 0xff8fd1] as readonly number[],
  coal: 0x1b1b22,
  carrot: 0xf08a3c,
  scarf: 0xff6f9a,
  // What the snow covers in winter; the other seasons swap these out.
  ground: 0xe6eef7,
  groundShade: 0xaebdd0,
  groundDeep: 0x8a9bb5,
  /** Bits scattered on the ground's top rows: flowers, fallen leaves. */
  groundSpeck: [] as readonly number[],
  roof: 0xe6eef7,
  roofShade: 0xaebdd0,
  top: 0xe6eef7,
  topShade: 0xaebdd0,
  /** What sits on top of the title's letters, if anything. */
  cap: 0xe6eef7,
  capShade: 0xaebdd0,
  hasCap: true,
  hasIcicles: true,
  hasSmoke: true,
  /** How often a needle catches light (or, in spring, a blossom shows). */
  litChance: 0.12,
  /** Daytime: a sun for the moon, clouds for the stars, windows that reflect the sky. */
  isDay: false,
  cloud: 0xffffff,
  cloudShade: 0xdce8f4,
  // The sky and weather fields; `atmosphere` sets them for the hour and the weather.
  showOrb: true,
  starAmt: 1,
  cloudAmt: 0,
  rain: 0x5a6a80,
  fog: 0x30343e,
  fogAmt: 0,
}
type Palette = typeof WINTER

// Winter by daylight: bright snow under a blue sky.
const WINTER_DAY: Palette = {
  ...WINTER,
  skyTop: 0x7fb0e0,
  skyLow: 0xdceaf6,
  moon: 0xfffbe8,
  moonShade: 0xfff0c0,
  moonHalo: 0xeef6ff,
  farTree: 0x4a6a78,
  farSnow: 0xe8f0f8,
  tree: 0x1f4a3a,
  treeLit: 0x2a5a48,
  snow: 0xffffff,
  snowShade: 0xc8d8ea,
  snowDeep: 0xb0c0d4,
  ground: 0xf4f8fc,
  groundShade: 0xd0dcea,
  groundDeep: 0xb0c0d4,
  top: 0xffffff,
  topShade: 0xc8d8ea,
  cap: 0xffffff,
  capShade: 0xc8d8ea,
  window: [0x9fc8e8],
  letterShadow: 0x2a3550,
  wire: 0x7a8098,
  smoke: 0x8a8e9c,
  speckFar: 0xdfe6ee,
  isDay: true,
  cloud: 0xffffff,
  cloudShade: 0xdce6f0,
}

/** The season's card palette at this hour and in this weather, and the darkening for the land. */
const cardPalette = (season: Season, c: Conditions) => {
  const { pal, lighting } = atmosphere<Palette>(season === 'winter' ? WINTER_DAY : PALETTES[season], season === 'winter' ? WINTER : undefined, season, c, {
    window: WINTER.window,
    letterShadow: WINTER.letterShadow,
    wire: WINTER.wire,
    smoke: WINTER.smoke,
  })
  return { pal: settle(pal, c), lighting }
}

/** Snow (or hail) settles on the trees, the ground and the title in any season; freezing rain glazes them. */
const settle = (p: Palette, c: Conditions): Palette => {
  if (isSnowy(c) || c.precip === 'hail') {
    const snow = p.isDay ? 0xf4f8fc : 0xd8e2ee
    const shade = mix(snow, 0x9fb0c8, 0.35)
    return {
      ...p,
      top: snow,
      topShade: shade,
      farSnow: mix(p.farSnow, snow, 0.75),
      ground: snow,
      groundShade: shade,
      groundDeep: mix(snow, 0x8a9bb5, 0.55),
      groundSpeck: [],
      cap: snow,
      capShade: shade,
      hasCap: true,
      snow,
      snowShade: shade,
      litChance: Math.min(p.litChance, 0.08),
    }
  }
  if (c.precip === 'freezing' || c.precip === 'sleet') {
    return { ...p, top: 0xdcecf8, topShade: 0xa8c8e0, farSnow: mix(p.farSnow, 0xc8dcec, 0.6), cap: 0xdcecf8, capShade: 0xa8c8e0, hasCap: true, hasIcicles: true }
  }
  return p
}

const SHINGLE = { roof: 0x5a3a3a, roofShade: 0x472c2c }

const PALETTES: Record<Season, Palette> = {
  winter: WINTER,
  spring: {
    ...WINTER,
    ...SHINGLE,
    skyTop: 0x9cc4ec,
    skyLow: 0xf6dce6,
    moonHalo: 0xfbeef0,
    farTree: 0x7aa08a,
    farSnow: 0xf0c0d4,
    tree: 0x4a8058,
    treeLit: 0xffb7d5,
    top: 0xc8f0a8,
    topShade: 0xffd0e2,
    ground: 0x9ad870,
    groundShade: 0x7ac058,
    groundDeep: 0x5a9a48,
    groundSpeck: [0xffb7d5, 0xfff0a0, 0xffffff],
    cap: 0xffb7d5,
    capShade: 0xfff0f6,
    hasIcicles: false,
    bulbs: [0xffb7d5, 0xfff0a0, 0xa8f0c0, 0xb8d4ff, 0xe0b8ff],
    speck: [0xffb7d5, 0xffd6e7, 0xffffff, 0xff9ec7],
    speckFar: 0xf0c8d8,
    moon: 0xfffbe8,
    moonShade: 0xfff0c0,
    isDay: true,
    window: [0x9fc8e8],
    letterShadow: 0x2a3550,
    wire: 0x7a8098,
    smoke: 0x8a8e9c,
    litChance: 0.25,
    cloudShade: 0xf4e0ea,
  },
  summer: {
    ...WINTER,
    ...SHINGLE,
    skyTop: 0x1f6fd8,
    skyLow: 0x7cc8ff,
    moon: 0xffffe8,
    moonHalo: 0xbfe6ff,
    farTree: 0x2f6a3a,
    farSnow: 0x3f8a40,
    tree: 0x14501f,
    treeLit: 0x22702e,
    top: 0x4caa3c,
    topShade: 0x3a9030,
    ground: 0x3fa030,
    groundShade: 0x2f8a28,
    groundDeep: 0x1f5a1c,
    groundSpeck: [0xfff0a0, 0xffffff],
    hasCap: false,
    hasIcicles: false,
    hasSmoke: false,
    bulbs: [0xffe3a3, 0xffd27a, 0xfff2d6, 0xffc46b],
    speck: [0xff9a3c, 0xffffff, 0xffd23a, 0x8fd0ff],
    speckFar: 0xffe0a0,
    moonShade: 0xffee80,
    isDay: true,
    window: [0x9fc8e8],
    letterShadow: 0x2a3550,
    wire: 0x7a8098,
    smoke: 0x8a8e9c,
    cloudShade: 0xd8ecff,
  },
  autumn: {
    ...WINTER,
    ...SHINGLE,
    skyTop: 0x5a8cc8,
    skyLow: 0xd8e0e8,
    moon: 0xfff0c8,
    moonShade: 0xffe0a0,
    moonHalo: 0xf0f0f0,
    farTree: 0x8a5a3a,
    farSnow: 0xc07a3a,
    tree: 0x2a4a2a,
    treeLit: 0x8a5a1e,
    top: 0xf0a040,
    topShade: 0xd0602e,
    ground: 0xc07038,
    groundShade: 0x8a5030,
    groundDeep: 0x5a3420,
    groundSpeck: [0xe8833a, 0xd9534f, 0xe3b34c, 0xb8562e],
    cap: 0xe8833a,
    capShade: 0xd9534f,
    hasIcicles: false,
    bulbs: [0xff8a3c, 0xffc94a, 0xd9534f, 0xffe3a3],
    speck: [0xe8833a, 0xd9534f, 0xe3b34c, 0xb8562e],
    speckFar: 0xc89060,
    cloud: 0xf4f4f4,
    cloudShade: 0xd0d4dc,
    isDay: true,
    window: [0x9fc8e8],
    letterShadow: 0x2a3550,
    wire: 0x7a8098,
    smoke: 0x8a8e9c,
  },
}

// 5x7 capitals, '#' lit. Anything missing draws as a space.
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  ' ': ['...', '...', '...', '...', '...', '...', '...'],
}
const glyph = (ch: string) => FONT[ch] ?? FONT[' ']!

type Puff = { x: number; y: number; age: number; life: number }
type Flake = Speck
type Bulb = { x: number; y: number; size: number; color: number }
type Meteor = { x: number; y: number; age: number }

export type Card = {
  /** Terminal size the card fills. */
  columns: number
  rows: number
  /** Pixels per old pixel: 2 draws the card at twice the detail each way. */
  S: number
  /** In pixels: `columns * S` by `rows * 2 * S`. */
  w: number
  h: number
  pal: Palette
  drift: Drift
  base: Uint32Array
  /** 1 where a letter is, for the shine. */
  letter: Uint8Array
  /** 1 where open sky shows, so clouds pass behind everything. */
  sky: Uint8Array
  clouds: Cloud[]
  hasTitle: boolean
  titleX0: number
  titleX1: number
  stars: { x: number; y: number; phase: number }[]
  /** Specks and the meteor move in old-pixel units; paint scales them by S. */
  flakes: Flake[]
  puffs: Puff[]
  bulbs: Bulb[]
  windows: { x: number; y: number }[]
  /** Lit window glass, flickering with the lamps inside at night. */
  glass: number[]
  lantern: { x: number; y: number }
  chimney: { x: number; y: number }
  skyBottom: number
  meteor: Meteor | undefined
  /** Frames left of a lightning flash, and whether the storm is overhead or off in the distance. */
  flash: number
  lightning: Conditions['lightning']
  /** Sideways push the wind gives what falls. */
  push: number
  /** The land's darkening, for things painted after the card was built. */
  lighting: Lighting
  cond: Conditions
  /** The bolt of the current flash, if any; where a distant storm's lightning lives. */
  bolt: Bolt
  storm: { x: number; top: number; bottom: number } | undefined
  /** A tornado's foot, for its debris. */
  funnel: { x: number; y: number } | undefined
  gusts: Gust[]
  tick: number
}

/** Terminal rows the card's art takes at a width. */
export const cardRows = (columns: number) => Math.max(16, Math.min(26, Math.round(columns / 7)))

/** Narrowest terminal the art draws in. */
export const MIN_COLUMNS = 60

export const makeCard = (
  columns: number,
  rows: number,
  title: string,
  seed = 3,
  season: Season = 'winter',
  cond: Conditions = { ...CLEAR, phase: season === 'winter' ? 'night' : 'day' },
  S = SCALE,
): Card => {
  const { pal: PAL, lighting } = cardPalette(season, cond)
  const drift = driftFor(season, cond)
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng(seed * 31 + columns)
  const base = new Uint32Array(w * h)
  const letter = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => {
    if (isIn(x, y)) base[at(x, y)] = c
  }
  /** One old pixel: an S by S block with its top left at (x, y). */
  const blk = (x: number, y: number, c: number) => {
    for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) put(x + xx, y + yy, c)
  }
  const groundDepth = Math.max(4 * S, Math.round(h * 0.16))
  const gy0 = h - groundDepth
  const ground = (x: number) => gy0 + Math.round(Math.sin((x / S) * 0.23 + 1) * 0.8 * S)
  const skyAt = (y: number) => mix(PAL.skyTop, PAL.skyLow, y / gy0)

  for (let y = 0; y < h; y++) {
    const c = skyAt(y)
    for (let x = 0; x < w; x++) base[at(x, y)] = c
  }

  // Moon (or sun), top right, haloed.
  const mx = w - 9 * S
  const my = 5 * S
  const mr = 2.4 * S
  // Pixels that give their own light, which the night's darkening leaves alone.
  const glowing = new Uint8Array(w * h)
  for (let y = 0; y < 12 * S && PAL.showOrb; y++) {
    for (let x = mx - 7 * S; x <= mx + 7 * S; x++) {
      if (!isIn(x, y)) continue
      const d = Math.hypot(x - mx, y - my)
      if (d <= mr) put(x, y, x - mx + (y - my) > 1.2 * S ? PAL.moonShade : PAL.moon)
      else if (d <= 5.5 * S) put(x, y, mix(base[at(x, y)]!, PAL.moonHalo, 1 - (d - mr) / (5.5 * S - mr)))
      else continue
      glowing[at(x, y)] = 1
    }
  }

  const stars: Card['stars'] = []
  for (let i = 0; i < (PAL.isDay ? 0 : Math.floor(((w * gy0) / (40 * S * S)) * PAL.starAmt)); i++) {
    const x = Math.floor(rand() * w)
    const y = Math.floor(rand() * (gy0 - 6 * S))
    if (PAL.showOrb && Math.hypot(x - mx, y - my) < 7 * S) continue
    stars.push({ x, y, phase: rand() * Math.PI * 2 })
  }

  // A pine: tiers of short triangles, each a little wider than the one above, with snow
  // (or new growth, blossom, autumn color) along the top of each tier.
  const pine = (cx: number, tip: number, tierRows: number, isFar: boolean) => {
    const tierPx = tierRows * S
    for (let y = tip; y < h; y++) {
      if (y > ground(cx) + S) break
      const dy = y - tip
      const tier = Math.floor(dy / tierPx)
      const inPx = dy % tierPx
      const half = tier * S + inPx
      for (let dx = -half; dx <= half; dx++) {
        const adx = Math.abs(dx)
        const isTop = dy === 0 || (inPx === 0 && adx >= half - S) || (inPx === 0 && adx <= S && tier > 0)
        let c: number = isFar ? PAL.farTree : PAL.tree
        if (isFar) {
          if (isTop && rand() < 0.75) c = PAL.farSnow
        } else if (isTop) c = rand() < 0.25 ? PAL.topShade : PAL.top
        else if (inPx >= 1 && inPx <= S && adx >= half - S + 1 && rand() < 0.5) c = PAL.topShade
        else if (rand() < PAL.litChance) c = PAL.treeLit
        put(cx + dx, y, c)
      }
    }
  }
  // Before the trees: an overcast deck, a thunderhead on the horizon, a funnel cloud.
  const open = new Uint8Array(w * h)
  for (let y = 0; y < gy0; y++) for (let x = 0; x < w; x++) if (base[at(x, y)] === skyAt(y)) open[at(x, y)] = 1
  if (cond.cloud === 'overcast') {
    const depth = cond.lightning === 'near' || cond.isFunnel ? 0.5 : cond.precip !== 'none' ? 0.42 : 0.34
    drawCloudDeck(base, open, w, 0, gy0, PAL.cloud, PAL.cloudShade, S, depth)
  }
  let storm: Card['storm']
  if (cond.lightning === 'distant') {
    const stx = w - 34 * S
    drawThunderhead(base, open, w, stx, Math.round(gy0 * 0.08), gy0 - 4 * S, PAL.isDay ? 0x5a6070 : 0x262a36, PAL.isDay ? 0xe8ecf2 : 0x4a5062, S)
    storm = { x: stx, top: Math.round(gy0 * 0.25), bottom: gy0 - 4 * S }
  }
  let funnel: Card['funnel']
  if (cond.isFunnel) {
    // A dark twisting column from the cloud base to the ground, its rim lighter so it shows at night too.
    const fx = w - 20 * S
    const fTop = Math.round(gy0 * 0.25)
    const fBottom = gy0 - S
    const dark = PAL.isDay ? mix(PAL.skyLow, 0x2a2e36, 0.8) : 0x14161c
    const rim = PAL.isDay ? mix(dark, PAL.skyLow, 0.45) : 0x5a6272
    for (let y = fTop; y <= fBottom; y++) {
      const t = (y - fTop) / (fBottom - fTop)
      const half = (1 - t) ** 1.5 * 10 * S + 0.8
      const fcx = fx + Math.sin(t * 5) * 3 * S * t
      for (let x = Math.floor(fcx - half); x <= Math.ceil(fcx + half); x++) put(x, y, Math.abs(x - fcx) > half - 1.2 ? rim : (x + y) % 5 === 0 ? mix(dark, rim, 0.3) : dark)
    }
    funnel = { x: fx + Math.round(Math.sin(5) * 3 * S), y: fBottom }
  }
  for (let x = -S; x < w + 2 * S; x += (3 + Math.floor(rand() * 4)) * S) pine(x, gy0 - (5 + Math.floor(rand() * 4)) * S, 2, true)
  // Fog and smoke thicken with distance: the sky and the far pines sink into it first.
  if (PAL.fogAmt > 0 && cond.haze !== 'mist') {
    const far = Math.min(0.85, PAL.fogAmt * 1.6)
    for (let i = 0; i < base.length; i++) base[i] = mix(base[i]!, PAL.fog, far)
  }

  for (let x = 0; x < w; x++) {
    for (let y = ground(x); y < h; y++) {
      const depth = y - ground(x)
      let c = depth === 0 ? PAL.ground : mix(PAL.groundShade, PAL.groundDeep, (depth - 1) / (groundDepth + 1) + rand() * 0.12)
      if (depth <= S && PAL.groundSpeck.length > 0 && rand() < 0.14) c = PAL.groundSpeck[Math.floor(rand() * PAL.groundSpeck.length)]!
      put(x, y, c)
    }
  }

  // Foreground pines framing the cabin, and a few more scattered to the right.
  pine(3 * S, gy0 - 16 * S, 3, false)
  pine(-S, gy0 - 9 * S, 3, false)
  pine(w - 3 * S, gy0 - 14 * S, 3, false)
  for (let x = 52 * S; x < w - 10 * S; x += (22 + Math.floor(rand() * 18)) * S) pine(x, gy0 - (7 + Math.floor(rand() * 4)) * S, 3, false)

  // The cabin, in full detail. Sizes are in fine pixels at S = 2; `q` scales them to S.
  const q = (n: number) => Math.round((n * S) / 2)
  const isWinter = season === 'winter'
  // Snow on the roof, the sills and the woodpile whenever it has snowed, not only in winter.
  const isSnowCover = isWinter || isSnowy(cond) || cond.precip === 'hail'
  const mid = 26 * S
  const floor = ground(mid)
  const wallL = mid - q(22)
  const wallR = mid + q(22) - 1
  const wallTop = floor - q(21)
  const sillY = floor - q(2) // top of the stone foundation
  const dark = (c: number, t: number) => mix(c, 0x000000, t)
  const light = (c: number, t: number) => mix(c, 0xffffff, t)
  const STONES = [0x8a8a90, 0x74747c, 0x9a958c, 0x6a6a72]
  const MORTAR = 0x4a4a52
  const SHINGLE = isWinter ? 0x5a3a3a : PAL.roof
  const SHINGLE_SHADE = isWinter ? 0x472c2c : PAL.roofShade

  // A path from the door to the bottom edge, drawn first so the step sits on it.
  for (let y = floor + 1; y < h; y++) {
    const half = q(5) + (y - floor) * 0.7
    for (let x = Math.round(mid - half); x <= Math.round(mid + half); x++) {
      if (!isIn(x, y) || y < ground(x)) continue
      const c = isWinter ? mix(PAL.snowShade, PAL.snowDeep, 0.25 + rand() * 0.15) : mix(0xa88a62, 0x8a6e4a, rand() * 0.6)
      put(x, y, rand() < 0.08 ? dark(c, 0.2) : c)
    }
  }

  // Firewood stacked against the left wall: log ends, bottom row widest.
  const woodX = wallL - q(15)
  const woodR = q(1.6)
  const piles = [3, 2, 1]
  piles.forEach((count, row) => {
    const cy = sillY + q(1) - row * q(3) - woodR
    for (let k = 0; k < count; k++) {
      const lcx = woodX + q(2) + (row * q(3)) / 2 + k * q(3) + woodR
      for (let y = Math.floor(cy - woodR - 1); y <= Math.ceil(cy + woodR + 1); y++) {
        for (let x = Math.floor(lcx - woodR - 1); x <= Math.ceil(lcx + woodR + 1); x++) {
          const d = Math.hypot(x - lcx, y - cy)
          if (d <= woodR + 0.5) put(x, y, d > woodR - 0.6 ? PAL.logDark : d < woodR * 0.4 ? light(PAL.logEnd, 0.25) : PAL.logEnd)
        }
      }
    }
  })
  if (isSnowCover) {
    for (let x = woodX + q(4); x <= woodX + q(10); x++) put(x, sillY - q(9) - (x % 3 === 0 ? 1 : 0), PAL.snow)
  }

  // Stone foundation.
  for (let y = sillY; y <= floor + q(1); y++) {
    for (let x = wallL - q(1); x <= wallR + q(1); x++) {
      const course = Math.floor((y - sillY) / q(2))
      const isSeam = (y - sillY) % q(2) === q(2) - 1 || (x + course * q(2)) % q(5) === 0
      put(x, y, isSeam ? MORTAR : STONES[(x * 7 + course * 3) % STONES.length]!)
    }
  }

  // Log walls: each log a lit top, wood, and a dark seam, with notched ends at the corners.
  const logH = q(3)
  for (let y = wallTop; y < sillY; y++) {
    const log = Math.floor((y - wallTop) / logH)
    const r = (y - wallTop) % logH
    const reach = log % 2 === 0 ? q(3) : q(1)
    for (let x = wallL - reach; x <= wallR + reach; x++) {
      const isEnd = x < wallL + q(2) || x > wallR - q(2)
      let c: number
      if (r === logH - 1) c = PAL.logDark
      else if (isEnd) c = r === 0 ? light(PAL.logEnd, 0.15) : PAL.logEnd
      else c = r === 0 ? light(PAL.log, 0.12) : rand() < 0.06 ? dark(PAL.log, 0.18) : PAL.log
      put(x, y, c)
    }
  }

  // Windows: a frame, four panes, curtains, a sill; a box of flowers under them in the warm
  // seasons and snow on the sill in winter. Glass pixels are kept for the lamp's flicker.
  const glass: number[] = []
  const winW = q(10)
  const winH = q(8)
  const winTop = wallTop + q(5)
  const frame = dark(PAL.log, 0.5)
  const curtain = 0xff8fae
  const flowers: Record<Season, readonly number[]> = {
    winter: [],
    spring: [0xff8fd1, 0xffd166, 0xffffff],
    summer: [0xff5f6d, 0xffd23a, 0x8fd0ff],
    autumn: [0xe8833a, 0xd9534f, 0xe3b34c],
  }
  const windows: { x: number; y: number }[] = []
  for (const wcx of [mid - q(13), mid + q(13)]) {
    const x0 = wcx - winW / 2
    windows.push({ x: x0, y: winTop })
    for (let y = winTop - 1; y <= winTop + winH; y++) {
      for (let x = x0 - 1; x <= x0 + winW; x++) {
        const isFrame = y === winTop - 1 || y === winTop + winH || x === x0 - 1 || x === x0 + winW
        const isBar = x === x0 + winW / 2 || y === winTop + winH / 2
        if (isFrame || isBar) {
          put(x, y, isFrame ? frame : PAL.mullion)
          continue
        }
        const t = (y - winTop) / winH
        const isCurtain = x < x0 + q(2) || x >= x0 + winW - q(2)
        let c: number
        if (isCurtain) c = (x + y) % 3 === 0 ? dark(curtain, 0.2) : curtain
        else if (PAL.isDay) c = (x - x0) - (y - winTop) === q(2) || (x - x0) - (y - winTop) === q(2) + 1 ? light(PAL.window[0]!, 0.5) : mix(PAL.skyLow, PAL.skyTop, t * 0.5)
        else {
          c = mix(PAL.window[2]!, PAL.window[1]!, t)
          glass.push(at(x, y))
        }
        put(x, y, c)
      }
    }
    // The sill, then snow on it or a flower box under it.
    for (let x = x0 - 2; x <= x0 + winW + 1; x++) put(x, winTop + winH + 1, light(frame, 0.2))
    if (isSnowCover) {
      for (let x = x0 - 2; x <= x0 + winW + 1; x++) put(x, winTop + winH, rand() < 0.3 ? PAL.snowShade : PAL.snow)
    } else {
      const ink = flowers[season]
      for (let y = winTop + winH + 2; y <= winTop + winH + 3; y++) {
        for (let x = x0 - 1; x <= x0 + winW; x++) put(x, y, y === winTop + winH + 2 ? 0x8a5a32 : 0x6a4426)
      }
      for (let x = x0 - 1; x <= x0 + winW; x++) {
        put(x, winTop + winH + 1, rand() < 0.5 ? 0x3f8a3a : 0x5fa04a)
        if (rand() < 0.55) put(x, winTop + winH, ink[Math.floor(rand() * ink.length)]!)
      }
    }
  }

  // The door: planks, a frame, a knob, and a stone step. A wreath in winter.
  const doorW = q(8)
  const doorTop = sillY - q(14)
  const doorL = mid - doorW / 2
  for (let y = doorTop - 1; y < sillY; y++) {
    for (let x = doorL - 1; x <= doorL + doorW; x++) {
      const isFrame = y === doorTop - 1 || x === doorL - 1 || x === doorL + doorW
      put(x, y, isFrame ? frame : (x - doorL) % q(3) === q(3) - 1 ? dark(PAL.door, 0.35) : y === doorTop + q(3) || y === sillY - q(4) ? dark(PAL.door, 0.2) : PAL.door)
    }
  }
  put(doorL + doorW - q(2), doorTop + q(8), PAL.knob)
  put(doorL + doorW - q(2), doorTop + q(8) + 1, dark(PAL.knob, 0.4))
  for (let y = sillY; y <= floor + q(1); y++) {
    for (let x = doorL - q(2); x < doorL + doorW + q(2); x++) put(x, y, y === sillY ? light(STONES[0]!, 0.25) : STONES[0]!)
  }
  if (isWinter) {
    const wy = doorTop + q(4)
    const wr = q(2.6)
    for (let y = Math.floor(wy - wr - 1); y <= Math.ceil(wy + wr + 1); y++) {
      for (let x = Math.floor(mid - wr - 1); x <= Math.ceil(mid + wr + 1); x++) {
        const d = Math.hypot(x - mid + 0.5, y - wy)
        if (Math.abs(d - wr) < 0.9) put(x, y, rand() < 0.15 ? 0xff5f6d : (x + y) % 2 ? 0x2f6a3a : 0x3f8a48)
      }
    }
    put(mid - 1, Math.round(wy + wr), 0xff5f6d)
    put(mid, Math.round(wy + wr), 0xff5f6d)
    put(mid - 1, Math.round(wy + wr) + 1, 0xd9434f)
    put(mid, Math.round(wy + wr) + 1, 0xd9434f)
  }
  // A lantern on a bracket beside the door.
  const lantern = { x: doorL - q(5), y: doorTop + q(3) }
  put(lantern.x, lantern.y - 1, frame)
  put(lantern.x + 1, lantern.y - 1, frame)
  for (let y = lantern.y; y < lantern.y + q(3); y++) {
    for (let x = lantern.x; x < lantern.x + q(2); x++) {
      put(x, y, y === lantern.y ? frame : PAL.isDay ? 0xb8c0c8 : PAL.window[0]!)
      if (!PAL.isDay && y !== lantern.y && isIn(x, y)) glowing[at(x, y)] = 1
    }
  }

  // The roof: a gable of shingle courses, edged with a dark fascia, and a round attic window.
  const apexY = wallTop - q(20)
  const eaveHalf = q(26)
  const roofHalf = (y: number) => q(1) + ((y - apexY) / (wallTop - 1 - apexY)) * (eaveHalf - q(1))
  for (let y = apexY; y < wallTop; y++) {
    const half = roofHalf(y)
    const fromEave = wallTop - 1 - y
    const course = Math.floor(fromEave / q(3))
    for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half); x++) {
      const dx = x - mid
      let c = dx > 0 ? SHINGLE_SHADE : SHINGLE
      if (fromEave % q(3) === q(3) - 1 || (x + course * q(2)) % q(5) === 0) c = dark(c, 0.3)
      if (Math.abs(dx) > half - 1.2 || y === wallTop - 1) c = dark(PAL.trim, 0.1)
      put(x, y, c)
    }
  }
  const atticY = apexY + q(10)
  const atticR = q(2.6)
  for (let y = Math.floor(atticY - atticR - 1); y <= Math.ceil(atticY + atticR + 1); y++) {
    for (let x = Math.floor(mid - atticR - 1); x <= Math.ceil(mid + atticR + 1); x++) {
      const d = Math.hypot(x - mid + 0.5, y - atticY)
      if (d <= atticR - 0.6) {
        const isBar = x === mid || x === mid - 1 ? false : y === Math.round(atticY)
        const c = isBar ? PAL.mullion : PAL.isDay ? mix(PAL.skyLow, PAL.skyTop, 0.3) : PAL.window[0]!
        put(x, y, c)
        if (!PAL.isDay && !isBar) glass.push(at(x, y))
      } else if (d <= atticR + 0.6) put(x, y, frame)
    }
  }

  // A stone chimney on the right slope, with a cap.
  const chimL = mid + q(9)
  const chimW = q(7)
  const chimTop = apexY - q(5)
  const chimBottom = Math.round(apexY + ((chimL + chimW - mid - q(1)) / (eaveHalf - q(1))) * (wallTop - 1 - apexY)) - 1
  for (let y = chimTop; y <= chimBottom; y++) {
    const course = Math.floor((y - chimTop) / q(2))
    for (let x = chimL; x < chimL + chimW; x++) {
      const isSeam = (y - chimTop) % q(2) === q(2) - 1 || (x - chimL + (course % 2) * q(2)) % q(4) === 0
      const c = isSeam ? MORTAR : STONES[(x * 5 + course * 3) % STONES.length]!
      put(x, y, x === chimL + chimW - 1 ? dark(c, 0.2) : c)
    }
  }
  for (let x = chimL - 1; x <= chimL + chimW; x++) {
    put(x, chimTop, dark(STONES[1]!, 0.15))
    put(x, chimTop + 1, dark(STONES[1]!, 0.3))
  }
  const chimney = { x: chimL + chimW / 2 - S, y: chimTop }

  // Snow down the roof with a ragged lower edge, on the chimney cap, and icicles.
  if (isSnowCover || cond.precip === 'freezing') {
    for (let y = apexY - 1; y < wallTop; y++) {
      const half = roofHalf(Math.max(apexY, y)) + 1
      for (let x = Math.ceil(mid - half); x <= Math.floor(mid + half); x++) {
        const edge = wallTop - q(5) + Math.round(Math.sin(x * 0.7) * 1.5 + Math.sin(x * 0.23) * 1.5)
        if (y > edge) continue
        if (x >= chimL - 1 && x <= chimL + chimW && y >= chimTop + 2 && y <= chimBottom) continue
        if (Math.hypot(x - mid + 0.5, y - atticY) <= atticR + 0.6) continue
        put(x, y, x - mid > 0 && rand() < 0.5 ? PAL.snowShade : y === edge ? PAL.snowShade : PAL.snow)
      }
    }
    for (let x = chimL - 1; x <= chimL + chimW; x++) {
      put(x, chimTop - 1, PAL.snow)
      if (rand() < 0.5) put(x, chimTop - 2, PAL.snow)
    }
    for (let x = Math.round(mid - eaveHalf) + 1; x < mid + eaveHalf; x += 2 + Math.floor(rand() * 3)) {
      const len = 1 + Math.floor(rand() * q(3))
      for (let k = 0; k < len; k++) put(x, wallTop + k, mix(PAL.icicle, PAL.log, k / (len + 2)))
    }
  }

  // Beside the cabin: a snowman in a pink scarf, or the season's stand-in.
  // `sx` is the left edge of its middle old pixel, `smid` its true middle.
  const sx = mid + q(32)
  const smid = sx + (S - 1) / 2
  const sg = ground(sx)
  if (season === 'winter') {
    const ball = (y0: number, r: number) => {
      for (let y = Math.floor(y0 - r); y <= Math.ceil(y0 + r); y++) {
        for (let x = Math.floor(smid - r); x <= Math.ceil(smid + r); x++) {
          const d = Math.hypot(x - smid, y - y0)
          if (d <= r) put(x, y, x - smid > r * 0.3 && y - y0 > -r * 0.2 ? PAL.snowShade : PAL.snow)
        }
      }
    }
    ball(sg - 2 * S, 2.6 * S)
    ball(sg - 6 * S, 1.9 * S)
    ball(sg - 9 * S, 1.5 * S)
    put(Math.round(smid - S), sg - 9 * S, PAL.coal)
    put(Math.round(smid + S), sg - 9 * S, PAL.coal)
    // A carrot nose, tapering.
    for (let k = 0; k < 2 * S; k++) put(Math.round(smid) + 1 + k, sg - 8 * S, k < S ? PAL.carrot : mix(PAL.carrot, 0xffd0a0, 0.3))
    for (let x = sx - 2 * S; x < sx + 3 * S; x++) for (let y = sg - 7 * S; y < sg - 6 * S; y++) put(x, y, PAL.scarf)
    for (let y = sg - 6 * S; y < sg - 4 * S - 1; y++) put(sx - 2 * S, y, mix(PAL.scarf, 0x000000, 0.15))
    put(Math.round(smid), sg - 5 * S, PAL.coal)
    put(Math.round(smid), sg - 3 * S, PAL.coal)
  } else if (season === 'spring') {
    // A patch of tulips on thin stems.
    const heads = [0xff6f9a, 0xffd166, 0xffffff, 0xff8fd1, 0xd9534f]
    for (let k = -3; k <= 3; k++) {
      const x = sx + k * S
      const stem = x + Math.floor(S / 2)
      const g = ground(x)
      const tall = (2 + ((k * 7 + 9) % 3)) * S
      for (let y = g - tall; y < g; y++) put(stem, y, 0x3f8a3a)
      if (k % 2 === 0) put(stem + (k < 0 ? -1 : 1), g - S, 0x5fa04a)
      const head = heads[(k + 3) % heads.length]!
      blk(x, g - tall - S, head)
      put(x, g - tall - S - 1, mix(head, 0xffffff, 0.25))
      if (S > 1) put(x + S - 1, g - tall - S - 1, mix(head, 0xffffff, 0.25))
    }
  } else if (season === 'summer') {
    // A sunflower taller than the door.
    const stem = Math.round(smid)
    for (let y = sg - 9 * S; y < sg; y++) put(stem, y, 0x3f8a3a)
    for (let k = 1; k <= 2 * S; k++) {
      put(stem - k, sg - 4 * S - Math.floor(k / 2), 0x5fa04a)
      put(stem + k, sg - 6 * S - Math.floor(k / 2), 0x5fa04a)
    }
    const hy = sg - 11 * S
    for (let y = hy - 3 * S - 1; y <= hy + 3 * S + 1; y++) {
      for (let x = Math.floor(smid - 3 * S - 1); x <= Math.ceil(smid + 3 * S + 1); x++) {
        const d = Math.hypot(x - smid, y - hy)
        if (d <= 1.3 * S) put(x, y, (x + y) % 2 ? 0x5a3418 : 0x3d2414)
        else if (d <= 3.1 * S) put(x, y, d > 2.6 * S && rand() < 0.4 ? 0xe9a62a : 0xffd23a)
      }
    }
  } else {
    // Jack-o'-lanterns, one big and one small, lit from inside.
    const pumpkin = (pcx: number, rx: number, ry: number, isCarved: boolean) => {
      const g = ground(Math.round(pcx))
      const py = g - ry
      for (let y = Math.floor(py - ry) - 1; y <= Math.ceil(py + ry); y++) {
        for (let x = Math.floor(pcx - rx) - 1; x <= Math.ceil(pcx + rx) + 1; x++) {
          const d = Math.hypot((x - pcx) / rx, (y - py) / ry)
          // A dark rim, so the pumpkin stands out from the leaves.
          if (d > 1 && d <= 1 + 1.1 / Math.min(rx, ry)) put(x, y, 0x5a2410)
          if (d > 1) continue
          const isRib = Math.abs(Math.abs(x - pcx) - rx / 2) < 0.5
          put(x, y, isRib ? 0xc45a1c : x - pcx > rx * 0.4 ? 0xd06420 : 0xf08a2c)
        }
      }
      for (let k = 1; k <= S; k++) put(Math.round(pcx), Math.floor(py - ry) - k, 0x4a6a2a)
      if (!isCarved) return
      const lit = 0xffd23a
      const fx = Math.round(pcx)
      const fy = Math.round(py)
      // Triangle eyes and a toothy grin.
      for (const ex of [fx - 2 * S, fx + S]) {
        put(ex, fy - S, lit)
        if (S > 1) {
          put(ex + 1, fy - S, lit)
          put(ex, fy - S - 1, lit)
        }
      }
      for (let x = fx - 2 * S; x <= fx + 2 * S; x++) {
        put(x, fy + S, Math.abs(x - fx) % (2 * S) === S ? 0xd06420 : lit)
        if (S > 1 && Math.abs(x - fx) < 2 * S - 1) put(x, fy + S - 1, x % 3 === 0 ? lit : 0xd06420)
      }
    }
    pumpkin(smid, 3.4 * S, 2.6 * S, true)
    pumpkin(smid + 5 * S, 1.8 * S, 1.5 * S, false)
  }

  // The title, as big as fits between the snowman and the moon.
  const skyBottom = gy0 - 6 * S
  const regionX0 = sx + 7 * S
  const regionX1 = mx - 8 * S
  const chars = title.toUpperCase().split('')
  const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  // Room above the letters for snow, below for icicles and the lights.
  const roomY = skyBottom - 3 * S - 6 * S
  let f = 0
  for (let k = 1; k <= 6 * S; k++) if (7 * k <= roomY && widthAt(k) <= regionX1 - regionX0) f = k
  let titleX0 = 0
  let titleX1 = 0
  const bulbs: Bulb[] = []
  if (f > 0) {
    titleX0 = regionX0 + Math.floor((regionX1 - regionX0 - widthAt(f)) / 2)
    titleX1 = titleX0 + widthAt(f) - 1
    const ty = 3 * S + Math.max(0, Math.floor((roomY - 7 * f) / 2))
    let x = titleX0
    for (const ch of chars) {
      const g = glyph(ch)
      for (let gy = 0; gy < 7; gy++) {
        for (let gx = 0; gx < g[0]!.length; gx++) {
          if (g[gy]![gx] !== '#') continue
          for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) {
            const px = x + gx * f + xx
            const py = ty + gy * f + yy
            if (isIn(px, py)) letter[at(px, py)] = 1
          }
        }
      }
      x += g[0]!.length * f + f
    }
    // Shadow, then the letters in a warm gradient with a lit top edge, then what sits on
    // them and hangs under.
    const shadow = Math.max(1, Math.floor(f / 2))
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (letter[at(x, y)] && isIn(x + shadow, y + shadow) && !letter[at(x + shadow, y + shadow)]) put(x + shadow, y + shadow, PAL.letterShadow)
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!letter[at(x, y)]) continue
      let c = mix(PAL.letterTop, PAL.letterLow, (y - ty) / (7 * f))
      if (S > 1 && (!letter[at(x - 1, y)] || (y > 0 && !letter[at(x, y - 1)]))) c = mix(c, 0xffffff, 0.25)
      put(x, y, c)
    }
    for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) {
      if (!PAL.hasCap || !letter[at(x, y)] || letter[at(x, y - 1)]) continue
      put(x, y - 1, rand() < 0.2 ? PAL.capShade : PAL.cap)
      if (f >= 2 && y >= 2 && rand() < 0.45) put(x, y - 2, PAL.cap)
      if (f >= 4 && y >= 3 && rand() < 0.15) put(x, y - 3, PAL.capShade)
    }
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) {
      if (!PAL.hasIcicles || !letter[at(x, y)] || letter[at(x, y + 1)] || rand() > 0.1) continue
      const len = 1 + Math.floor(rand() * Math.max(1, f * 0.8))
      for (let k = 1; k <= len; k++) put(x, y + k, mix(PAL.icicle, PAL.skyLow, (k - 1) / (len + 1)))
    }

    // Fairy lights in swags under the title.
    const wy = ty + 7 * f + 2 * S + shadow
    const x0 = titleX0 - 2 * S
    const x1 = titleX1 + 2 * S
    const swags = Math.max(1, Math.round((x1 - x0) / (18 * S)))
    const sag = (f >= 3 * S ? 4 : f >= 2 * S ? 3 : 2) * S
    const size = f >= 3 * S ? 3 : 2
    const spacing = size === 3 ? 9 : 6
    const swagW = (x1 - x0) / swags
    let i = 0
    for (let x = x0; x <= x1; x++) {
      const t = ((x - x0) % swagW) / swagW
      const y = wy + Math.round(sag * 4 * t * (1 - t))
      put(x, y, PAL.wire)
      if ((x - x0) % spacing === 1) {
        bulbs.push({ x, y: y + 1, size, color: PAL.bulbs[i % PAL.bulbs.length]! })
        i++
      }
    }
  }

  const flakes: Flake[] = []
  const flakeCount = Math.floor((columns * rows * 2) / speckDensity(drift, cond.intensity))
  for (let k = 0; k < flakeCount; k++) flakes.push(newSpeck(drift, PAL.speck, rand, columns, 0, rows * 2, true))

  // Hail lies in white pellets on the ground; sleet leaves gray slush.
  if (cond.precip === 'hail' || cond.precip === 'sleet') {
    for (let x = 0; x < w; x++) {
      for (let y = ground(x); y < Math.min(h, ground(x) + 3 * S); y++) {
        if (rand() < (cond.precip === 'hail' ? 0.35 : 0.5)) put(x, y, cond.precip === 'hail' ? 0xf6f9fc : mix(base[at(x, y)]!, 0xb8c2cc, 0.6))
      }
    }
  }

  // Open sky is whatever still has the plain gradient; clouds draw only there.
  const sky = new Uint8Array(w * h)
  for (let y = 0; y < gy0; y++) {
    const c = skyAt(y)
    for (let x = 0; x < w; x++) if (base[at(x, y)] === c) sky[at(x, y)] = 1
  }
  // Clouds as the weather has them: none when clear, a few big billows when partly cloudy,
  // scud under the deck when overcast, long thin streaks when it's windy.
  const isWindy = cond.wind === 'windy'
  const clouds =
    PAL.cloudAmt > 0
      ? makeClouds(
          rand,
          Math.max(3, Math.round((columns / 24) * (cond.cloud === 'overcast' ? 2 : 1.2) * (isWindy ? 1.5 : 1))),
          w,
          cond.cloud === 'overcast' ? Math.round(gy0 * 0.35) : 9 * S,
          Math.round(gy0 * (cond.cloud === 'overcast' ? 0.55 : 0.5)),
          (isWindy ? 16 : 10) * S,
          (isWindy ? 36 : cond.cloud === 'overcast' ? 20 : 26) * S,
          S,
          isWindy ? 0.25 : cond.cloud === 'overcast' ? 0.45 : 1.1,
          isWindy ? 8 : 1,
        )
      : []
  const gusts = isWindy || cond.isBlowing ? makeGusts(Math.round(columns / 8), rand, w, S, gy0, S) : cond.wind === 'breezy' ? makeGusts(Math.round(columns / 18), rand, w, S, gy0, S) : []

  // Night, dusk and gloom darken everything outdoors; the sky, the moon, lit windows, the
  // lantern and the title keep their colors. Then the lamplight goes down on top.
  for (const i of glass) glowing[i] = 1
  applyLighting(base, lighting, i => sky[i] === 1 || letter[i] === 1 || glowing[i] === 1)

  // Lamplight spilling from the windows onto the ground at night.
  if (!PAL.isDay) {
    for (const win of windows) {
      const wcx = win.x + winW / 2
      for (let y = floor - q(1); y < Math.min(h, floor + q(9)); y++) {
        for (let x = Math.round(wcx - q(10)); x <= wcx + q(10); x++) {
          if (!isIn(x, y) || y < ground(x)) continue
          const d = Math.hypot(x - wcx, (y - floor) * 1.6)
          if (d < q(9)) put(x, y, mix(base[at(x, y)]!, PAL.lamp, 0.3 * (1 - d / q(9))))
        }
      }
    }
  }


  return {
    columns,
    rows,
    S,
    w,
    h,
    pal: PAL,
    drift,
    base,
    letter,
    sky,
    clouds,
    hasTitle: f > 0,
    titleX0,
    titleX1,
    stars,
    flakes,
    puffs: [],
    bulbs,
    windows,
    glass,
    lantern,
    chimney,
    skyBottom,
    meteor: undefined,
    flash: 0,
    lightning: cond.lightning,
    push: windPush(cond.wind),
    lighting,
    cond,
    bolt: [],
    storm,
    funnel,
    gusts,
    tick: 0,
  }
}

export const stepCard = (c: Card, rand: () => number = Math.random) => {
  c.tick++
  const S = c.S
  for (let i = 0; i < c.flakes.length; i++) {
    if (!moveSpeck(c.drift, c.flakes[i]!, c.tick, c.columns, 0, c.rows * 2 - 2, c.push)) {
      c.flakes[i] = newSpeck(c.drift, c.pal.speck, rand, c.columns, 0, c.rows * 2 - 2, false)
    }
  }
  for (const p of c.puffs) {
    p.y -= 0.14 * S
    // Smoke leans with the wind.
    p.x += (0.07 + Math.sin((c.tick + p.life) * 0.15) * 0.08 + c.push * 0.9) * S
    p.age++
  }
  moveClouds(c.clouds, c.w)
  c.puffs = c.puffs.filter(p => p.age < p.life && p.y > -1)
  if (c.pal.hasSmoke && c.tick % 4 === 0) {
    c.puffs.push({ x: c.chimney.x + S + (rand() - 0.5) * S, y: c.chimney.y - 2 * S, age: 0, life: 32 + Math.floor(rand() * 16) })
  }

  if (c.flash > 0) c.flash--
  else if (c.lightning !== 'none' && rand() < (c.lightning === 'near' ? 0.006 : 0.005)) strikeCard(c, rand)
  moveGusts(c.gusts, c.w)

  if (c.meteor) {
    c.meteor.x -= 1.7
    c.meteor.y += 0.55
    c.meteor.age++
    if (c.meteor.age > 18) c.meteor = undefined
  } else if (!c.pal.isDay && rand() < 0.005) {
    c.meteor = { x: c.columns * (0.3 + rand() * 0.7), y: rand() * 4, age: 0 }
  }
}

/** A flash of lightning, with its bolt: overhead, from the top down; distant, inside the thunderhead. */
export const strikeCard = (c: Card, rand: () => number = Math.random) => {
  const isOpen = (x: number, y: number) => x >= 0 && x < c.w && y >= 0 && y < c.skyBottom + 6 * c.S && !c.letter[y * c.w + x]
  if (c.lightning === 'distant' && c.storm) {
    c.bolt = makeBolt(c.w, c.storm.x + Math.round((rand() - 0.5) * 8 * c.S), c.storm.top, c.storm.bottom, c.S, rand, isOpen)
    c.flash = 2
  } else {
    c.bolt = makeBolt(c.w, Math.floor(rand() * c.w), 0, Math.round((c.skyBottom + 6 * c.S) * (0.7 + rand() * 0.3)), c.S, rand, isOpen)
    c.flash = 4
  }
}

export const paintCard = (c: Card, rand: () => number = Math.random): Uint32Array => {
  const { w, h, S } = c
  const PAL = c.pal
  const px = c.base.slice()
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  // Colors painted after the card was built take the same darkening the land did.
  const lit = (color: number) => c.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), color)

  paintClouds(px, c.sky, w, c.clouds, PAL.cloud, PAL.cloudShade, mix, S)

  for (const s of c.stars) {
    if (c.letter[at(s.x, s.y)] || !c.sky[at(s.x, s.y)]) continue
    const t = (Math.sin(c.tick * 0.05 + s.phase * 5) + 1) / 2
    px[at(s.x, s.y)] = mix(px[at(s.x, s.y)]!, PAL.star, 0.3 + t * 0.7)
  }

  if (c.meteor) {
    const m = c.meteor
    const fade = 1 - m.age / 19
    for (let k = 0; k < 7 * S; k++) {
      const x = Math.round((m.x + (k / S) * 1.7) * S)
      const y = Math.round((m.y - (k / S) * 0.55) * S)
      if (!isIn(x, y) || y >= c.skyBottom || c.letter[at(x, y)]) continue
      px[at(x, y)] = mix(px[at(x, y)]!, 0xffffff, fade * (1 - k / (7 * S)))
    }
  }

  // A shine that sweeps across the letters every so often.
  if (c.hasTitle) {
    const period = 110
    const t = c.tick % period
    const sweep = c.titleX0 - 10 * S + (t / 30) * (c.titleX1 - c.titleX0 + 20 * S)
    if (t < 30) {
      for (let y = 0; y < h; y++) for (let x = c.titleX0; x <= c.titleX1; x++) {
        if (!c.letter[at(x, y)]) continue
        const d = Math.abs(x + y * 0.6 - sweep)
        if (d < 2.5 * S) px[at(x, y)] = mix(px[at(x, y)]!, 0xfff4e0, 0.6 * (1 - d / (2.5 * S)))
      }
    }
  }

  // Fairy lights: a slow chase, each bulb dark one beat in five.
  for (let i = 0; i < c.bulbs.length; i++) {
    const b = c.bulbs[i]!
    if (!isIn(b.x, b.y)) continue
    const isOn = (Math.floor(c.tick / 3) + i) % 5 !== 0
    const color = isOn ? b.color : mix(b.color, PAL.skyTop, 0.65)
    if (isOn && !PAL.isDay) {
      for (let dy = -S; dy < b.size + S; dy++) for (let dx = -S; dx < b.size + S; dx++) {
        const x = b.x + dx
        const y = b.y + dy
        if (isIn(x, y) && !c.letter[at(x, y)]) px[at(x, y)] = mix(px[at(x, y)]!, b.color, 0.2)
      }
    }
    for (let dy = 0; dy < b.size; dy++) for (let dx = 0; dx < b.size; dx++) {
      // Round the corners of the bigger bulbs.
      if (b.size >= 3 && (dx === 0 || dx === b.size - 1) && (dy === 0 || dy === b.size - 1)) continue
      if (isIn(b.x + dx, b.y + dy)) px[at(b.x + dx, b.y + dy)] = color
    }
  }

  for (const p of c.puffs) {
    const x = Math.round(p.x)
    const y = Math.round(p.y)
    const a = 0.6 * (1 - p.age / p.life)
    for (const [dx, dy, k] of [[0, 0, 1], [1, 0, 0.6], [0, 1, 0.6], [1, 1, 0.4]] as const) {
      if (dx + dy > 0 && p.age > p.life * 0.6) continue
      if (isIn(x + dx, y + dy)) px[at(x + dx, y + dy)] = mix(px[at(x + dx, y + dy)]!, PAL.smoke, a * k)
    }
  }

  // The lamps inside flicker a little, and so does the lantern by the door.
  if (!PAL.isDay) {
    const glow = PAL.window[Math.floor(rand() * PAL.window.length)]!
    for (const i of c.glass) px[i] = mix(px[i]!, glow, 0.35)
    const l = c.lantern
    const flame = PAL.window[Math.floor(rand() * PAL.window.length)]!
    for (let y = l.y - 2 * S; y < l.y + 4 * S; y++) {
      for (let x = l.x - 2 * S; x < l.x + 3 * S; x++) {
        if (!isIn(x, y)) continue
        const d = Math.hypot(x - l.x - 0.5, y - l.y - S)
        if (d < 2.5 * S) px[at(x, y)] = mix(px[at(x, y)]!, flame, 0.25 * (1 - d / (2.5 * S)))
      }
    }
  }

  for (const f of c.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isIn(x, y)) continue
    if (c.drift === 'butterfly') {
      const color = f.isNear ? f.color : PAL.speckFar
      paintButterfly((bx, by, t) => {
        if (isIn(bx, by)) px[at(bx, by)] = mix(px[at(bx, by)]!, color, t)
      }, { ...f, x: f.x * S, y: f.y * S }, c.tick)
      continue
    }
    if (c.drift === 'snow' || c.drift === 'drift' || c.drift === 'ash' || (c.drift === 'mix' && f.isSnow)) {
      // Flakes: near ones a soft plus, far ones a point; in a strong wind, streaks.
      const color = c.drift === 'ash' ? lit(f.color) : f.color
      if (c.drift === 'drift' || c.push >= 0.7) {
        const len = f.isNear ? 3 * S : 2 * S
        for (let k = 0; k < len; k++) if (isIn(x - k, y)) px[at(x - k, y)] = mix(px[at(x - k, y)]!, color, (f.isNear ? 0.9 : 0.55) * (1 - k / len))
        continue
      }
      if (!f.isNear) {
        px[at(x, y)] = mix(px[at(x, y)]!, PAL.speckFar, 0.85)
        continue
      }
      px[at(x, y)] = color
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        if (isIn(x + dx, y + dy)) px[at(x + dx, y + dy)] = mix(px[at(x + dx, y + dy)]!, color, c.cond.intensity === 'heavy' ? 0.75 : 0.45)
      }
      continue
    }
    if (c.drift === 'sleet' || c.drift === 'hail' || c.drift === 'dust') {
      const size = c.drift === 'hail' ? (f.isNear ? 3 : 2) : c.drift === 'sleet' && f.isNear ? 2 : 1
      const color = c.drift === 'dust' ? lit(f.color) : f.color
      for (let dy = 0; dy < size; dy++) for (let dx = 0; dx < size; dx++) {
        if (isIn(x + dx, y + dy)) px[at(x + dx, y + dy)] = f.isNear ? color : mix(px[at(x + dx, y + dy)]!, PAL.speckFar, 0.8)
      }
      if (c.drift !== 'dust' && isIn(x, y - 1)) px[at(x, y - 1)] = mix(px[at(x, y - 1)]!, color, 0.3)
      continue
    }
    if (isFast(c.drift) || (c.drift === 'mix' && !f.isSnow)) {
      const len = c.drift === 'drizzle' ? 1 : (f.isNear ? 3 : 2) * S * (c.cond.intensity === 'heavy' ? 2 : 1)
      for (let k = 0; k < len; k++) {
        const rx = x + Math.round((k / S) * (0.18 - c.push * 1.2) * S)
        const ry = y - k
        if (isIn(rx, ry)) px[at(rx, ry)] = mix(px[at(rx, ry)]!, f.isNear ? f.color : PAL.speckFar, (f.isNear ? 0.75 : 0.5) * (1 - k / len))
      }
      continue
    }
    const glow = speckGlow(c.drift, f, c.tick)
    if (glow <= 0) continue
    if (c.drift === 'firefly') {
      if (f.isNear) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          if (isIn(x + dx, y + dy)) px[at(x + dx, y + dy)] = mix(px[at(x + dx, y + dy)]!, f.color, 0.3 * glow)
        }
      }
      px[at(x, y)] = mix(px[at(x, y)]!, f.isNear ? f.color : PAL.speckFar, glow)
      continue
    }
    const color = c.drift === 'mix' ? f.color : lit(f.color)
    px[at(x, y)] = f.isNear ? color : mix(px[at(x, y)]!, PAL.speckFar, 0.85)
    if (f.isNear && (c.drift === 'petal' || c.drift === 'leaf') && isIn(x + 1, y)) px[at(x + 1, y)] = mix(px[at(x + 1, y)]!, color, 0.7)
  }

  // A downpour sweeps sheets of rain across the card.
  if (c.cond.intensity === 'heavy' && (isRainy(c.cond) || c.cond.precip === 'snow')) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (c.letter[at(x, y)]) continue
        const band = Math.sin((x + y * 0.3 - c.tick * 0.8 * S) / (7 * S))
        if (band > 0.55) px[at(x, y)] = mix(px[at(x, y)]!, PAL.speckFar, (band - 0.55) * 0.5)
      }
    }
  }

  // Fog and haze over everything near (the distance was fogged when the card was built);
  // mist only as a low band along the ground; lightning lights it all for a moment.
  const isMist = c.cond.haze === 'mist'
  const isFar = c.lightning === 'distant'
  const flash = c.flash <= 0 ? 0 : isFar ? 0.12 : c.flash >= 3 ? 0.3 : 0.14
  if (flash > 0 || PAL.fogAmt > 0) {
    const ground = c.skyBottom + 6 * S
    for (let y = 0; y < h; y++) {
      const fog = isMist ? PAL.fogAmt * 3.2 * Math.max(0, 1 - Math.abs(y - ground) / (6 * S)) : PAL.fogAmt * 0.6
      for (let x = 0; x < w; x++) {
        const i = at(x, y)
        let color = px[i]!
        if (fog > 0 && !c.letter[i]) color = mix(color, PAL.fog, Math.min(0.9, fog))
        if (flash > 0 && (!isFar || c.sky[i])) color = mix(color, 0xe8ecff, flash)
        px[i] = color
      }
    }
  }
  const isOpen = (x: number, y: number) => isIn(x, y) && !c.letter[at(x, y)]
  if (c.flash > 0 && c.bolt.length) paintBolt(px, w, c.bolt, c.flash >= 2 ? 1 : 0.55)
  if (c.funnel) paintDebris(px, w, c.funnel.x, c.funnel.y, S, c.tick, isOpen)
  if (c.gusts.length) paintGusts(px, w, c.gusts, PAL.isDay ? 0xffffff : 0x9aa4b8, isOpen)
  return px
}

/** The card's frame as a Raster's `cells`, at whatever scale it was made. */
export const cardCells = (c: Card, px: Uint32Array): string =>
  c.S === 2 ? toCellsFine(c.columns, c.rows, px) : toCells(c.columns, c.rows, px)
