// The view from the station's cupola: the Earth's curve below, space above, the atmosphere
// glowing along the limb. The ground is wherever the real ISS is over right now, lit by
// the real sun, so a sunrise or sunset sweeps through about every 45 minutes. Your own
// weather shows when the station passes near you; the aurora when it's far north or south.
//
// Also the welcome card: the station itself against the Earth, with the title in space.

import { cloudAt, earthAt } from './earth'
import { distance, station, travel, weatherBelow } from './orbit'
import type { Conditions } from './shared/conditions'
import { sunAt } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, SCALE, toCellsFine } from './shared/pixels'
import type { Where } from './shared/theme'

/** How far ahead the horizon is from the station's height, in km. */
const HORIZON_KM = 2300
/** How near you the station must pass for your weather to show below it, in km. */
const NEAR_KM = 900
/** The Earth is redrawn every this many frames: it moves slowly, and it's the costly part. */
const EARTH_EVERY = 8

const FRAME = 0x9aa0aa
const FRAME_DARK = 0x5a5e66
const BOLT = 0xc8ccd4
const PANEL = 0x24272e

/** The ISS cupola's state: the window frames, the Earth below where the station is, and the sky beyond. */
export type Cupola = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  cond: Conditions
  /** The weather on the ground in view: the live weather under the station, or yours. */
  wx: Conditions
  /** A weather picked to preview: shown under the station, in place of the live weather. */
  isPreview: boolean
  where: Where | undefined
  /** The window's frame and the panel; 1 where they are. */
  solid: Uint8Array
  frame: Uint32Array
  /** The last Earth and sky drawn. */
  earth: Uint32Array
  /** Thick cloud pixels on the night side, where lightning may flash. */
  storms: number[]
  top: number
  bottom: number
  /** Where the limb crosses each column. */
  limb: Int32Array
  stars: { x: number; y: number; phase: number }[]
  /** The pen drifting about the cabin. */
  pen: { x: number; y: number; vx: number; vy: number; turn: number }
  flashes: { i: number; age: number }[]
  /** The welcome card: no frame, the station drawn in space, the title across the top. */
  card: { title: string; letter: Uint8Array; hasTitle: boolean } | undefined
  tick: number
  /** Real time can be pinned, for previews. */
  now: () => number
}

const hash = (n: number) => {
  const x = Math.imul(n ^ (n >>> 15), 2246822519)
  return ((x ^ (x >>> 13)) >>> 0) / 4294967296
}

/** The cupola at a size, for the conditions below, with a title for the card. */
export const makeCupola = (
  columns: number,
  rows: number,
  cond: Conditions,
  where?: Where,
  opts: { title?: string; now?: () => number; S?: number; isPreview?: boolean } = {},
): Cupola => {
  const S = opts.S ?? SCALE
  const w = columns * S
  const h = rows * 2 * S
  const isCard = opts.title !== undefined
  const top = isCard ? 0 : 2 * S
  const bottom = isCard ? h - 1 : h - 3 * S - 1
  const span = bottom - top
  const solid = new Uint8Array(w * h)
  const frame = new Uint32Array(w * h)
  const at = (x: number, y: number) => y * w + x

  // The limb: highest in the middle, falling away to the sides with the Earth's curve.
  const limb = new Int32Array(w)
  const limbTop = top + Math.round(span * (isCard ? 0.55 : 0.46))
  for (let x = 0; x < w; x++) {
    const u = (x - w / 2) / (w / 2)
    limb[x] = Math.round(limbTop + u * u * span * (isCard ? 0.16 : 0.22))
  }

  if (!isCard) {
    // The cupola's frame: a heavy bolted rim, struts between the panes, and a control panel.
    const panes = Math.max(1, Math.round(columns / 50))
    const struts = new Set<number>()
    for (let k = 0; k < 2 * S; k++) {
      struts.add(k)
      struts.add(w - 1 - k)
    }
    for (let i = 1; i < panes; i++) {
      const px = Math.round((w * i) / panes)
      for (let k = -S; k < S; k++) struts.add(px + k)
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let c: number | undefined
        if (y >= h - 3 * S) c = y === h - 3 * S ? FRAME_DARK : PANEL
        else if (y < 2 * S) c = y === 2 * S - 1 ? FRAME_DARK : FRAME
        else if (struts.has(x)) c = struts.has(x + 1) ? FRAME : FRAME_DARK
        if (c === undefined) continue
        // Bolts along the rims.
        if ((y === S - 1 || y === h - 3 * S + S) && x % (8 * S) === 4 * S) c = BOLT
        frame[at(x, y)] = c
        solid[at(x, y)] = 1
      }
    }
  }

  const stars: Cupola['stars'] = []
  for (let i = 0; i < Math.round((w * span) / (30 * S * S)); i++) {
    const x = Math.floor(hash(i * 2 + 1) * w)
    const y = top + Math.floor(hash(i * 2 + 2) * span * 0.9)
    stars.push({ x, y, phase: hash(i * 7 + 3) * Math.PI * 2 })
  }

  let card: Cupola['card']
  if (isCard) {
    const letter = new Uint8Array(w * h)
    const chars = (opts.title ?? '').toUpperCase().split('')
    const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
    let f = 0
    for (let k = 1; k <= 6 * S; k++) if (7 * k <= span * 0.3 && widthAt(k) <= w * 0.5) f = k
    if (f > 0 && chars.length) {
      let x = Math.round(w * 0.05)
      for (const ch of chars) {
        const g = glyph(ch)
        for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < g[0]!.length; gx++) {
          if (g[gy]![gx] !== '#') continue
          for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) {
            const lx = x + gx * f + xx
            const ly = 2 * S + gy * f + yy
            if (lx < w && ly < h) letter[at(lx, ly)] = 1
          }
        }
        x += g[0]!.length * f + f
      }
    }
    card = { title: opts.title ?? '', letter, hasTitle: f > 0 }
  }

  return {
    columns,
    rows,
    S,
    w,
    h,
    cond,
    wx: cond,
    isPreview: opts.isPreview === true,
    where,
    solid,
    frame,
    earth: new Uint32Array(w * h),
    storms: [],
    top,
    bottom,
    limb,
    stars,
    pen: { x: w * 0.3, y: top + span * 0.6, vx: 0.05 * S, vy: -0.012 * S, turn: 0 },
    flashes: [],
    card,
    tick: -1,
    now: opts.now ?? Date.now,
  }
}

