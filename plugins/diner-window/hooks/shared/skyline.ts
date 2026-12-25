// A city skyline: out a high-rise window above the prompt, or as a full-width panorama
// with the title across the sky for the welcome card. The city (cities/) says what stands
// where; this draws it in the season, at the hour and in the weather.
//
// Far buildings, then the water, then the city's ordinary towers and its landmarks, near
// rooftops and the elevated train; at night windows light up, beacons blink and the wheel
// on the pier turns in color. The pixel grid is `columns * S` by `rows * 2 * S`.
//
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { City, Part } from './city'
import { applyLighting, atmosphere, CLEAR, mixColor, windPush } from './conditions'
import type { Conditions, Lighting, SkyPalette } from './conditions'
import { glyph } from './font'
import { mix, rng, SCALE, toCellsFine } from './pixels'
import { driftFor, makeClouds, moveClouds, moveSpeck, newSpeck, paintClouds, paintSpeck, speckDensity } from './season'
import type { Cloud, Drift, Season, Speck } from './season'
import {
  amountOf,
  drawCloudDeck,
  drawIcicles,
  drawPile,
  drawThunderhead,
  funnelColor,
  isRainy,
  isSnowy,
  makeBolt,
  makeDrops,
  makeGusts,
  moveDrops,
  moveGusts,
  openAir,
  paintBolt,
  paintDebris,
  paintDrops,
  paintFunnel,
  paintGlaze,
  paintGusts,
  paintRipples,
} from './weather-fx'
import type { Bolt, Drop, Funnel, Gust } from './weather-fx'

type Palette = SkyPalette & {
  star: number
  starDim: number
  lakeDeep: number
  lakeShallow: number
  lakeGlint: number
  ice: number
  iceShade: number
}

const BASE: Palette = {
  skyTop: 0x7cb0e0,
  skyLow: 0xd8e6ee,
  moon: 0xfff8e0,
  moonShade: 0xfff0c0,
  moonHalo: 0xeef4fa,
  cloud: 0xffffff,
  cloudShade: 0xdce6f0,
  speck: [0xffffff],
  speckFar: 0xdfe6ee,
  isDay: true,
  showOrb: true,
  starAmt: 0,
  cloudAmt: 0,
  rain: 0xb8c8d8,
  fog: 0xc8ccd4,
  fogAmt: 0,
  star: 0xd8e0ff,
  starDim: 0x6f7aa8,
  lakeDeep: 0x3a78a8,
  lakeShallow: 0x6aa0c8,
  lakeGlint: 0xffffff,
  ice: 0xe8f0f6,
  iceShade: 0xb8cad8,
}

// Each season by daylight; night, dawn, dusk and the weather come from `atmosphere`.
const DAY: Record<Season, Palette> = {
  winter: { ...BASE, skyTop: 0x8ab4dc, skyLow: 0xdce8f2, lakeDeep: 0x4a6a86, lakeShallow: 0x7a98b0 },
  spring: { ...BASE, skyTop: 0x7cb0e0, skyLow: 0xd8e6ee, lakeDeep: 0x3a78a8, lakeShallow: 0x6aa0c8 },
  summer: { ...BASE, skyTop: 0x3a8ae0, skyLow: 0xa8d8ff, lakeDeep: 0x1f7ab8, lakeShallow: 0x3fb8d8 },
  autumn: { ...BASE, skyTop: 0x6a9ad0, skyLow: 0xe8dcc8, lakeDeep: 0x2e6a98, lakeShallow: 0x5a8ab0 },
}

const FRAME = 0x2a2e36
const FRAME_LIT = 0x4a505c
const LEDGE = 0x55555c
const LEDGE_TOP = 0x7a7a82
const BEACON = 0xff3a30
const WINDOW_WARM = [0xffd890, 0xffe8b0, 0xffc870] as const
const WINDOW_COOL = [0xd8e8ff, 0xc8dcf8] as const
const WHEEL_LIGHTS = [0xff5f6d, 0xffc94a, 0x6ee7a0, 0x6fb8ff, 0xff8fd1, 0xffffff] as const

/** A city skyline's state: its pixels, its masks (sky, water, solid, letters), its lit windows, its weather and its moving parts. */
export type Skyline = {
  S: number
  columns: number
  rows: number
  w: number
  h: number
  pal: Palette
  cond: Conditions
  lighting: Lighting
  base: Uint32Array
  /** 1 where the window's own steel is. */
  solid: Uint8Array
  sky: Uint8Array
  /** 1 on the title's letters (the card). */
  letter: Uint8Array
  hasTitle: boolean
  top: number
  bottom: number
  /** Window pixels that may light up at night. */
  windows: number[]
  beacons: number[]
  water: number[]
  wheel: { x: number; y: number; r: number } | undefined
  train: { x: number; dir: 1 | -1; y: number; x0: number; x1: number; wait: number } | undefined
  trainColors: { body: number; stripe: number }
  boats: { x: number; y: number; dir: 1 | -1 }[]
  lakeRows: ([number, number] | undefined)[]
  plane: { x: number; y: number } | undefined
  hasPlanes: boolean
  bursts: { x: number; y: number; age: number; color: number }[]
  fireworks: { x: number } | undefined
  stars: { x: number; y: number; phase: number }[]
  clouds: Cloud[]
  drift: Drift
  flakes: Speck[]
  push: number
  drops: Drop[]
  gusts: Gust[]
  flash: number
  bolt: Bolt
  storm: { x: number; top: number; bottom: number } | undefined
  /** A tornado, drawn each frame so it twists. */
  funnel: Funnel | undefined
  /** Neon: trim and sign pixels with their colors, screens, flying cars, searchlights. */
  neon: {
    glow: { i: number; color: number; flicker: boolean }[]
    screens: { x0: number; y0: number; x1: number; y1: number; c0: number; c1: number; phase: number }[]
    lanes: { y: number; cars: { x: number; speed: number }[] }[]
    lights: { x: number; y: number; phase: number }[]
  } | undefined
  /** Whether there's a window frame and a ledge (the view) or not (the card). */
  isFramed: boolean
  ledgeX: number
  tick: number
}

