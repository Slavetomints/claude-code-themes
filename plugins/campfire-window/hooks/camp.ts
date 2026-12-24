// The campfire theme's scene, drawn two ways: a wide strip above the prompt (the whole
// horizon around the camp, all 360 degrees of it, the fire in the middle) and the welcome
// card (a clearing in the mountains facing south, tall pines either side, a tent and a fire,
// the constellations traced faintly across the sky).
//
// The sky is the real one: the stars, the planets, the Moon and the Sun where they are right
// now for your coordinates (see heavens.ts), the Milky Way on a dark night, and shooting
// stars. The weather and the season are the same as every theme's.

import { chartSky, guessPlace, makeDome, project, showerAt, siderealAt, toHorizon } from './heavens'
import type { Chart, Dome, Place } from './heavens'
import { makeFire, makeGlow, paintFire, stepFire } from './shared/fire'
import type { Fire } from './shared/fire'
import { atmosphere, mixColor, windPush } from './shared/conditions'
import type { Conditions, Lighting, SkyPalette } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import type { Cloud, Season, Speck } from './shared/season'
import { driftFor, makeClouds, moveClouds, moveSpeck, newSpeck, paintButterfly, paintClouds, paintSpeck, speckDensity, speckGlow } from './shared/season'
import { drawThunderhead, funnelColor, isSnowy, makeBolt, makeGusts, moveGusts, paintBolt, paintFunnel, paintGlaze, paintGusts } from './shared/weather-fx'
import type { Bolt, Gust } from './shared/weather-fx'

/** The camp's colors: the sky's, and the ground, trees, tent and fire around it. */
export type Palette = SkyPalette & {
  ground: number
  groundFar: number
  dirt: number
  pine: number
  pineFar: number
  ridge: number
  /** Leaves on the broadleaf trees among the pines (bare twigs in winter). */
  leaf: readonly number[]
  /** Flowers, fallen leaves or snow, dotted on the ground. */
  bits: readonly number[]
  isSnowCover: boolean
}

const base = {
  moon: 0xf8f6ee,
  moonShade: 0xd8d6ce,
  moonHalo: 0xc4d8f0,
  cloud: 0xf4f6fa,
  cloudShade: 0xc4ccd8,
  speckFar: 0xdfe6ee,
  isDay: true,
  showOrb: true,
  starAmt: 0,
  cloudAmt: 0,
  rain: 0xb8c8d8,
  fog: 0xc8ccd4,
  fogAmt: 0,
}

const DAY: Record<Season, Palette> = {
  winter: {
    ...base,
    skyTop: 0x6a9ad0,
    skyLow: 0xd4e4f2,
    speck: [0xffffff],
    ground: 0xeaf0f8,
    groundFar: 0xc8d4e4,
    dirt: 0xb0a89c,
    pine: 0x203e2c,
    pineFar: 0x36565a,
    ridge: 0x7a8cac,
    leaf: [0x5a4a42, 0x6a5a50],
    bits: [0xffffff, 0xdce6f2],
    isSnowCover: true,
  },
  spring: {
    ...base,
    skyTop: 0x5aa0e8,
    skyLow: 0xd0e8f8,
    speck: [0xffd0e0, 0xffffff],
    ground: 0x5a9a3e,
    groundFar: 0x6aa04a,
    dirt: 0x8a6a48,
    pine: 0x22502c,
    pineFar: 0x4a7a5a,
    ridge: 0x6a88a8,
    leaf: [0x7ac04a, 0x9ad060, 0xf0c0d8],
    bits: [0xf8f0a0, 0xffffff, 0xe8a0d8],
    isSnowCover: false,
  },
  summer: {
    ...base,
    skyTop: 0x3f8ae0,
    skyLow: 0xc0e2fa,
    speck: [0xd8ff6a, 0xf0e060],
    ground: 0x4a8a2e,
    groundFar: 0x5a9a3a,
    dirt: 0x8a6a44,
    pine: 0x1a4428,
    pineFar: 0x3a6a4a,
    ridge: 0x5a7aa0,
    leaf: [0x3a7a2a, 0x4a8a30],
    bits: [0xf0e060, 0xffffff],
    isSnowCover: false,
  },
  autumn: {
    ...base,
    skyTop: 0x5a8ed0,
    skyLow: 0xe8dcc4,
    speck: [0xd8682a, 0xe8a830, 0xb83a1a],
    ground: 0x7a7a3a,
    groundFar: 0x8a7a42,
    dirt: 0x7a5a3a,
    pine: 0x22422a,
    pineFar: 0x4a6050,
    ridge: 0x7a7a9a,
    leaf: [0xd8682a, 0xe8a830, 0xb83a1a, 0xc89030],
    bits: [0xd8682a, 0xe8a830, 0xb83a1a],
    isSnowCover: false,
  },
}