/** Redraws the Earth and the sky behind the glass for where the station is now. */
const drawEarth = (c: Cupola) => {
  const { w, S, top, bottom } = c
  const ms = c.now()
  const month = new Date(ms).getUTCMonth()
  const iss = station(ms)
  const at = (x: number, y: number) => y * w + x
  const sunHere = sunAt(iss.lat, iss.lon, ms).elevation
  // The weather on the ground below: the live weather under the station, wherever it is;
  // until that has come in, yours, when the station is near enough for the ground to be yours.
  // A weather picked to preview shows under the station at once.
  const below = c.isPreview ? undefined : weatherBelow()
  const wx: Conditions = below ? { ...c.cond, ...below } : c.cond
  const spot = below || c.isPreview ? iss : c.where
  c.wx = wx
  const isNearYou = spot !== undefined && distance(iss, spot) < HORIZON_KM + NEAR_KM
  const yourCover = wx.cloud === 'overcast' || wx.precip !== 'none' ? 0.9 : wx.cloud === 'partly' ? 0.5 : 0.12
  const isSnowing = wx.precip === 'snow' || wx.precip === 'mix'
  c.storms = []

  for (let x = 0; x < w; x++) {
    const ly = c.limb[x]!
    const u = (x - w / 2) / (w / 2)
    for (let y = top; y <= bottom; y++) {
      const i = at(x, y)
      if (y < ly) {
        // Space, and the thin bright line of the atmosphere just above the limb.
        const above = ly - y
        let col = mix(0x02030a, 0x070b1e, Math.max(0, 1 - above / (bottom - top)))
        if (above <= 3 * S) {
          const t = 1 - (above - 1) / (3 * S)
          const glow = sunHere > 8 ? 0x6ab0ff : sunHere > -8 ? (above < 2 * S ? 0xff7a3a : 0x6a3aa0) : 0x2e7a52
          col = mix(col, glow, t * (sunHere > -8 ? 0.85 : 0.35))
        }
        c.earth[i] = col
        continue
      }
      // The ground: nearest at the bottom, the horizon at the limb, widening with distance.
      const t = Math.min(1, (y - ly + 1) / Math.max(1, bottom - ly + 1))
      const along = HORIZON_KM * (1 - t) ** 1.7
      const across = u * (600 + along * 0.85)
      const p = travel(travel(iss, iss.heading, along), iss.heading + 90, across)
      const near = isNearYou && spot ? distance(p, spot) < NEAR_KM : false
      const s = earthAt(p.lat, p.lon, ms, month, near ? yourCover : undefined, near && isSnowing, t)
      // Haze thickens toward the horizon.
      const haze = (1 - t) ** 4 * 0.7
      c.earth[i] = mix(s.color, s.light > 0.3 ? 0x8ab8f0 : 0x0a1020, haze)
      if (s.light < 0.25 && s.cloud > 0.75 && (near ? wx.lightning !== 'none' : Math.abs(p.lat) < 25)) c.storms.push(i)
    }
  }
}