type Options = {
  /** The welcome card: no window frame, buildings a little lower, the title across the sky. */
  title?: string
  seed?: number
  S?: number
  /** The clock, for the day of the week (a city's fireworks night); the real one by default. */
  now?: () => number
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** The day of the week (0 is Sunday) at `d` in a time zone, or the machine's own without one. */
export const weekdayIn = (d: Date, timeZone?: string) => {
  if (!timeZone) return d.getDay()
  try {
    return WEEKDAYS.indexOf(new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(d))
  } catch {
    return d.getDay()
  }
}

/** The city's palette for the season, the hour and the weather, and the land's darkening. */
export const cityPalette = (city: City, season: Season, c: Conditions) => {
  const sky = city.sky
  const day = sky ? { ...DAY[season], skyTop: sky.dayTop, skyLow: sky.dayLow } : DAY[season]
  const result = atmosphere<Palette>(day, undefined, season, c, {
    // City nights glow orange-violet low in the sky, and the lake catches the city's light.
    skyLow: sky ? sky.nightLow : season === 'summer' ? 0x3a3a62 : 0x3a3050,
    lakeGlint: 0xffe0b0,
  })
  if (sky && c.phase === 'night') result.pal = { ...result.pal, skyTop: c.cloud === 'overcast' ? result.pal.skyTop : sky.nightTop }
  return result
}

/** A city's skyline at a size, season and conditions: the view (framed, with a ledge) or, with a title, the welcome card. */
export const makeSkyline = (city: City, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'day' }, opts: Options = {}): Skyline => {
  const S = opts.S ?? SCALE
  const isCard = opts.title !== undefined
  const { pal: PAL, lighting } = cityPalette(city, season, cond)
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng((opts.seed ?? 11) * 7919 + columns)
  // The stars and the lake's ice and wind change with the weather, the season and the hour,
  // so they draw from their own streams: the buildings, which come from `rand`, stay put
  // whatever the weather does.
  const starRand = rng((opts.seed ?? 11) * 7919 + columns + 1)
  const lakeRand = rng((opts.seed ?? 11) * 7919 + columns + 2)
  const base = new Uint32Array(w * h)
  const solid = new Uint8Array(w * h)
  const letter = new Uint8Array(w * h)
  const glowing = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => {
    if (isIn(x, y)) base[at(x, y)] = c
  }
  const top = isCard ? 0 : S
  const bottom = isCard ? h - 1 : h - 3 * S - 1
  const span = bottom - top
  // Buildings stand on a line just below the view; on the card they leave the sky for the title.
  const heightScale = isCard ? 0.62 : 1
  const yOf = (frac: number) => Math.round(bottom + 1 - frac * heightScale * span)
  const skyAt = (y: number) => mix(PAL.skyTop, PAL.skyLow, (y - top) / span)
  const snowCover = season === 'winter' || isSnowy(cond) || cond.precip === 'hail'
  const roofSnow = PAL.isDay ? 0xf4f8fc : 0xd8e2ee

  for (let y = 0; y < h; y++) {
    const c = skyAt(y)
    for (let x = 0; x < w; x++) base[at(x, y)] = c
  }

  // The sun or moon, high over the lake, clear of the pier.
  const mx = Math.floor(w * 0.75)
  const my = top + Math.round(span * 0.12)
  const r = 2.4 * S
  for (let y = top; y <= bottom && PAL.showOrb; y++) {
    for (let x = Math.max(0, mx - 9 * S); x < Math.min(w, mx + 9 * S); x++) {
      const d = Math.hypot(x - mx, y - my)
      if (d <= r) base[at(x, y)] = x - mx + (y - my) > 1.2 * S ? PAL.moonShade : PAL.moon
      else if (d <= r + 3 * S) base[at(x, y)] = mix(base[at(x, y)]!, PAL.moonHalo, 1 - (d - r) / (3 * S))
      else continue
      glowing[at(x, y)] = 1
    }
  }

  const stars: Skyline['stars'] = []
  const starCount = PAL.isDay ? 0 : Math.floor(((w * span * 0.45) / (45 * S * S)) * PAL.starAmt)
  for (let i = 0; i < starCount; i++) {
    const x = Math.floor(starRand() * w)
    const y = top + Math.floor(starRand() * span * 0.45)
    if (PAL.showOrb && Math.hypot(x - mx, y - my) < r + 4 * S) continue
    stars.push({ x, y, phase: starRand() * Math.PI * 2 })
  }

  // Before any building: an overcast deck, a thunderhead out over the lake, a funnel cloud.
  const open = new Uint8Array(w * h)
  for (let y = top; y <= bottom; y++) for (let x = 0; x < w; x++) if (base[at(x, y)] === skyAt(y)) open[at(x, y)] = 1
  if (cond.cloud === 'overcast') {
    drawCloudDeck(base, open, w, top, bottom, PAL.cloud, PAL.cloudShade, S, cond.lightning === 'near' || cond.isFunnel ? 0.5 : cond.precip !== 'none' ? 0.42 : 0.34)
  }
  const water = city.water
  const shoreX0 = water ? Math.round(water.from * w) : w
  const horizon = yOf(0.38)
  let storm: Skyline['storm']
  if (cond.lightning === 'distant') {
    const stx = Math.floor(w * 0.88)
    drawThunderhead(base, open, w, stx, top + Math.round(span * 0.06), horizon, PAL.isDay ? 0x5a6070 : 0x262a36, PAL.isDay ? 0xe8ecf2 : 0x4a5062, S)
    storm = { x: stx, top: top + Math.round(span * 0.2), bottom: horizon }
  }
  let funnel: Skyline['funnel']
  const beforeFunnel = cond.isFunnel ? base.slice() : undefined
  if (cond.isFunnel) {
    funnel = { x: Math.floor(w * 0.08), top, bottom: yOf(0.2), air: new Uint8Array(0) }
  }

  const windows: number[] = []
  const beacons: number[] = []
  const neon = city.neon
  const glow: NonNullable<Skyline['neon']>['glow'] = []
  const screens: NonNullable<Skyline['neon']>['screens'] = []
  const pickNeon = () => neon!.colors[Math.floor(rand() * neon!.colors.length)]!
  /** A holographic screen: drawn each frame, so here it's only placed. */
  const addScreen = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 - x0 < 2 || y1 - y0 < 2) return
    screens.push({ x0, y0, x1, y1, c0: pickNeon(), c1: pickNeon(), phase: rand() * 10 })
  }

  // A plain box of a building, with its windows and a roof (snowy when it has snowed).
  const box = (x0: number, x1: number, topY: number, color: number, style: 'grid' | 'bands' | 'ribs' | 'none', far: boolean) => {
    for (let y = Math.max(0, topY); y <= bottom; y++) {
      for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
        let c = color
        if (x === x0) c = mix(color, 0xffffff, 0.12)
        else if (x === x1) c = mix(color, 0x000000, 0.22)
        const lx = x - x0
        const ly = y - topY
        const isWindow =
          !far &&
          x > x0 &&
          x < x1 &&
          ly > 1 &&
          (style === 'grid' ? lx % 2 === 1 && ly % 2 === 0 : style === 'bands' ? ly % 3 === 1 : style === 'ribs' ? lx % 2 === 1 : false)
        if (isWindow) {
          c = mix(color, PAL.skyLow, PAL.isDay ? 0.3 : 0.12)
          windows.push(at(x, y))
        }
        if (y === topY) c = snowCover ? roofSnow : mix(color, 0xffffff, 0.08)
        base[at(x, y)] = c
      }
    }
    // A neon city trims its towers in light and hangs signs down their faces.
    if (neon && !far && x1 - x0 > S) {
      // About a third of the towers carry a glowing edge, down one side from the roof.
      if (rand() < 0.35) {
        const trim = pickNeon()
        const flick = rand() < 0.15
        const ex = rand() < 0.5 ? x0 : x1
        const reach = topY + Math.round((bottom - topY) * (0.3 + rand() * 0.5))
        for (let y = Math.max(0, topY); y <= reach; y++) if (isIn(ex, y)) glow.push({ i: at(ex, y), color: trim, flicker: flick })
      }
      if (rand() < 0.4) {
        const sx = x0 + S + Math.floor(rand() * Math.max(1, x1 - x0 - 2 * S))
        const sy = topY + 2 * S + Math.floor(rand() * 3 * S)
        const len = (3 + Math.floor(rand() * 6)) * S
        const sc = pickNeon()
        const dead = rand() < 0.2 ? Math.floor(rand() * len) : -1
        for (let k = 0; k < len; k++) {
          if (k % (S + 1) === S) continue
          for (let d = 0; d < S; d++) if (isIn(sx + d, sy + k) && sy + k <= bottom) glow.push({ i: at(sx + d, sy + k), color: sc, flicker: Math.abs(k - dead) < S })
        }
      }
    }
  }

  const drawPart = (cx: number, part: Part, color: number) => {
    const px = (v: number) => cx + Math.round(v * S)
    switch (part.kind) {
      case 'block':
        box(px(part.x), px(part.x + part.w) - 1, yOf(part.h), part.color ?? color, part.windows ?? 'grid', false)
        break
      case 'taper': {
        const t0 = yOf(part.h)
        const mid = cx + ((part.x + part.w / 2) * S)
        const c0 = part.color ?? color
        for (let y = Math.max(0, t0); y <= bottom; y++) {
          const t = (y - t0) / Math.max(1, bottom + 1 - t0)
          const half = ((part.wTop + (part.w - part.wTop) * t) * S) / 2
          const x0 = Math.round(mid - half)
          const x1 = Math.round(mid + half) - 1
          for (let x = x0; x <= x1; x++) {
            if (!isIn(x, y)) continue
            let c = x === x0 ? mix(c0, 0xffffff, 0.12) : x === x1 ? mix(c0, 0x000000, 0.22) : c0
            if (y === t0) c = snowCover ? roofSnow : mix(c0, 0xffffff, 0.08)
            else if (x > x0 && x < x1 && (y - t0) % 2 === 0 && (x - x0) % 2 === 1) {
              c = mix(c0, PAL.skyLow, PAL.isDay ? 0.22 : 0.1)
              windows.push(at(x, y))
            }
            base[at(x, y)] = c
          }
          // X-bracing: diagonals crossing each fifth of the tower.
          if (part.xbrace) {
            const sectionH = (bottom + 1 - t0) / 5
            const k = Math.floor((y - t0) / sectionH)
            const u = (y - t0 - k * sectionH) / sectionH
            for (const xb of [Math.round(x0 + (x1 - x0) * u), Math.round(x1 - (x1 - x0) * u)]) {
              if (isIn(xb, y)) base[at(xb, y)] = mix(c0, 0xc8ccd4, 0.35)
            }
          }
        }
        break
      }
      case 'cylinder': {
        const x0 = px(part.x)
        const x1 = px(part.x + part.w) - 1
        const t0 = yOf(part.h)
        const c0 = part.color ?? color
        for (let y = Math.max(0, t0); y <= bottom; y++) {
          for (let x = x0; x <= x1; x++) {
            const u = (x - x0) / Math.max(1, x1 - x0)
            // Round: lit on the left, shaded on the right; a dome of a top.
            if (y === t0 && (x === x0 || x === x1)) continue
            let c = mix(c0, u < 0.5 ? 0xffffff : 0x000000, Math.abs(u - 0.35) * 0.4)
            // Scalloped balconies, a ring every other row.
            if ((y - t0) % 2 === 1) {
              c = mix(c, 0x000000, 0.28)
              if ((x - x0) % 2 === 0) windows.push(at(x, y))
            }
            if (y === t0) c = snowCover ? roofSnow : c
            put(x, y, c)
          }
        }
        break
      }
      case 'antenna': {
        const x = px(part.x)
        const y0 = yOf(part.from)
        const y1 = yOf(part.from + part.len)
        for (let y = y1; y < y0; y++) put(x, y, PAL.isDay ? 0xd8dce2 : 0x8a8e96)
        if (isIn(x, y1)) beacons.push(at(x, y1))
        break
      }
      case 'pyramid': {
        const c0 = part.color ?? color
        const tierH = part.h / part.steps
        for (let k = 0; k < part.steps; k++) {
          const inset = (part.w * k) / (part.steps * 2.4)
          box(px(part.x + inset), px(part.x + part.w - inset) - 1, yOf(tierH * (k + 1)), mix(c0, 0xffffff, k * 0.04), 'bands', false)
        }
        break
      }
      case 'ring': {
        const y = yOf(part.at)
        const c0 = neon ? pickNeon() : 0xffffff
        for (let x = px(part.x); x < px(part.x + part.w); x++) {
          put(x, y, mix(c0, 0x000000, 0.4))
          if (isIn(x, y)) glow.push({ i: at(x, y), color: c0, flicker: false })
          if (isIn(x, y - 1) && (x - px(part.x)) % 2 === 0) glow.push({ i: at(x, y - 1), color: c0, flicker: false })
        }
        break
      }
      case 'bridge': {
        const y = yOf(part.at)
        const c0 = neon ? pickNeon() : 0xc8ccd4
        for (let x = px(part.x); x < px(part.x + part.w); x++) {
          for (let k = 0; k < S + 1; k++) put(x, y + k, k === 0 ? 0x3a3a48 : 0x2a2a36)
          if (isIn(x, y + S) && x % 2 === 0) glow.push({ i: at(x, y + S), color: c0, flicker: false })
        }
        break
      }
      case 'screen':
        addScreen(px(part.x), yOf(part.from + part.h), px(part.x + part.w) - 1, yOf(part.from))
        break
      case 'eiffel': {
        // The Eiffel Tower: a curved iron lattice on four arched legs, two platforms and a mast.
        const c0 = part.color ?? color
        const t0 = yOf(part.h)
        const mid = cx + (part.x + part.w / 2) * S
        const span = bottom + 1 - t0
        const halfBase = (part.w * S) / 2
        const lit = mix(c0, 0xffffff, 0.16)
        const dark = mix(c0, 0x000000, 0.28)
        const mesh = mix(c0, PAL.skyLow, PAL.isDay ? 0.5 : 0.28)
        const deck = mix(c0, 0x000000, 0.42)
        const mastFrac = 0.14
        const baseStart = 0.7
        // Profile: a thin mast up top widening on a curve to the splayed feet.
        const halfAt = (yt: number) => {
          if (yt < mastFrac) return 0.5
          const tt = (yt - mastFrac) / (1 - mastFrac)
          return Math.max(1, halfBase * Math.pow(tt, 1.8))
        }
        for (let y = Math.max(0, t0); y <= bottom; y++) {
          const yt = (y - t0) / Math.max(1, span - 1)
          const outer = Math.round(halfAt(yt))
          // Arch between the legs: an opening widening toward the ground.
          let inner = -1
          if (yt > baseStart) {
            const az = (yt - baseStart) / (1 - baseStart)
            inner = Math.min(outer - 1, Math.round(halfBase * 0.62 * Math.pow(az, 0.7)))
          }
          for (let x = Math.round(mid - outer); x <= Math.round(mid + outer); x++) {
            const dx = Math.abs(x - mid)
            if (inner >= 0 && dx < inner) continue
            let c: number
            if (x < mid && dx >= outer - 1) c = lit
            else if (x > mid && dx >= outer - 1) c = dark
            else if (inner >= 0 && dx <= inner + 1) c = x < mid ? lit : dark
            else c = ((x - Math.round(mid)) + (y - t0)) % 2 === 0 ? mesh : c0
            if (y === t0) c = lit
            put(x, y, c)
          }
        }
        // Two platforms: flat decks overhanging the body.
        for (const pf of [baseStart, 0.42]) {
          const py = Math.round(t0 + (span - 1) * pf)
          const deckHalf = Math.round(halfAt(pf)) + S
          for (let x = Math.round(mid - deckHalf); x <= Math.round(mid + deckHalf); x++) {
            put(x, py, deck)
            if (S > 1) put(x, py + 1, mix(deck, 0x000000, 0.2))
            if (py - 1 >= t0) put(x, py - 1, lit)
          }
        }
        if (isIn(Math.round(mid), t0)) beacons.push(at(Math.round(mid), t0))
        break
      }
      case 'spire': {
        const y0 = yOf(part.from)
        const y1 = yOf(part.from + part.len)
        const c0 = part.color ?? 0xc8d0d8
        for (let y = y1; y < y0; y++) {
          const t = (y - y1) / Math.max(1, y0 - y1)
          const half = Math.max(0.5, (part.w * S * t) / 2)
          const mid = cx + (part.x + part.w / 2) * S
          for (let x = Math.round(mid - half); x < Math.round(mid + half); x++) put(x, y, c0)
        }
        if (isIn(Math.round(cx + (part.x + part.w / 2) * S), y1)) beacons.push(at(Math.round(cx + (part.x + part.w / 2) * S), y1))
        break
      }
    }
  }

  // The far city: low, hazy blocks across the land side of the view.
  const land = water ? shoreX0 + 6 * S : w
  for (let x = -2 * S; x < land; ) {
    const bw = (3 + Math.floor(rand() * 4)) * S
    const tall = 0.16 + rand() * 0.22
    const c = mix(city.facades[Math.floor(rand() * city.facades.length)]!, PAL.skyLow, 0.5)
    box(x, x + bw - 1, yOf(tall), c, 'none', true)
    x += bw - Math.floor(rand() * 2) * S
  }

  // Fog and smoke swallow the far city first.
  if (PAL.fogAmt > 0 && cond.haze !== 'mist') {
    const far = Math.min(0.85, PAL.fogAmt * 1.6)
    for (let i = 0; i < base.length; i++) base[i] = mix(base[i]!, PAL.fog, far)
  }

  // The lake: from the horizon down, widening toward us; ice along the shore in winter.
  const lakeRows: Skyline['lakeRows'] = new Array(h).fill(undefined)
  const waterPx: number[] = []
  const shoreAt = (y: number) => Math.round(shoreX0 - (y - horizon) * 0.9)
  if (water) {
    const isIce = water.freezes && season === 'winter'
    for (let y = horizon; y <= bottom; y++) {
      const x0 = Math.max(0, shoreAt(y))
      lakeRows[y] = [x0, w - 1]
      const depth = (y - horizon) / Math.max(1, bottom - horizon)
      for (let x = x0; x < w; x++) {
        let c = y === horizon ? mix(PAL.lakeShallow, PAL.skyLow, 0.5) : mix(PAL.lakeDeep, PAL.lakeShallow, depth * 0.7 + lakeRand() * 0.04)
        const fromShore = x - x0
        if (isIce && fromShore < (4 + depth * 10) * S + Math.sin(y * 1.3) * S) c = lakeRand() < 0.15 ? PAL.iceShade : PAL.ice
        else if (cond.wind === 'windy' && lakeRand() < 0.05) c = mix(c, 0xffffff, 0.7)
        else if (y > horizon) waterPx.push(at(x, y))
        base[at(x, y)] = c
      }
    }
  }

  // The city's ordinary towers between the landmarks.
  for (let x = -S; x < (water ? shoreX0 : w); ) {
    const bw = (4 + Math.floor(rand() * 5)) * S
    const tall = 0.24 + rand() * 0.3
    const color = city.facades[Math.floor(rand() * city.facades.length)]!
    const style = (['grid', 'grid', 'bands', 'ribs'] as const)[Math.floor(rand() * 4)]!
    box(x, x + bw - 1, yOf(tall), color, style, false)
    if (neon && rand() < neon.billboards / 25) addScreen(x + S, yOf(tall) + 2 * S, x + bw - 1 - S, yOf(tall) + 2 * S + (3 + Math.floor(rand() * 3)) * S)
    // Some step back near the top, some carry a mast.
    if (rand() < 0.35) box(x + S, x + bw - 1 - S, yOf(tall + 0.06), color, style, false)
    if (rand() < 0.2) {
      const ax = x + Math.floor(bw / 2)
      const y0 = yOf(tall)
      for (let y = y0 - 3 * S; y < y0; y++) put(ax, y, PAL.isDay ? 0xc8ccd2 : 0x6a6e76)
      if (isIn(ax, y0 - 3 * S)) beacons.push(at(ax, y0 - 3 * S))
    }
    x += bw + Math.floor(rand() * 3) * S
  }

  // The landmarks, in front.
  for (const lm of city.landmarks) {
    const cx = Math.round(lm.at * w)
    for (const part of lm.parts) drawPart(cx, part, lm.color)
  }

  // Low cloud: on gloomy days the tops of the tallest towers vanish into it.
  if (cond.cloud === 'overcast' && (cond.precip !== 'none' || cond.haze === 'fog' || cond.lightning === 'near')) {
    const ceiling = yOf(0.6)
    for (let y = top; y < ceiling; y++) {
      const t = Math.min(0.92, 0.55 + ((ceiling - y) / Math.max(1, ceiling - top)) * 0.5)
      for (let x = 0; x < w; x++) {
        if (open[at(x, y)]) continue
        // Still air for the tornado if it was before: it twists down out of this cloud.
        const isAir = beforeFunnel !== undefined && base[at(x, y)] === beforeFunnel[at(x, y)]
        base[at(x, y)] = mix(base[at(x, y)]!, PAL.cloudShade, t)
        if (isAir) beforeFunnel[at(x, y)] = base[at(x, y)]!
      }
    }
  }

  // Navy Pier: a pier out into the lake and its wheel.
  let wheel: Skyline['wheel']
  const wheelMover = city.movers.find(m => m.kind === 'wheel')
  if (water && wheelMover && wheelMover.kind === 'wheel') {
    const pierY = horizon + Math.round(span * 0.14)
    const wx = Math.round(wheelMover.at * w)
    for (let x = shoreAt(pierY); x <= wx + 5 * S; x++) {
      put(x, pierY, 0x5a5a60)
      put(x, pierY - 1, x % (3 * S) === 0 ? 0x8a8478 : 0x6a6a70)
    }
    const wr = 4 * S
    const wy = pierY - wr - S
    for (let a = 0; a < 64; a++) {
      const ang = (a / 64) * Math.PI * 2
      put(Math.round(wx + Math.cos(ang) * wr), Math.round(wy + Math.sin(ang) * wr), PAL.isDay ? 0xe8e8ee : 0x6a6e78)
    }
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2
      for (let t = 0; t < wr; t++) put(Math.round(wx + Math.cos(ang) * t), Math.round(wy + Math.sin(ang) * t), PAL.isDay ? 0xc8ccd4 : 0x4a4e58)
    }
    for (let t = 0; t <= wr + S; t++) {
      put(wx - Math.round(t * 0.5), wy + t, 0x8a8e96)
      put(wx + Math.round(t * 0.5), wy + t, 0x8a8e96)
    }
    wheel = { x: wx, y: wy, r: wr }
  }

  // A bridge across the water: the Golden Gate's towers and swooping cables, or a Harbour
  // Bridge steel arch. Drawn over the water, like the wheel.
  const bridgeMover = city.movers.find(m => m.kind === 'bridge')
  if (water && bridgeMover && bridgeMover.kind === 'bridge') {
    const { style, color } = bridgeMover
    const cx = Math.round(bridgeMover.at * w)
    const half = Math.round(w * (style === 'suspension' ? 0.15 : 0.11))
    const x0 = Math.max(shoreAt(horizon) + S, cx - half)
    const x1 = Math.min(w - 1, cx + half)
    const deckY = horizon + Math.round(span * 0.14)
    const deck = PAL.isDay ? mix(color, 0x1a1c20, 0.25) : mix(color, 0x0a0c12, 0.5)
    const iron = PAL.isDay ? color : mix(color, 0x0a0c12, 0.35)
    const cableC = PAL.isDay ? mix(color, 0x101014, 0.15) : mix(color, 0x0a0c12, 0.3)
    // The roadway deck across the water.
    for (let x = x0; x <= x1; x++) { put(x, deckY, deck); put(x, deckY + 1, mix(deck, 0x000000, 0.4)) }
    if (style === 'suspension') {
      const t1 = Math.round(cx - half * 0.5)
      const t2 = Math.round(cx + half * 0.5)
      const towerTop = deckY - Math.round(span * 0.34)
      const dip = towerTop + Math.round((deckY - towerTop) * 0.62)
      // The two towers, cross-braced, with a beacon on each top.
      for (const tx of [t1, t2]) {
        for (let y = towerTop; y <= deckY + 2; y++) { put(tx, y, iron); put(tx + 1, y, iron) }
        for (const by of [towerTop + Math.round((deckY - towerTop) * 0.28), towerTop + Math.round((deckY - towerTop) * 0.6)]) { put(tx, by, iron); put(tx + 1, by, iron) }
        if (isIn(tx, towerTop)) beacons.push(at(tx, towerTop))
      }
      // The main cable: anchored low at the deck ends, up over the towers, dipping between them.
      const cableY = (x: number) => {
        if (x <= t1) return Math.round(deckY + (towerTop - deckY) * ((x - x0) / Math.max(1, t1 - x0)))
        if (x >= t2) return Math.round(towerTop + (deckY - towerTop) * ((x - t2) / Math.max(1, x1 - t2)))
        const u = (x - t1) / Math.max(1, t2 - t1)
        return Math.round(towerTop + (dip - towerTop) * (1 - 4 * (u - 0.5) * (u - 0.5)))
      }
      let prev = cableY(x0)
      for (let x = x0; x <= x1; x++) {
        const cy = cableY(x)
        for (let y = Math.min(prev, cy); y <= Math.max(prev, cy); y++) put(x, y, cableC)
        prev = cy
        if ((x - x0) % (3 * S) === 0) for (let y = cy + 1; y < deckY; y++) put(x, y, cableC)
      }
    } else {
      // A single arch over the deck, vertical hangers down to it, a pylon at each end.
      const archTop = deckY - Math.round(span * 0.3)
      let prev = deckY
      for (let x = x0; x <= x1; x++) {
        const t = (x - cx) / Math.max(1, half)
        const ay = Math.round(deckY - (1 - t * t) * (deckY - archTop))
        for (let y = Math.min(prev, ay); y <= Math.max(prev, ay); y++) { put(x, y, iron); put(x, y - 1, iron) }
        prev = ay
        if ((x - x0) % (3 * S) === 0) for (let y = ay + 2; y < deckY; y++) put(x, y, mix(iron, 0x000000, 0.2))
      }
      for (const edge of [x0, x1]) for (let y = deckY + 2; y >= archTop + Math.round(span * 0.06); y--) { put(edge, y, iron); put(edge + (edge === x0 ? 1 : -1), y, iron) }
      if (isIn(cx, archTop)) beacons.push(at(cx, archTop))
    }
    // Roadway lamps along the deck, lit after dark.
    if (!PAL.isDay) for (let x = x0; x <= x1; x += 2 * S) put(x, deckY - 1, 0xffd27a)
  }

  // Sydney's Opera House: white sail-shells on a point at the water's edge.
  const operaMover = city.movers.find(m => m.kind === 'opera')
  if (water && operaMover && operaMover.kind === 'opera') {
    const cx = Math.round(operaMover.at * w)
    const baseY = horizon + Math.round(span * 0.19)
    const white = PAL.isDay ? 0xf0efe8 : 0xaab0c0
    const shade = PAL.isDay ? 0xc6c8c2 : 0x7a8096
    const podium = PAL.isDay ? 0xaaa496 : 0x484c58
    for (let x = cx - 8 * S; x <= cx + 8 * S; x++) { put(x, baseY, podium); put(x, baseY + 1, mix(podium, 0x000000, 0.4)) }
    // Overlapping shells, each a sail curving up from the front to a peak at the back. The top
    // of each column and its back edge are shaded, so the shells read apart where they overlap.
    const shells = [{ x: -7, w: 5, h: 4.5 }, { x: -3.5, w: 5.5, h: 6.5 }, { x: 0.5, w: 5, h: 5.5 }, { x: 4, w: 4, h: 3.5 }]
    for (const sh of shells) {
      const sw = Math.round(sh.w * S)
      for (let dx = 0; dx <= sw; dx++) {
        const u = dx / Math.max(1, sw)
        const colH = Math.round(sh.h * S * Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u))))
        const x = Math.round(cx + sh.x * S) + dx
        for (let k = 0; k <= colH; k++) put(x, baseY - 1 - k, k === colH || dx >= sw - 1 ? shade : white)
      }
    }
  }

  // Near rooftops along the bottom, water tanks on some, and the L's track above them.
  const nearEnd = water ? shoreAt(bottom) : w
  for (let x = -S; x < nearEnd; ) {
    const bw = (6 + Math.floor(rand() * 9)) * S
    const tall = 0.05 + rand() * 0.08
    const color = mix(city.facades[Math.floor(rand() * city.facades.length)]!, 0x1a1c20, 0.35)
    box(x, Math.min(x + bw - 1, nearEnd - 1), yOf(tall), color, 'none', false)
    if (rand() < 0.45) {
      // A water tank: a barrel with a cone roof on little legs.
      const tx = x + Math.floor(bw * (0.3 + rand() * 0.4))
      const ty = yOf(tall)
      for (let y = ty - 4 * S; y < ty - S; y++) for (let k = 0; k < 2 * S; k++) put(tx + k, y, 0x6a4a32)
      for (let k = -1; k <= 2 * S; k++) put(tx + k, ty - 4 * S - 1, snowCover ? roofSnow : 0x4a3a2a)
      put(tx, ty - S, 0x3a3a3e)
      put(tx + 2 * S - 1, ty - S, 0x3a3a3e)
    }
    x += bw
  }
  const trainMover = city.movers.find(m => m.kind === 'train')
  const trackY = yOf(0.17)
  const trackEnd = water ? shoreAt(trackY) - 2 * S : w
  if (trainMover) {
    // A slim girder with thin legs down to the rooftops.
    for (let x = 0; x < trackEnd; x++) {
      put(x, trackY, x % 3 === 0 ? 0x2a2622 : 0x3a3430)
      if (x % (14 * S) === 0) for (let y = trackY + 1; y <= bottom; y++) put(x, y, 0x2e2a26)
    }
  }

  // Open sky is whatever still has the plain gradient; clouds draw only there.
  // The tornado shows wherever the land, trees and buildings left the sky and clouds open.
  if (funnel && beforeFunnel) {
    funnel.air = openAir(base, beforeFunnel)
    // Set it down where the most sky shows between the buildings, clear of the thunderhead.
    let best = -1
    for (let x = 6 * S; x < w - 6 * S; x += S) {
      if (storm && Math.abs(x - storm.x) < 16 * S) continue
      let open = 0
      for (let y = funnel.top; y <= funnel.bottom; y++) open += funnel.air[at(x, y)]!
      if (open > best) [best, funnel.x] = [open, x]
    }
  }
  const sky = new Uint8Array(w * h)
  for (let y = top; y <= bottom; y++) for (let x = 0; x < w; x++) if (base[at(x, y)] === skyAt(y)) sky[at(x, y)] = 1

  // Smog lies low and colored over a neon city, day and night.
  if (neon && neon.smog > 0) {
    const smog = PAL.isDay ? 0xb8a890 : 0x6a2a6a
    for (let y = top; y <= bottom; y++) {
      const t = Math.max(0, (y - top) / span - 0.25) / 0.75
      for (let x = 0; x < w; x++) if (sky[at(x, y)]) base[at(x, y)] = mix(base[at(x, y)]!, smog, neon.smog * t * 0.7)
    }
  }

  // The title across the card's sky, in the city's own lights.
  let hasTitle = false
  if (isCard && opts.title) {
    const chars = opts.title.toUpperCase().split('')
    const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
    const roomY = Math.round(span * 0.36)
    let f = 0
    for (let k = 1; k <= 6 * S; k++) if (7 * k <= roomY && widthAt(k) <= w * 0.62) f = k
    if (f > 0) {
      hasTitle = true
      const tx0 = Math.round(w * 0.06)
      const ty = 2 * S
      let x = tx0
      for (const ch of chars) {
        const g = glyph(ch)
        for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < g[0]!.length; gx++) {
          if (g[gy]![gx] !== '#') continue
          for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) {
            const lx = x + gx * f + xx
            const ly = ty + gy * f + yy
            if (isIn(lx, ly)) letter[at(lx, ly)] = 1
          }
        }
        x += g[0]!.length * f + f
      }
      const shadow = Math.max(1, Math.floor(f / 2))
      for (let i = 0; i < letter.length; i++) {
        if (!letter[i]) continue
        const x2 = (i % w) + shadow
        const y2 = Math.floor(i / w) + shadow
        if (isIn(x2, y2) && !letter[at(x2, y2)]) base[at(x2, y2)] = 0x10121a
      }
      for (let i = 0; i < letter.length; i++) {
        if (!letter[i]) continue
        const y = Math.floor(i / w)
        base[i] = mix(0x9ad8ff, 0xff6f9a, (y - ty) / (7 * f))
        sky[i] = 0
      }
    }
  }

  // The window: a thin steel frame, mullions between tall panes, and a concrete ledge.
  if (!isCard) {
    const panes = Math.max(1, Math.round((columns - 4) / 45))
    const posts = new Set<number>()
    for (let k = 0; k < S; k++) {
      posts.add(k)
      posts.add(w - 1 - k)
    }
    for (let i = 1; i < panes; i++) {
      const px = Math.round((w * i) / panes)
      for (let k = 0; k < S; k++) posts.add(px + k)
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let c: number | undefined
        if (y >= h - 2 * S) c = y === h - 2 * S ? LEDGE_TOP : mix(LEDGE, 0x000000, ((x * 7 + y * 3) % 5) * 0.03)
        else if (y < S || y >= h - 3 * S) c = y === S - 1 || y === h - 3 * S ? FRAME_LIT : FRAME
        else if (posts.has(x)) c = posts.has(x - 1) ? FRAME : FRAME_LIT
        if (c !== undefined) {
          base[at(x, y)] = c
          solid[at(x, y)] = 1
          sky[at(x, y)] = 0
        }
      }
    }
  }
  const isPane = (x: number, y: number) => x >= 0 && x < w && y >= top && y <= bottom && !solid[at(x, y)]
  if (!isCard && cond.precip === 'freezing') drawIcicles(base, w, top, S, rand, isPane)
  if (!isCard && (isSnowy(cond) || cond.precip === 'hail' || cond.precip === 'sleet')) {
    const isSlush = cond.precip === 'sleet' || cond.precip === 'mix'
    const depth = (cond.precip === 'hail' ? 1 : isSlush ? 0.8 : cond.isBlowing ? 2.4 : 1.2) * amountOf(cond) * S
    drawPile(base, w, bottom, depth, isSlush ? 0xb8c2cc : 0xf6f9fc, isSlush ? 0x8a96a4 : 0xc8d6e4, rand, isPane, cond.precip === 'hail')
  }

  // Clouds: none when clear, a few billows when partly cloudy, scud when overcast, streaks in wind.
  const isWindy = cond.wind === 'windy'
  const clouds =
    PAL.cloudAmt > 0
      ? makeClouds(
          rand,
          Math.max(2, Math.round((columns / 30) * (cond.cloud === 'overcast' ? 2.5 : 1.6) * (isWindy ? 1.5 : 1))),
          w,
          top + (cond.cloud === 'overcast' ? Math.round(span * 0.3) : 6 * S),
          top + Math.round(span * (cond.cloud === 'overcast' ? 0.5 : 0.36)),
          (isWindy ? 14 : 8) * S,
          (isWindy ? 30 : cond.cloud === 'overcast' ? 18 : 22) * S,
          S,
          isWindy ? 0.25 : cond.cloud === 'overcast' ? 0.45 : 1.1,
          isWindy ? 8 : 1,
        )
      : []

  // What falls is what the weather says; a clear city sky has nothing drifting in it.
  const seasonal = driftFor(season, cond)
  const drift: Drift = seasonal === 'petal' || seasonal === 'leaf' || seasonal === 'firefly' || seasonal === 'butterfly' ? 'none' : seasonal
  const flakes: Speck[] = []
  const flakeCount = Math.floor((columns * (span / S + 1)) / speckDensity(drift, cond.intensity))
  for (let i = 0; i < flakeCount; i++) flakes.push(newSpeck(drift, PAL.speck, rand, columns, top / S, bottom / S, true))
  const drops =
    !isCard && (isRainy(cond) || cond.lightning === 'near')
      ? makeDrops(
          Math.round(((columns * rows) / (cond.precip === 'drizzle' || cond.precip === 'freezing' ? 9 : 18)) * amountOf(cond)),
          rand,
          isPane,
          w,
          top,
          bottom,
          S,
          cond.precip === 'drizzle' || cond.precip === 'freezing' ? 0 : cond.intensity === 'heavy' ? 0.45 : 0.2,
        )
      : []
  const gusts = isWindy || cond.isBlowing ? makeGusts(Math.round(columns / 9), rand, w, top + S, bottom - 2 * S, S) : cond.wind === 'breezy' ? makeGusts(Math.round(columns / 20), rand, w, top + S, bottom - 2 * S, S) : []

  // Sailboats on a fair summer day.
  const boats: Skyline['boats'] = []
  if (water && season === 'summer' && PAL.isDay && cond.precip === 'none' && cond.lightning === 'none' && city.movers.some(m => m.kind === 'sailboats')) {
    for (let k = 0; k < 3; k++) {
      const y = horizon + Math.round((0.25 + rand() * 0.5) * (bottom - horizon))
      const row = lakeRows[y]
      if (row) boats.push({ x: row[0] + 8 * S + rand() * (row[1] - row[0] - 16 * S), y, dir: rand() < 0.5 ? 1 : -1 })
    }
  }
  const fw = city.movers.find(m => m.kind === 'fireworks')
  const today = weekdayIn(new Date((opts.now ?? Date.now)()), city.home?.timeZone)
  const fireworks =
    fw && fw.kind === 'fireworks' && season === 'summer' && !PAL.isDay && cond.precip === 'none' && fw.days.includes(today) ? { x: Math.round(fw.at * w) } : undefined

  // Flying cars in lanes at a few heights, and searchlights on the tallest roofs.
  const lanes: NonNullable<Skyline['neon']>['lanes'] = []
  const lights: NonNullable<Skyline['neon']>['lights'] = []
  if (neon) {
    for (let k = 0; k < neon.lanes; k++) {
      const y = yOf(0.32 + (k / Math.max(1, neon.lanes)) * 0.42) + Math.round((rand() - 0.5) * 2 * S)
      const dir = k % 2 === 0 ? 1 : -1
      const cars = Array.from({ length: 2 + Math.floor((columns / 40) * (1 + rand())) }, () => ({ x: rand() * w, speed: dir * (0.25 + rand() * 0.35) * S }))
      lanes.push({ y, cars })
    }
    for (let k = 0; k < neon.searchlights; k++) lights.push({ x: Math.round(w * (0.15 + 0.7 * ((k + 0.5) / neon.searchlights))), y: yOf(0.5 + rand() * 0.2), phase: rand() * 6 })
  }

  // Lit or not, every light outside darkens with the land; lights are painted on afterwards.
  applyLighting(base, lighting, i => sky[i] === 1 || solid[i] === 1 || glowing[i] === 1 || letter[i] === 1)

  return {
    S,
    columns,
    rows,
    w,
    h,
    pal: PAL,
    cond,
    lighting,
    base,
    solid,
    sky,
    letter,
    hasTitle,
    top,
    bottom,
    windows,
    beacons,
    water: waterPx,
    wheel,
    train: trainMover ? { x: 0, dir: 1, y: trackY, x0: 0, x1: trackEnd, wait: Math.floor(rand() * 120) } : undefined,
    trainColors: trainMover && trainMover.kind === 'train' ? trainMover.colors : { body: 0xa8acb4, stripe: 0x5a5e66 },
    boats,
    lakeRows,
    plane: undefined,
    hasPlanes: city.movers.some(m => m.kind === 'planes'),
    bursts: [],
    fireworks,
    stars,
    clouds,
    drift,
    flakes,
    push: windPush(cond.wind),
    drops,
    gusts,
    flash: 0,
    bolt: [],
    storm,
    funnel,
    neon: neon ? { glow, screens, lanes, lights } : undefined,
    isFramed: !isCard,
    ledgeX: Math.max(4, Math.floor(columns * 0.12)) * S,
    tick: 0,
  }
}