/** The season's palette in this light and weather. Snow on the ground whenever it's snowing. */
export const campPalette = (season: Season, c: Conditions) => {
  let day = DAY[season]
  if (isSnowy(c) && !day.isSnowCover) day = { ...day, ground: DAY.winter.ground, groundFar: DAY.winter.groundFar, bits: DAY.winter.bits, isSnowCover: true }
  return atmosphere<Palette>(day, undefined, season, c, { skyTop: 0x03050c, skyLow: 0x1a2644, moonHalo: 0x1c2a4a })
}

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

type Meteor = { x: number; y: number; vx: number; vy: number; age: number; life: number }

/** The camp's state: the night sky from where you are, the treeline, the tent, the fire and the weather. */
export type Camp = {
  kind: Kind
  columns: number
  rows: number
  S: number
  w: number
  h: number
  season: Season
  cond: Conditions
  pal: Palette
  lighting: Lighting
  place: Place
  now: () => number
  dome: Dome
  chart: Chart
  /** The sky behind everything, redrawn with the chart. */
  skyBase: Uint32Array
  /** The land, the trees and the camp: drawn once, already in this light. */
  front: Uint32Array
  isFront: Uint8Array
  sky: Uint8Array
  /** A distant storm's thunderhead over the far hills: where it stands, and the sky it covers. */
  storm: { x: number; top: number; bottom: number; area: Uint8Array } | undefined
  /** Lit from within (the tent's lantern): the night doesn't darken these. */
  isLamp: Uint8Array
  /** Stones in front of the flames, painted again over them. */
  stones: { i: number; c: number }[]
  glowMap: Float32Array
  fire: Fire
  fireX: number
  fireBottom: number
  clouds: Cloud[]
  drift: ReturnType<typeof driftFor>
  flakes: Speck[]
  gusts: Gust[]
  meteors: Meteor[]
  meteorChance: number
  /** During a shower, where its radiant sits on the picture; meteors streak away from it. */
  radiant: { x: number; y: number } | undefined
  /** The share of meteors that belong to the shower (the rest stay sporadic, random). */
  showerShare: number
  flash: number
  bolt: Bolt
  letter: Uint8Array
  hasTitle: boolean
  tick: number
}

const wave = (x: number, seed: number) =>
  0.5 + 0.25 * Math.sin(x * 1.0 + seed) + 0.15 * Math.sin(x * 2.3 + seed * 1.7) + 0.1 * Math.sin(x * 5.1 + seed * 0.3)

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The card's title, the place whose sky to draw, and the clock to draw it at. */
export type CampOptions = { title?: string; where?: Place; now?: () => number }