/** One frame on. */
export const stepCupola = (c: Cupola, rand: () => number = Math.random) => {
  c.tick++
  if (c.tick % EARTH_EVERY === 0) drawEarth(c)
  // Lightning: in the storms below the station, and the tropics' storms at night.
  for (const f of c.flashes) f.age++
  c.flashes = c.flashes.filter(f => f.age < 3)
  if (c.storms.length && rand() < (c.wx.lightning !== 'none' ? 0.12 : 0.03)) c.flashes.push({ i: c.storms[Math.floor(rand() * c.storms.length)]!, age: 0 })
  const p = c.pen
  p.x += p.vx
  p.y += p.vy
  p.turn += 0.01
  if (p.x < 0) p.x += c.w
  if (p.x > c.w) p.x -= c.w
  if (p.y < c.top + 4 * c.S || p.y > c.bottom - 4 * c.S) p.vy = -p.vy
}

/** The current frame as pixels. */
export const paintCupola = (c: Cupola): Uint32Array => {
  if (c.tick < 0) stepCupola(c)
  const { w, h, S } = c
  const px = c.earth.slice()
  const at = (x: number, y: number) => y * w + x
  const ms = c.now()
  const iss = station(ms)
  const isGlass = (x: number, y: number) => x >= 0 && x < w && y >= c.top && y <= c.bottom && !c.solid[at(x, y)]

  // Stars, twinkling only a little: there's no air up here to make them twinkle.
  for (const s of c.stars) {
    if (s.y >= c.limb[s.x]! - 3 * S) continue
    const t = 0.75 + 0.25 * Math.sin(c.tick * 0.02 + s.phase * 5)
    px[at(s.x, s.y)] = mix(px[at(s.x, s.y)]!, 0xe8ecff, t * (s.phase > 4 ? 0.9 : 0.5))
  }

  // The aurora, far north or south on the night side, as bright as the K index says.
  const sunHere = sunAt(iss.lat, iss.lon, ms).elevation
  const reach = Math.max(0, Math.min(1, (Math.abs(iss.lat) - 40) / 14))
  if (sunHere < -8 && reach > 0) {
    const strength = reach * Math.max(0.2, Math.min(1, (iss.kp - 1) / 5))
    for (let x = 0; x < w; x++) {
      const ly = c.limb[x]!
      // Folded curtains, with fine vertical rays rippling along them.
      const fold = 0.5 + 0.5 * Math.sin(x / (11 * S) + c.tick * 0.02 + Math.sin(x / (29 * S)) * 2)
      const rays = 0.65 + 0.35 * Math.sin(x * 1.7 + c.tick * 0.09)
      const tall = Math.round((ly - c.top) * 0.85 * strength * fold * rays)
      for (let k = 0; k < tall; k++) {
        const y = ly - 2 * S - k
        if (!isGlass(x, y)) continue
        const t = k / Math.max(1, tall)
        const col = t < 0.65 ? 0x4aff9a : mix(0x4aff9a, 0xb04aff, (t - 0.65) / 0.35)
        px[at(x, y)] = mix(px[at(x, y)]!, col, ((1 - t) * 0.7 + 0.1) * (0.4 + 0.6 * strength) * rays)
      }
    }
  }

  // Lightning lighting up the clouds from inside.
  for (const f of c.flashes) {
    const x0 = f.i % w
    const y0 = (f.i - x0) / w
    for (let dy = -2 * S; dy <= 2 * S; dy++) {
      for (let dx = -3 * S; dx <= 3 * S; dx++) {
        const x = x0 + dx
        const y = y0 + dy
        const d = Math.hypot(dx / 1.5, dy)
        if (!isGlass(x, y) || d > 2 * S) continue
        px[at(x, y)] = mix(px[at(x, y)]!, 0xe8e0ff, (1 - d / (2 * S)) * (f.age === 0 ? 0.85 : 0.4))
      }
    }
  }

  if (c.card) {
    drawStation(px, c, sunHere > -4)
    for (let i = 0; i < px.length; i++) {
      if (!c.card.letter[i]) continue
      const y = Math.floor(i / w)
      px[i] = mix(0xffffff, 0x9ad8ff, Math.min(1, (y - 2 * S) / (c.h * 0.3)))
      const sh = i + w + 1
      if (sh < px.length && !c.card.letter[sh]) px[sh] = 0x0a0d18
    }
    return px
  }

  // The frame and the panel, its lights blinking.
  for (let i = 0; i < px.length; i++) if (c.solid[i]) px[i] = c.frame[i]!
  const panelY = h - 2 * S + Math.floor(S / 2)
  for (let k = 0; k * 6 * S + 4 * S < w; k++) {
    const x = k * 6 * S + 4 * S
    const kind = hash(k * 13 + 5)
    const on = kind < 0.5 ? true : kind < 0.8 ? Math.floor(c.tick / 6 + k) % 2 === 0 : Math.floor(c.tick / 20 + k) % 3 === 0
    const col = kind < 0.5 ? 0x4aff7a : kind < 0.8 ? 0xffb04a : 0xff4a4a
    for (let d = 0; d < S; d++) px[at(x + d, panelY)] = on ? col : mix(col, PANEL, 0.75)
  }
  // A pen floating by in front of the glass, slowly turning.
  const p = c.pen
  for (let k = -2 * S; k <= 2 * S; k++) {
    const x = Math.round(p.x + Math.cos(p.turn) * k)
    const y = Math.round(p.y + Math.sin(p.turn) * k * 0.5)
    if (isGlass(x, y)) px[at(x, y)] = k > 1.2 * S ? 0xf0f0f0 : k < -1.6 * S ? 0x2a2a2e : 0x3a6ad8
  }
  return px
}