/** A flash of lightning: overhead, a bolt from the clouds down; distant, inside the thunderhead. */
export const strikeSkyline = (s: Skyline, rand: () => number = Math.random) => {
  const isOpen = (x: number, y: number) => x >= 0 && x < s.w && y >= s.top && y <= s.bottom && !s.solid[y * s.w + x] && !s.letter[y * s.w + x]
  const span = s.bottom - s.top
  if (s.cond.lightning === 'distant' && s.storm) {
    s.bolt = makeBolt(s.w, s.storm.x + Math.round((rand() - 0.5) * 6 * s.S), s.storm.top, s.storm.bottom, s.S, rand, isOpen)
    s.flash = 2
  } else {
    s.bolt = makeBolt(s.w, Math.floor(rand() * s.w), s.top, s.top + Math.round(span * (0.4 + rand() * 0.25)), s.S, rand, isOpen)
    s.flash = 4
  }
}

/** One frame on: what falls, the clouds, the train, boats, planes, fireworks, lightning. */
export const stepSkyline = (s: Skyline, rand: () => number = Math.random) => {
  s.tick++
  const S = s.S
  for (let i = 0; i < s.flakes.length; i++) {
    if (!moveSpeck(s.drift, s.flakes[i]!, s.tick, s.columns, s.top / S, s.bottom / S, s.push)) {
      s.flakes[i] = newSpeck(s.drift, s.pal.speck, rand, s.columns, s.top / S, s.bottom / S, false)
    }
  }
  moveClouds(s.clouds, s.w)
  moveDrops(s.drops, s.top, s.bottom, rand)
  moveGusts(s.gusts, s.w)
  if (s.flash > 0) s.flash--
  else if (s.cond.lightning !== 'none' && rand() < (s.cond.lightning === 'near' ? 0.006 : 0.005)) strikeSkyline(s, rand)

  // Flying cars stream along their lanes.
  for (const lane of s.neon?.lanes ?? []) {
    for (const car of lane.cars) {
      car.x += car.speed
      if (car.x > s.w + 2 * S) car.x = -2 * S
      if (car.x < -2 * S) car.x = s.w + 2 * S
    }
  }
  // The L comes through every so often, one way or the other.
  const t = s.train
  if (t) {
    if (t.wait > 0) {
      t.wait--
      if (t.wait === 0) {
        t.dir = rand() < 0.5 ? 1 : -1
        t.x = t.dir === 1 ? t.x0 - 40 * S : t.x1
      }
    } else {
      t.x += t.dir * 0.9 * S
      if ((t.dir === 1 && t.x > t.x1) || (t.dir === -1 && t.x < t.x0 - 40 * S)) t.wait = 150 + Math.floor(rand() * 250)
    }
  }
  for (const b of s.boats) {
    b.x += b.dir * 0.04 * S
    const row = s.lakeRows[b.y]
    if (row && (b.x < row[0] + 4 * S || b.x > row[1] - 4 * S)) b.dir = b.dir === 1 ? -1 : 1
  }
  if (s.plane) {
    s.plane.x += 0.35 * S
    if (s.plane.x > s.w + 4 * S) s.plane = undefined
  } else if (s.hasPlanes && rand() < 0.003) {
    s.plane = { x: -4 * S, y: s.top + Math.round((s.bottom - s.top) * (0.08 + rand() * 0.2)) }
  }
  if (s.fireworks) {
    for (const b of s.bursts) b.age++
    s.bursts = s.bursts.filter(b => b.age < 22)
    if (rand() < 0.05) {
      s.bursts.push({
        x: s.fireworks.x + Math.round((rand() - 0.5) * 18 * S),
        y: s.top + Math.round((s.bottom - s.top) * (0.12 + rand() * 0.25)),
        age: 0,
        color: WHEEL_LIGHTS[Math.floor(rand() * WHEEL_LIGHTS.length)]!,
      })
    }
  }
}