/** The camp at a size, for the season and the conditions, under the real sky for the place and time. */
export const makeCamp = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions, opts: CampOptions = {}, S = SCALE): Camp => {
  const { pal, lighting } = campPalette(season, cond)
  const w = columns * S
  const h = rows * 2 * S
  const isCard = kind === 'card'
  const rand = rng(31 + columns + (isCard ? 7 : 0))
  const place = opts.where ?? guessPlace()
  const now = opts.now ?? Date.now
  const horizon = Math.round(h * (isCard ? 0.62 : 0.72))
  // The strip shows the whole horizon around the camp; the card looks toward the equator.
  const dome = makeDome(w, horizon, isCard ? 180 : 360, place.lat < 0 ? 0 : 180)

  const front = new Uint32Array(w * h)
  const isFront = new Uint8Array(w * h)
  const isLamp = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number, lamp = false) => {
    x = Math.round(x)
    y = Math.round(y)
    if (!isIn(x, y)) return
    front[at(x, y)] = c
    isFront[at(x, y)] = 1
    isLamp[at(x, y)] = lamp ? 1 : 0
  }
  const far = (c: number, t: number) => mix(c, pal.skyLow, t)
  // At night the land goes to silhouette, the distant layers most; the firelight brings the near ground back.
  const night = cond.phase === 'night' ? 1 : cond.phase === 'day' ? 0 : 0.35
  const shade = (col: number, t: number) => mix(col, 0x04060c, t * night)

  // Mountains along the horizon, blue with distance; on the card, a nearer, darker range too.
  const ranges = isCard
    ? [
        { lift: 0.22, amp: 0.12, freq: 0.03, col: far(pal.ridge, 0.4), seed: 1, caps: season === 'winter' || season === 'autumn' || pal.isSnowCover, night: 0.25 },
        { lift: 0.11, amp: 0.06, freq: 0.05, col: far(mix(pal.ridge, pal.pineFar, 0.6), 0.15), seed: 2, caps: false, night: 0.45 },
      ]
    : [{ lift: 0.1, amp: 0.07, freq: 0.05, col: far(pal.ridge, 0.35), seed: 1, caps: pal.isSnowCover, night: 0.3 }]
  for (const r of ranges) {
    for (let x = 0; x < w; x++) {
      const u = (x / S) * r.freq
      const peaks = 0.6 * (1 - Math.abs(Math.sin(u * 1.7 + r.seed))) + 0.4 * wave(u * 0.45, r.seed)
      const top = Math.round(horizon - h * (r.lift - r.amp + r.amp * 2 * peaks))
      for (let y = Math.max(0, top); y < horizon; y++) {
        const lit = (x + y) % 7 < 3 && Math.sin(u * 1.7 + r.seed) > 0 ? mix(r.col, 0xffffff, 0.05) : r.col
        put(x, y, shade(r.caps && y < top + 1.5 * S + (x % 3) ? mix(r.col, 0xf4f8fc, 0.55) : lit, r.night))
      }
    }
  }

  // A pine: a spire of tiers, widest at the bottom. `snow` dusts the top of each tier.
  const pine = (cx: number, bottom: number, height: number, col: number, isSnowy: boolean) => {
    const tiers = Math.max(2, Math.round(height / (3 * S)))
    for (let y = 0; y < height; y++) {
      const fromTop = y
      const tierPos = (fromTop / height) * tiers
      const inTier = tierPos - Math.floor(tierPos)
      const half = fromTop * (height < 12 ? 0.4 : 0.32) * (0.55 + inTier * 0.45) + 0.5
      for (let dx = -Math.floor(half); dx <= Math.floor(half); dx++) {
        const edge = Math.abs(dx) >= Math.floor(half)
        let c = dx > 0 ? mix(col, 0x000000, 0.18) : col
        if (edge && dx < 0) c = mix(col, 0xffffff, 0.06)
        if (isSnowy && inTier < 0.14 && y > 0 && (dx + y) % 3 !== 0) c = mix(0xf2f6fa, c, 0.35)
        put(cx + dx, bottom - height + y, c)
      }
    }
    // The trunk.
    for (let y = 0; y < Math.max(1, Math.round(height * 0.08)); y++) put(cx, bottom + y, mix(0x4a3020, col, 0.4))
  }
  // A broadleaf tree: a round crown on a short trunk.
  const leafy = (cx: number, bottom: number, height: number, col: number) => {
    const r = height * 0.42
    const cy = bottom - height + r
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, (y - cy) * 1.15) / r
        if (d <= 1 && hash(x, y) > 0.08) put(x, y, d > 0.7 && x > cx ? mix(col, 0x000000, 0.2) : col)
      }
    for (let y = Math.round(cy + r); y < bottom; y++) put(cx, y, 0x4a3020)
  }

  // The treeline: pines with the odd broadleaf, darker and taller on the card.
  const lineMax = isCard ? 0.16 : 0.2
  for (let x = Math.floor(rand() * 4); x < w; x += 3 + Math.floor(rand() * (isCard ? 5 : 6))) {
    if (rand() < 0.12) continue
    const tall = Math.round(h * lineMax * (0.45 + rand() * 0.55))
    const isBroad = !pal.isSnowCover && rand() < (season === 'autumn' ? 0.35 : 0.18)
    if (isBroad) leafy(x, horizon + 1, Math.round(tall * 0.75), shade(far(pal.leaf[Math.floor(rand() * pal.leaf.length)]!, 0.2), 0.6))
    else pine(x, horizon + 1, tall, shade(far(pal.pineFar, 0.1), 0.6), pal.isSnowCover && night < 1)
  }

  // The ground, darkening toward the front, with grass, flowers, leaves or snow on it.
  for (let y = horizon; y < h; y++) {
    const t = (y - horizon) / Math.max(1, h - horizon)
    for (let x = 0; x < w; x++) {
      if (isFront[at(x, y)] && y <= horizon + 1) continue
      let c = mix(pal.groundFar, pal.ground, t)
      const n = hash(x, y)
      if (n < 0.12) c = mix(c, 0x000000, 0.12)
      else if (n > 0.93) c = mix(c, 0xffffff, pal.isSnowCover ? 0.3 : 0.08)
      if (n > 0.985 - t * 0.02) c = pal.bits[Math.floor(hash(y, x) * pal.bits.length)]!
      put(x, y, shade(c, 0.3 + (1 - t) * 0.25))
    }
  }

  // The camp.
  const cx = Math.round(isCard ? w * 0.46 : w / 2)
  const fireBottom = h - (isCard ? 6 : 3)
  // The clearing: bare earth (or trodden snow) around the fire.
  const crx = isCard ? 40 : 26
  const cry = isCard ? 8 : 4
  for (let y = fireBottom - cry; y <= Math.min(h - 1, fireBottom + cry); y++)
    for (let x = cx - crx; x <= cx + crx; x++) {
      const d = Math.hypot((x - cx) / crx, (y - fireBottom) / cry)
      if (d < 1 && hash(x * 3, y * 7) < 1.2 - d) put(x, y, shade(mix(pal.isSnowCover ? 0xc8ccd0 : pal.dirt, 0x000000, hash(x, y * 3) * 0.15), 0.3))
    }

  // Big pines framing the card, either side.
  if (isCard) {
    const snow = pal.isSnowCover
    pine(Math.round(w * 0.035), h - 2, Math.round(h * 0.86), shade(pal.pine, 0.55), snow)
    pine(Math.round(w * 0.1), h - 6, Math.round(h * 0.55), shade(mix(pal.pine, pal.pineFar, 0.3), 0.55), snow)
    pine(Math.round(w * 0.975), h - 1, Math.round(h * 0.9), shade(pal.pine, 0.55), snow)
    pine(Math.round(w * 0.92), h - 7, Math.round(h * 0.6), shade(mix(pal.pine, pal.pineFar, 0.3), 0.55), snow)
  }

  // The tent: an orange A-frame with its door open, a lantern glowing inside after dark.
  const isNight = !pal.isDay
  const tentX = isCard ? Math.round(cx + w * 0.2) : cx - 28
  const tw = isCard ? Math.round(h * 0.22) : 11
  const th = isCard ? Math.round(h * 0.27) : 12
  const tentBottom = isCard ? fireBottom - 4 : fireBottom + 1
  for (let row = 0; row <= th; row++) {
    const half = Math.round((row / th) * tw)
    const y = tentBottom - th + row
    for (let dx = -half; dx <= half; dx++) {
      const isDoor = row > th * 0.3 && Math.abs(dx) <= ((row - th * 0.3) / (th * 0.7)) * tw * 0.42
      let c = dx < 0 ? 0xc85a24 : 0xe8782e
      if (Math.abs(dx) === half) c = 0x8a3a14
      if (dx === 0 && !isDoor) c = 0x8a3a14
      if (isDoor) {
        const lantern = mix(0xffe0a0, 0xffa848, row / th)
        put(tentX + dx, y, isNight ? lantern : 0x3a2014, isNight)
      } else put(tentX + dx, y, c)
    }
  }
  // Guy lines and stakes.
  for (const side of [-1, 1]) {
    const x0 = tentX + side * Math.round(tw * 0.5)
    const y0 = tentBottom - Math.round(th * 0.5)
    const x1 = tentX + side * (tw + (isCard ? 7 : 4))
    for (let k = 0; k <= 10; k++) put(Math.round(x0 + ((x1 - x0) * k) / 10), Math.round(y0 + ((tentBottom - y0) * k) / 10), 0xa89878)
  }

  // A log to sit on beside the fire, and on the card a camp chair, a woodpile and a stump
  // with an axe in it.
  const log = (x0: number, x1: number, y: number, thick: number) => {
    for (let x = x0; x <= x1; x++)
      for (let k = 0; k < thick; k++) put(x, y - k, k === thick - 1 ? 0x8a5a34 : k === 0 ? 0x4a2c18 : 0x6a4428)
    for (let k = 0; k < thick; k++) {
      put(x1, y - k, k === 0 || k === thick - 1 ? 0xa8804e : 0xd8b078)
      put(x1 + 1, y - k, 0x8a6a40)
    }
  }
  if (isCard) {
    log(cx - 34, cx - 16, fireBottom + 1, 3)
    // A marshmallow on a stick, held out toward the flames.
    for (let k = 0; k <= 12; k++) put(cx - 19 + k, fireBottom - 2 - Math.round(k * 0.55), 0x8a6a40)
    put(cx - 7, fireBottom - 9, 0xf8f0dc)
    put(cx - 6, fireBottom - 9, 0xe8c080)
    put(cx - 7, fireBottom - 10, 0xfffaf0)
    put(cx - 6, fireBottom - 10, 0xf0d098)
    log(cx + 15, cx + 27, fireBottom + 2, 3)
    // The woodpile: split logs stacked end-on.
    const wx = Math.round(cx - w * 0.24)
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 4 - row; k++) {
        const lx = wx + k * 5 + row * 2.5
        const ly = fireBottom + 1 - row * 4
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) < 3) put(lx + dx, ly + dy - 1, Math.abs(dx) + Math.abs(dy) < 1.5 ? 0xd8b078 : 0x7a4a2a)
      }
    // The stump, an axe bitten into it.
    const sx = wx + 26
    for (let dy = 0; dy < 4; dy++) for (let dx = -3; dx <= 3; dx++) put(sx + dx, fireBottom + 1 - dy, dy === 3 ? 0xc8a070 : dx > 1 ? 0x4a2c18 : 0x6a4428)
    for (let k = 0; k < 7; k++) put(sx + 1 + Math.round(k * 0.4), fireBottom - 3 - k, 0x9a6a3a)
    for (let dx = -1; dx <= 1; dx++) for (let dy = 0; dy < 2; dy++) put(sx + dx, fireBottom - 3 - dy, 0xb8bcc4)
  } else {
    log(cx + 9, cx + 21, fireBottom, 2)
  }

  // Crossed logs in the fire pit.
  const fw = isCard ? 19 : 11
  for (let k = -Math.floor(fw / 2) - 1; k <= Math.floor(fw / 2) + 1; k++) {
    put(cx + k, fireBottom - Math.round((k + fw / 2) * 0.15), 0x3a2414)
    put(cx + k, fireBottom - Math.round((fw / 2 - k) * 0.15), 0x4a2c18)
  }
  // The stone ring: the back half now, the front half again over the flames.
  const stones: { i: number; c: number }[] = []
  const srx = isCard ? 11 : 7
  const sry = isCard ? 3 : 2
  for (let a = 0; a < Math.PI * 2; a += isCard ? 0.32 : 0.45) {
    const sx = Math.round(cx + Math.cos(a) * srx)
    const sy = Math.round(fireBottom - 1 + Math.sin(a) * sry)
    for (const [dx, dy] of [[0, 0], [1, 0], [0, -1], [1, -1]] as const) {
      const c = dy === -1 ? (dx === 0 ? 0xa8a8a4 : 0x8a8a86) : dx === 0 ? 0x7a7a76 : 0x5a5a58
      put(sx + dx, sy + dy, c)
      if (Math.sin(a) > 0) stones.push({ i: at(sx + dx, sy + dy), c })
    }
  }

  // Everything outdoors in this light; the lantern keeps its own.
  const lit = (c: number) => lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), c)
  for (let i = 0; i < front.length; i++) if (isFront[i] && !isLamp[i]) front[i] = lit(front[i]!)
  for (const s of stones) s.c = lit(s.c)
  const sky = new Uint8Array(w * h)
  for (let i = 0; i < sky.length; i++) sky[i] = isFront[i] ? 0 : 1
  // A distant storm: a thunderhead piled up over the far hills, off to the west.
  let storm: Camp['storm']
  if (cond.lightning === 'distant') {
    const open = sky.slice()
    const x = Math.round(w * 0.14)
    const top = Math.round(horizon * 0.08)
    drawThunderhead(new Uint32Array(w * h), sky, w, x, top, horizon, 0, 0, S)
    const area = new Uint8Array(w * h)
    for (let i = 0; i < area.length; i++) area[i] = open[i] && !sky[i] ? 1 : 0
    storm = { x, top, bottom: horizon, area }
  }

  // The title, in the card's sky.
  const letter = new Uint8Array(w * h)
  let f = 0
  const title = opts.title ?? ''
  if (isCard && title) {
    const chars = title.toUpperCase().split('')
    const widthAt = (k: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * k, 0) + Math.max(0, chars.length - 1) * k
    for (let k = 1; k <= 6 * S; k++) if (7 * k <= h * 0.24 && widthAt(k) <= w * 0.5) f = k
    if (f > 0) {
      let x = Math.round(w * 0.14)
      for (const ch of chars) {
        const g = glyph(ch)
        for (let gy = 0; gy < 7; gy++)
          for (let gx = 0; gx < g[0]!.length; gx++) {
            if (g[gy]![gx] !== '#') continue
            for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) if (isIn(x + gx * f + xx, 2 * S + gy * f + yy)) letter[at(x + gx * f + xx, 2 * S + gy * f + yy)] = 1
          }
        x += g[0]!.length * f + f
      }
    }
  }

  const fire = makeFire(fw, isCard ? Math.round(h * 0.38) : Math.round(h * 0.42), cond, pal.isDay)
  const clouds =
    pal.cloudAmt > 0
      ? makeClouds(rand, Math.max(2, Math.round((columns / (isCard ? 24 : 30)) * (cond.cloud === 'overcast' ? 2.4 : 1.2))), w, 6 * S, Math.round(horizon * 0.85), 10 * S, 28 * S, S, cond.cloud === 'overcast' ? 0.45 : 1)
      : []
  const drift = driftFor(season, cond)
  const flakes: Speck[] = []
  const count = Math.floor((columns * rows * 2) / speckDensity(drift, cond.intensity))
  const colors = drift === 'firefly' ? [0xd8ff6a, 0xc8f060] : drift === 'butterfly' ? [0xf8d040, 0xffffff, 0xf0a040] : pal.speck
  for (let k = 0; k < count; k++) flakes.push(newSpeck(drift, colors, rand, columns, 0, rows * 2, true))
  const shower = showerAt(now())
  const ms = now()
  const chart = chartSky(dome, h, place, ms, isCard)
  // Where the shower's radiant falls on the picture, so its meteors can streak away from it.
  const sporadic = 0.004
  const showerAdd = (shower?.rate ?? 0) / 4000
  let radiant: { x: number; y: number } | undefined
  if (shower) {
    const hz = toHorizon(shower.ra, shower.dec, place.lat, siderealAt(ms, place.lon))
    const rp = project(dome, hz.alt, hz.az)
    radiant = { x: rp.x, y: rp.y }
  }

  const camp: Camp = {
    kind,
    columns,
    rows,
    S,
    w,
    h,
    season,
    cond,
    pal,
    lighting,
    place,
    now,
    dome,
    chart,
    skyBase: new Uint32Array(0),
    front,
    isFront,
    sky,
    storm,
    isLamp,
    stones,
    glowMap: makeGlow(w, h, cx, fireBottom - 3, isCard ? 64 : 36, isCard ? 22 : 11),
    fire,
    fireX: cx - Math.floor(fw / 2),
    fireBottom: fireBottom - 1,
    clouds,
    drift,
    flakes,
    gusts: cond.wind === 'windy' ? makeGusts(Math.max(3, Math.round(columns / 18)), rand, w, 2 * S, horizon, S) : [],
    meteors: [],
    // A sporadic meteor every half minute or so; many more on a shower's peak night.
    meteorChance: sporadic + showerAdd,
    radiant,
    showerShare: showerAdd / (sporadic + showerAdd),
    flash: 0,
    bolt: [],
    letter,
    hasTitle: f > 0,
    tick: 0,
  }
  camp.skyBase = paintSkyBase(camp)
  return camp
}