/**
 * The station on the welcome card, in the ISS's own proportions: a truss about as long as
 * its solar wings are tall, two pairs of wings at each end, the pressurized modules running
 * crosswise through the middle with a ship docked at the end, and white radiators. Lit by
 * the sun when it's up, in silhouette when it isn't.
 */
const drawStation = (px: Uint32Array, c: Cupola, isLit: boolean) => {
  const { w, S } = c
  const at = (x: number, y: number) => y * w + x
  const put = (x: number, y: number, col: number) => {
    if (x >= 0 && x < w && y >= 0 && y < c.h) px[at(x, y)] = isLit ? col : mix(col, 0x05060c, 0.72)
  }
  const cx = Math.round(w * 0.72)
  const cy = Math.round(c.top + (c.bottom - c.top) * 0.3)
  const half = 15 * S
  // Solar wings: two pairs at each end of the truss, gold cells in a dark grid.
  for (const ox of [-half + S, -half + 5 * S, half - 5 * S, half - S]) {
    const x0 = cx + ox - Math.floor(1.5 * S)
    for (const side of [-1, 1]) {
      for (let k = 2; k <= 9 * S; k++) {
        const y = cy + side * k
        for (let x = x0; x < x0 + 3 * S; x++) {
          const isGrid = (x - x0) % Math.max(2, S) === 0 || k % (2 * S) === 0
          put(x, y, isGrid ? 0x3a2a14 : (x + k) % 5 === 0 ? 0xe8b048 : 0xc8902e)
        }
      }
    }
  }
  // The truss.
  for (let x = cx - half; x <= cx + half; x++) {
    put(x, cy, 0xc8ccd4)
    put(x, cy + 1, x % 3 === 0 ? 0x6a6e76 : 0x8a8e96)
  }
  // Radiators: white panels hanging off the truss either side of the middle.
  for (const ox of [-8 * S, 7 * S]) for (let k = 2; k <= 4 * S; k++) for (let x = cx + ox; x < cx + ox + 2 * S; x++) put(x, cy + k, k % S === 0 ? 0xc8ccd4 : 0xf0f2f6)
  // The modules, crosswise through the middle: white cylinders with seams, a node either side.
  for (let y = cy - 5 * S; y <= cy + 7 * S; y++) {
    for (let x = cx - Math.floor(1.5 * S); x < cx + Math.ceil(1.5 * S); x++) {
      const edge = x === cx - Math.floor(1.5 * S) ? 0xffffff : x === cx + Math.ceil(1.5 * S) - 1 ? 0xb8bcc4 : 0xe8eaee
      put(x, y, (y - cy) % (3 * S) === 0 ? 0xc8ccd4 : edge)
    }
  }
  for (const ox of [-3 * S, 2 * S]) for (let y = cy - 3 * S; y < cy - S; y++) for (let x = cx + ox; x < cx + ox + S; x++) put(x, y, 0xd8dae0)
  // A ship docked at the end.
  for (let y = cy + 7 * S + 1; y <= cy + 9 * S; y++) for (let x = cx - S; x <= cx + S - 1; x++) put(x, y, y === cy + 9 * S ? 0x2a2a30 : 0xd8d8dc)
}

/** The Earth and its clouds, for tests and previews. */
export { cloudAt }

/** The cupola's pixels as the terminal's cells. */
export const cupolaCells = (c: Cupola, px: Uint32Array) => toCellsFine(c.columns, c.rows, px)