/** The current frame as pixels. */
export const paintSkyline = (s: Skyline): Uint32Array => {
  const { w, h, S } = s
  const PAL = s.pal
  const px = s.base.slice()
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const isGlass = (x: number, y: number) => isIn(x, y) && y >= s.top && y <= s.bottom && !s.solid[at(x, y)]
  const lit = (c: number) => s.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), c)
  const hash = (i: number, salt: number) => (Math.imul(i ^ salt, 2654435761) >>> 0) % 1000

  for (const star of s.stars) {
    if (!s.sky[at(star.x, star.y)]) continue
    const t = (Math.sin(s.tick * 0.05 + star.phase * 5) + 1) / 2
    px[at(star.x, star.y)] = mix(px[at(star.x, star.y)]!, t > 0.75 ? PAL.star : PAL.starDim, 0.4 + t * 0.6)
  }
  paintClouds(px, s.sky, w, s.clouds, PAL.cloud, PAL.cloudShade, mix, S)
  const foot = s.funnel && paintFunnel(px, w, s.funnel.x, s.funnel.top, s.funnel.bottom, S, s.tick, funnelColor(!PAL.isDay), i => s.funnel!.air[i] === 1 && !s.solid[i])

  // The lake: slow glints, rain dimples.
  for (const i of s.water) {
    const x = i % w
    const y = (i - x) / w
    const t = Math.sin(s.tick * 0.03 + Math.floor(x / (3 * S)) * 2.3 + Math.floor(y / S) * 4.1)
    if (t > 0.95) px[i] = mix(px[i]!, PAL.lakeGlint, ((t - 0.95) / 0.05) * 0.6)
  }
  if (isRainy(s.cond) || s.cond.precip === 'hail' || s.cond.precip === 'sleet') paintRipples(px, s.water, s.tick, 0.012 * amountOf(s.cond), PAL.lakeGlint)

  // After dark the city lights up: most windows, a few switching on and off as the night goes.
  const phase = s.cond.phase
  const litShare = phase === 'night' ? 380 : phase === 'dusk' || phase === 'dawn' ? 160 : 0
  if (litShare > 0) {
    const era = Math.floor(s.tick / 400)
    for (const i of s.windows) {
      let on = hash(i, 7) < litShare
      if (hash(i, era * 131 + 3) < 25) on = !on
      if (!on) continue
      const warm = hash(i, 11) < 700
      const pool = warm ? WINDOW_WARM : WINDOW_COOL
      px[i] = mix(px[i]!, pool[hash(i, 13) % pool.length]!, phase === 'night' ? 0.85 : 0.6)
    }
  }
  // Aviation beacons blink red at night and flash white by day.
  s.beacons.forEach((i, k) => {
    const on = PAL.isDay ? (s.tick + k * 7) % 24 < 2 : (Math.floor(s.tick / 7) + k) % 2 === 0
    if (!on) return
    px[i] = PAL.isDay ? 0xffffff : BEACON
    if (!PAL.isDay) for (const d of [-1, 1, -w, w]) if (px[i + d] !== undefined) px[i + d] = mix(px[i + d]!, BEACON, 0.35)
  })
  // Neon: searchlights sweeping the sky, trim and signs glowing (a few flickering, one
  // letter dying), holographic screens rolling, flying cars in their lanes.
  if (s.neon) {
    const glowAmt = phase === 'night' ? 1 : phase === 'dusk' || phase === 'dawn' ? 0.7 : 0.25
    if (!PAL.isDay || phase === 'dusk') {
      for (const l of s.neon.lights) {
        const ang = Math.sin(s.tick * 0.012 + l.phase) * 0.55
        for (let y = l.y; y >= s.top; y--) {
          const x = Math.round(l.x + Math.tan(ang) * (l.y - y))
          for (let d = 0; d < S + 1; d++) {
            if (!isGlass(x + d, y) || !s.sky[at(x + d, y)]) continue
            px[at(x + d, y)] = mix(px[at(x + d, y)]!, 0xd8e0ff, 0.16 * (1 - (l.y - y) / (l.y - s.top + 1)) + 0.04)
          }
        }
      }
    }
    for (const g of s.neon.glow) {
      if (g.flicker && hash(g.i, Math.floor(s.tick / 3)) < 300) continue
      px[g.i] = mix(px[g.i]!, g.color, glowAmt * 0.8)
    }
    for (const sc of s.neon.screens) {
      for (let y = sc.y0; y <= sc.y1; y++) {
        for (let x = sc.x0; x <= sc.x1; x++) {
          if (!isGlass(x, y)) continue
          const t = (Math.sin((y - sc.y0) * 0.5 + (x - sc.x0) * 0.15 - s.tick * 0.08 + sc.phase) + 1) / 2
          let c = mix(sc.c0, sc.c1, t)
          if ((y - sc.y0) % 2 === 1) c = mix(c, 0x000000, 0.35)
          if (x === sc.x0 || x === sc.x1 || y === sc.y0 || y === sc.y1) c = mix(c, 0xffffff, 0.3)
          px[at(x, y)] = mix(px[at(x, y)]!, c, PAL.isDay ? 0.7 : 0.95)
        }
      }
    }
    for (const lane of s.neon.lanes) {
      for (const car of lane.cars) {
        const x = Math.round(car.x)
        const ahead = car.speed > 0 ? 1 : -1
        if (PAL.isDay) {
          for (let k = 0; k < 2; k++) if (isGlass(x + k, lane.y)) px[at(x + k, lane.y)] = 0x3a3a44
        } else {
          if (isGlass(x + ahead, lane.y)) px[at(x + ahead, lane.y)] = 0xf8f4e8
          if (isGlass(x - ahead, lane.y)) px[at(x - ahead, lane.y)] = 0xff3a50
          if (isGlass(x, lane.y)) px[at(x, lane.y)] = 0x5a5a70
        }
      }
    }
  }
  // The wheel lit in turning colors after dark.
  if (s.wheel && !PAL.isDay) {
    const { x: wx, y: wy, r } = s.wheel
    for (let a = 0; a < 32; a++) {
      const ang = (a / 32) * Math.PI * 2 + s.tick * 0.02
      const x = Math.round(wx + Math.cos(ang) * r)
      const y = Math.round(wy + Math.sin(ang) * r)
      if (isGlass(x, y)) px[at(x, y)] = WHEEL_LIGHTS[(a + Math.floor(s.tick / 5)) % WHEEL_LIGHTS.length]!
    }
  }
  // Fireworks over the pier.
  for (const b of s.bursts) {
    const rad = b.age * 0.45 * S
    const fade = 1 - b.age / 22
    for (let k = 0; k < 14; k++) {
      const ang = (k / 14) * Math.PI * 2
      const x = Math.round(b.x + Math.cos(ang) * rad)
      const y = Math.round(b.y + Math.sin(ang) * rad + b.age * 0.08 * S)
      if (isGlass(x, y)) px[at(x, y)] = mix(px[at(x, y)]!, b.color, fade)
    }
  }
  // Sailboats: a white sail over a little hull.
  for (const b of s.boats) {
    const bx = Math.round(b.x)
    for (let k = 0; k < 2 * S; k++) for (let j = 0; j <= k / 2; j++) if (isGlass(bx + j, b.y - 2 * S + k)) px[at(bx + j, b.y - 2 * S + k)] = lit(0xf8f8f4)
    for (let j = -S; j <= S + 1; j++) if (isGlass(bx + j, b.y)) px[at(bx + j, b.y)] = lit(0x8a4a3a)
  }
  // A plane: a blinking light by night, a little gray shape by day.
  if (s.plane) {
    const x = Math.round(s.plane.x)
    const y = s.plane.y
    if (PAL.isDay) {
      for (let k = -S; k <= S; k++) if (isGlass(x + k, y)) px[at(x + k, y)] = 0x8a8e96
      if (isGlass(x, y - 1)) px[at(x, y - 1)] = 0x8a8e96
    } else if (isGlass(x, y)) px[at(x, y)] = Math.floor(s.tick / 5) % 2 ? 0xff4040 : 0xffffff
  }
  // The L: a few cars on the track, windows lit after dark, a headlight in front.
  const t = s.train
  if (t && t.wait === 0) {
    const carLen = 7 * S
    for (let car = 0; car < 4; car++) {
      const cx0 = Math.round(t.x + car * (carLen + S))
      for (let k = 0; k < carLen; k++) {
        const x = cx0 + k
        if (x < t.x0 || x >= t.x1) continue
        for (let dy = 1; dy <= 2 * S; dy++) {
          const y = t.y - dy
          if (!isGlass(x, y)) continue
          let c = dy === 1 ? s.trainColors.stripe : s.trainColors.body
          if (dy === S + 1 && k % 3 !== 0) c = PAL.isDay ? mix(s.trainColors.body, 0x2a3a4a, 0.5) : 0xffe0a0
          px[at(x, y)] = PAL.isDay ? lit(c) : c === 0xffe0a0 ? c : lit(c)
        }
      }
    }
    const nose = t.dir === 1 ? Math.round(t.x + 4 * (carLen + S) - S - 1) : Math.round(t.x)
    if (isGlass(nose, t.y - S) && nose >= t.x0 && nose < t.x1) px[at(nose, t.y - S)] = PAL.isDay ? 0xffffff : 0xfff4c0
  }

  // Freezing rain glazes everything it lands on.
  if (s.cond.precip === 'freezing') paintGlaze(px, s.tick, i => i >= s.top * w && i < (s.bottom + 1) * w && !s.sky[i] && !s.solid[i] && !s.letter[i], !PAL.isDay)
  const look = { S, far: PAL.speckFar, isHeavy: s.cond.intensity === 'heavy', isIcy: s.cond.precip === 'freezing', tail: [0.18 - s.push * 1.2, -1], push: s.push } as const
  const putSpeck = (x: number, y: number, c: number, t: number) => {
    if (isGlass(x, y)) px[at(x, y)] = t >= 1 ? c : mix(px[at(x, y)]!, c, t)
  }
  for (const f of s.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isGlass(x, y)) continue
    paintSpeck(s.drift, f, x, y, look, putSpeck, s.drift === 'ash' || s.drift === 'dust' ? lit(f.color) : f.color)
  }

  // Sheets of rain in a downpour; fog and haze; mist low over the lake; lightning.
  if (s.cond.intensity === 'heavy' && (isRainy(s.cond) || s.cond.precip === 'snow')) {
    for (let y = s.top; y <= s.bottom; y++) {
      for (let x = 0; x < w; x++) {
        if (s.solid[at(x, y)] || s.letter[at(x, y)]) continue
        const band = Math.sin((x + y * 0.3 - s.tick * 0.8 * S) / (7 * S))
        if (band > 0.55) px[at(x, y)] = mix(px[at(x, y)]!, PAL.speckFar, (band - 0.55) * 0.5)
      }
    }
  }
  const isMist = s.cond.haze === 'mist'
  const isFar = s.cond.lightning === 'distant'
  const flash = s.flash <= 0 ? 0 : isFar ? 0.12 : s.flash >= 3 ? 0.3 : 0.14
  if (flash > 0 || PAL.fogAmt > 0) {
    const span = s.bottom - s.top
    for (let y = s.top; y <= s.bottom; y++) {
      const tY = (y - s.top) / span
      const fog = isMist ? PAL.fogAmt * 3 * Math.max(0, 1 - Math.abs(tY - 0.72) / 0.18) : PAL.fogAmt * 0.6
      for (let x = 0; x < w; x++) {
        if (s.solid[at(x, y)]) continue
        let c = px[at(x, y)]!
        if (fog > 0 && !s.letter[at(x, y)]) c = mix(c, PAL.fog, Math.min(0.9, fog))
        if (flash > 0 && (!isFar || s.sky[at(x, y)])) c = mix(c, 0xe8ecff, flash)
        px[at(x, y)] = c
      }
    }
  }
  if (s.flash > 0 && s.bolt.length) paintBolt(px, w, s.bolt, s.flash >= 2 ? 1 : 0.55)
  if (foot) paintDebris(px, w, foot.x, foot.y, S, s.tick, isGlass)
  if (s.gusts.length) paintGusts(px, w, s.gusts, PAL.isDay ? 0xffffff : 0x9aa4b8, (x, y) => isGlass(x, y) && !s.letter[at(x, y)])
  if (s.drops.length) paintDrops(px, w, s.drops, isGlass, s.cond.precip === 'freezing')

  // On the ledge: a coffee cup and a little succulent; after dark a desk lamp warms them.
  if (s.isFramed) {
    const ledge = h - 2 * S
    const lx = s.ledgeX
    const blk = (dx: number, up: number, c: number) => {
      for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) if (isIn(lx + dx * S + xx, ledge - up * S + yy)) px[at(lx + dx * S + xx, ledge - up * S + yy)] = c
    }
    if (!PAL.isDay) {
      const gy = ledge - 2 * S
      for (let y = Math.max(0, gy - 6 * S); y < h; y++) {
        for (let x = Math.max(0, lx - 12 * S); x < Math.min(w, lx + 14 * S); x++) {
          const d = Math.hypot(x - lx - 2 * S, (y - gy) * 1.2)
          if (d < 11 * S) px[at(x, y)] = mix(px[at(x, y)]!, 0xffd8a0, 0.22 * (1 - d / (11 * S)) ** 1.6)
        }
      }
    }
    blk(0, 1, 0x8a5a3a)
    blk(1, 1, 0x6a4428)
    blk(-1, 2, 0x6aa06a)
    blk(0, 2, 0x4a8a5a)
    blk(1, 2, 0x5a9a62)
    blk(0, 3, 0x6ab07a)
    blk(4, 1, 0xf0eee8)
    blk(5, 1, 0xd8d6d0)
    blk(4, 2, 0x5a3a24)
    blk(5, 2, 0xf0eee8)
  }
  return px
}

/** A skyline's pixels as the terminal's cells. */
export const skylineCells = (s: Skyline, px: Uint32Array) => toCellsFine(s.columns, s.rows, px)