/** The sky's colors behind the stars: the light's gradient, warm toward the Sun at dawn and dusk, washed by moonlight. */
const paintSkyBase = (c: Camp) => {
  const { w, h, pal, chart, dome } = c
  const out = new Uint32Array(w * h)
  const phase = c.cond.phase
  const sunX = chart.sun.x
  const moonUp = phase === 'night' && pal.showOrb && chart.moon.alt > 0 ? chart.moon.lit * Math.min(1, chart.moon.alt / 15) : 0
  for (let y = 0; y < h; y++) {
    const t = Math.min(1, Math.pow(Math.max(0, y) / Math.max(1, dome.horizon), 1.4))
    const row = mix(pal.skyTop, pal.skyLow, t)
    for (let x = 0; x < w; x++) {
      let col = row
      if ((phase === 'dawn' || phase === 'dusk') && pal.showOrb) {
        let dx = Math.abs(x - sunX)
        dx = Math.min(dx, w - dx)
        const g = Math.exp(-(((dx * dome.degX) / 50) ** 2)) * t * t
        col = mix(col, phase === 'dawn' ? 0xffc8a0 : 0xff9a5a, g * 0.7)
      }
      if (moonUp > 0) col = mix(col, 0x2a3c68, moonUp * 0.3)
      out[y * w + x] = col
    }
  }
  const st = c.storm
  if (st) drawThunderhead(out, st.area.slice(), w, st.x, st.top, st.bottom, pal.isDay ? 0x5a6070 : 0x262a36, pal.isDay ? 0xe8ecf2 : 0x4a5062, c.S)
  return out
}

/** How faint a star still shows, and how much of the Milky Way. */
const visibility = (c: Camp) => {
  const { pal, chart } = c
  if (pal.starAmt <= 0) return { limit: -10, galaxy: 0 }
  const phase = c.cond.phase
  if (phase === 'day') return { limit: -10, galaxy: 0 }
  if (phase !== 'night') return { limit: 1.6, galaxy: 0 }
  const moonWash = pal.showOrb && chart.moon.alt > 0 ? chart.moon.lit * Math.min(1, chart.moon.alt / 15) : 0
  return { limit: (c.kind === 'view' ? 4.6 : 5) - moonWash * 1.4, galaxy: 1 - moonWash * 0.85 }
}

/** Moves the camp on a frame: the fire, the sky and the weather. */
export const stepCamp = (c: Camp, rand: () => number = Math.random) => {
  c.tick++
  const ms = c.now()
  if (ms - c.chart.at > 30_000 || ms < c.chart.at) {
    c.chart = chartSky(c.dome, c.h, c.place, ms, c.kind === 'card')
    c.skyBase = paintSkyBase(c)
  }
  stepFire(c.fire, rand)
  moveClouds(c.clouds, c.w)
  moveGusts(c.gusts, c.w)
  const push = windPush(c.cond.wind)
  for (let i = 0; i < c.flakes.length; i++)
    if (!moveSpeck(c.drift, c.flakes[i]!, c.tick, c.columns, 0, c.rows * 2 - 1, push)) c.flakes[i] = newSpeck(c.drift, [c.flakes[i]!.color], rand, c.columns, 0, c.rows * 2 - 1, false)

  // Shooting stars, on a dark enough night.
  if (c.cond.phase === 'night' && c.pal.starAmt > 0 && rand() < c.meteorChance) {
    const speed = (1.6 + rand() * 1.6) * (c.S / 2)
    const x = rand() * c.w
    const y = rand() * c.dome.horizon * 0.55
    const life = 7 + Math.floor(rand() * 7)
    if (c.radiant && rand() < c.showerShare) {
      // A shower meteor: it streaks directly away from the radiant.
      const dx = x - c.radiant.x
      const dy = y - c.radiant.y
      const len = Math.hypot(dx, dy) || 1
      c.meteors.push({ x, y, vx: (dx / len) * speed, vy: (dy / len) * speed, age: 0, life })
    } else {
      // A sporadic meteor: any direction, slanting down.
      const dir = rand() < 0.5 ? -1 : 1
      c.meteors.push({ x, y, vx: dir * speed, vy: speed * (0.35 + rand() * 0.35), age: 0, life })
    }
  }
  for (const m of c.meteors) {
    m.x += m.vx
    m.y += m.vy
    m.age++
  }
  c.meteors = c.meteors.filter(m => m.age < m.life)

  if (c.flash > 0) c.flash--
  else if (c.cond.lightning !== 'none' && rand() < (c.cond.lightning === 'near' ? 0.02 : 0.008)) {
    c.flash = c.cond.lightning === 'near' ? 4 : 2
    const x = Math.floor(rand() * c.w)
    c.bolt = c.cond.lightning === 'near' ? makeBolt(c.w, x, 0, c.dome.horizon, c.S, rand, (bx, by) => bx >= 0 && bx < c.w && by >= 0 && by < c.h && c.sky[by * c.w + bx] === 1) : []
  }
}

/** Paints the camp's pixels for this frame over its base layer. */
export const paintCamp = (c: Camp): Uint32Array => {
  const { w, h, S, pal, chart, dome } = c
  const px = c.skyBase.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const glow = (i: number, col: number, t: number) => {
    if (i >= 0 && i < px.length && c.sky[i]) px[i] = mix(px[i]!, col, t)
  }
  const isNight = c.cond.phase === 'night'
  const vis = visibility(c)

  // The Milky Way, then the constellations' figures, then the stars and planets.
  if (vis.galaxy > 0) {
    const t = 0.34 * vis.galaxy * pal.starAmt
    for (let i = 0; i < px.length; i++) {
      const g = chart.galaxy[i]!
      if (g > 0.01 && c.sky[i]) px[i] = mix(px[i]!, 0xc4cce8, Math.min(1, g) * t)
    }
  }
  if (c.kind === 'card' && isNight && pal.starAmt >= 0.5) for (const i of chart.figures) glow(i, 0x7a8ad0, 0.2 * pal.starAmt)
  const tw = (seed: number) => {
    const v = Math.imul((seed + 1) * 2654435761, (c.tick >> 1) + 977) >>> 0
    return 0.72 + 0.28 * ((v >>> 8) / 16777216)
  }
  for (const s of [...chart.stars, ...chart.planets]) {
    if (s.mag > vis.limit) continue
    const a = Math.min(1, Math.max(0.32, (vis.limit - s.mag) / 2.2)) * Math.min(1, pal.starAmt + 0.15) * (s.seed >= 9000 ? 1 : tw(s.seed))
    // Only the bright ones show their color; faint stars just look white.
    glow(s.i, s.mag < 2.5 ? s.color : mix(s.color, 0xe4eaff, 0.65), a)
    // The brightest get a soft cross.
    if (s.mag < (c.kind === 'card' ? 1.2 : 0.4)) for (const d of [-1, 1, -w, w]) glow(s.i + d, s.color, a * 0.35)
  }

  // The Moon at its real phase, and by day the Sun.
  const disc = (x0: number, y0: number, r: number, paint: (dx: number, dy: number, d: number) => void) => {
    for (let y = Math.floor(y0 - r - 6); y <= y0 + r + 6; y++)
      for (let x = Math.floor(x0 - r - 6); x <= x0 + r + 6; x++) if (isIn(x, y) && c.sky[y * w + x]) paint(x - x0, y - y0, Math.hypot(x + 0.5 - x0, y + 0.5 - y0))
  }
  const moon = chart.moon
  if (pal.showOrb && moon.alt > -1 && c.cond.phase !== 'day' ? true : pal.showOrb && moon.alt > 3) {
    const r = c.kind === 'card' ? 4 : 2.5
    const flip = c.place.lat < 0 ? -1 : 1
    disc(moon.x, moon.y, r, (dx, dy, d) => {
      const i = Math.round(moon.y + dy) * w + Math.round(moon.x + dx)
      if (d <= r) {
        const edge = Math.sqrt(Math.max(0, r * r - dy * dy))
        const term = edge * (1 - 2 * moon.lit)
        const side = (moon.isWaxing ? 1 : -1) * flip * (dx + 0.5)
        const isLit = side > term
        const col = isLit ? (hash(Math.round(dx), Math.round(dy)) < 0.2 ? pal.moonShade : pal.moon) : mix(px[i]!, 0x3a4256, isNight ? 0.45 : 0.1)
        px[i] = c.cond.phase === 'day' ? mix(px[i]!, col, isLit ? 0.7 : 0) : col
      } else if (isNight && d < r + 6) px[i] = mix(px[i]!, pal.moonHalo, 0.35 * moon.lit * (1 - (d - r) / 6))
    })
  }
  const sun = chart.sun
  if (c.cond.phase !== 'night' && pal.showOrb && sun.alt > -1) {
    const r = c.kind === 'card' ? 4.5 : 3
    const isLow = c.cond.phase !== 'day'
    const core = isLow ? 0xffd090 : 0xfffae8
    disc(sun.x, sun.y, r, (dx, dy, d) => {
      const i = Math.round(sun.y + dy) * w + Math.round(sun.x + dx)
      if (d <= r) px[i] = core
      else if (d < r + 6) px[i] = mix(px[i]!, isLow ? 0xffb070 : 0xfff4d0, 0.5 * (1 - (d - r) / 6))
    })
  }

  // Shooting stars: a bright head and a fading trail.
  for (const m of c.meteors) {
    const fade = 1 - m.age / m.life
    const len = 8 * (S / 2)
    const n = Math.hypot(m.vx, m.vy)
    for (let k = 0; k < len; k++) {
      const x = Math.round(m.x - (m.vx / n) * k)
      const y = Math.round(m.y - (m.vy / n) * k)
      if (isIn(x, y)) glow(y * w + x, 0xf4f8ff, fade * (1 - k / len) * 0.95)
    }
  }

  paintClouds(px, c.sky, w, c.clouds, pal.cloud, pal.cloudShade, mix, S)

  // A funnel cloud, twisting down to the far hills.
  if (c.cond.isFunnel) {
    paintFunnel(px, w, w * 0.8, 0, dome.horizon - 1, S, c.tick, funnelColor(isNight), i => c.sky[i] === 1)
  }
  if (c.flash > 0) {
    for (let i = 0; i < px.length; i++) if (c.sky[i]) px[i] = mix(px[i]!, 0xe8ecff, c.flash >= 3 ? 0.32 : 0.14)
    if (c.bolt.length) paintBolt(px, w, c.bolt, c.flash >= 2 ? 1 : 0.5)
  }

  // The land and the camp, then the weather's veil, then the firelight on it all.
  for (let i = 0; i < px.length; i++) if (c.isFront[i]) px[i] = c.flash >= 3 && !c.isLamp[i] ? mix(c.front[i]!, 0xc8d0e8, 0.25) : c.front[i]!
  if (pal.fogAmt > 0) {
    for (let y = 0; y < h; y++) {
      const depth = y <= dome.horizon ? 1 : 1 - ((y - dome.horizon) / (h - dome.horizon)) * 0.6
      for (let x = 0; x < w; x++) px[y * w + x] = mix(px[y * w + x]!, pal.fog, pal.fogAmt * depth)
    }
  }
  const light = c.cond.phase === 'night' ? 0.62 : c.cond.phase === 'day' ? 0.08 : 0.32
  const strength = light * c.fire.glow
  const isFoggy = pal.fogAmt > 0.15
  for (let i = 0; i < px.length; i++) {
    const g = c.glowMap[i]!
    if (g <= 0) continue
    const t = g * strength * (c.sky[i] ? (isFoggy ? 0.8 : 0.3) : 1)
    if (t > 0.005 && !c.letter[i]) px[i] = mix(px[i]!, 0xffa04a, t)
  }

  const smoke = c.cond.phase === 'day' ? 0xd8d8dc : mixColor(0x8a8a94, 0x1a1c24, 0.3)
  paintFire(px, w, c.fire, c.fireX, c.fireBottom, smoke)
  for (const s of c.stones) px[s.i] = mix(s.c, 0xffa04a, Math.min(0.6, c.glowMap[s.i]! * strength * 1.4))

  // What falls and blows, over everything.
  paintGusts(px, w, c.gusts, pal.isDay ? 0xf0f4f8 : 0x6a7488, i => !c.letter[i])
  const push = windPush(c.cond.wind)
  // Freezing rain glazes everything it lands on.
  if (c.cond.precip === 'freezing') paintGlaze(px, c.tick, i => c.isFront[i] === 1 && !c.isLamp[i] && c.glowMap[i]! < 0.5 && !c.letter[i], !pal.isDay)
  const look = { S, far: pal.speckFar, isHeavy: c.cond.intensity === 'heavy', isIcy: c.cond.precip === 'freezing', tail: [0.2 - push * 1.2, -1], push } as const
  const putSpeck = (x: number, y: number, col: number, t: number) => {
    if (isIn(x, y)) px[y * w + x] = t >= 1 ? col : mix(px[y * w + x]!, col, t)
  }
  for (const f of c.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isIn(x, y) || c.drift === 'none') continue
    if (c.drift === 'firefly') {
      const t = speckGlow(c.drift, f, c.tick)
      if (t > 0 && y > dome.horizon - 4 * S) px[y * w + x] = mix(px[y * w + x]!, f.color, t)
    } else if (c.drift === 'butterfly') {
      paintButterfly((bx, by, t) => isIn(bx, by) && by > dome.horizon - 6 * S && (px[by * w + bx] = mix(px[by * w + bx]!, f.color, t)), { ...f, x, y }, c.tick)
    } else if (paintSpeck(c.drift, f, x, y, look, putSpeck)) {
      continue
    } else {
      const col = c.drift === 'petal' || c.drift === 'leaf' ? c.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), f.color) : f.color
      px[y * w + x] = mix(px[y * w + x]!, col, f.isNear ? 0.95 : 0.6)
    }
  }

  // The title over it all, warm with firelight at the bottom.
  for (let i = 0; i < px.length; i++) {
    if (!c.letter[i]) continue
    px[i] = mix(0xfff4e0, 0xffb060, Math.min(1, Math.floor(i / w) / (h * 0.26)))
    if (i + w + 1 < px.length && !c.letter[i + w + 1]) px[i + w + 1] = 0x120c10
  }
  return px
}

/** The camp's pixels as the terminal's cells. */
export const campCells = (c: Camp, px: Uint32Array) => toCellsFine(c.columns, c.rows, px)

/** Where a point of the sky lands on the picture, for tests and previews. */
export const whereInSky = (c: Camp, alt: number, az: number) => project(c.dome, alt, az)
