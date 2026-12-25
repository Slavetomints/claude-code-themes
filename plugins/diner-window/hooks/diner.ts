// The Diner theme's scene: an all-night diner seen from the aisle, drawn two ways (a strip
// above the prompt and the welcome card). Red booths under a long window onto the street, the
// diner's own neon sign hanging in the glass (so it reads backwards from in here), coffee and
// a slice of the season's pie on the table; to the right, the counter with its stools, the
// kitchen behind the pass and a waitress who walks the length of it.
//
// The street follows the real weather, season and time of day. By day the neon is off and the
// street is busy; after dark the room is lit by the sign, the kitchen and the lamps.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { makeGlow } from './shared/fire'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { amountOf, drawIcicles, drawPile, isRainy, isSnowy, makeDrops, makeSkyWeather, moveDrops, openAir, paintDrops, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { Drop, SkyWeather } from './shared/weather-fx'
import { FILLINGS, INKS, LARGE, SMALL } from './sprites'
import type { Sprite, Sprites } from './sprites'

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

/** A box in pixels: its first and last column and row, all inside it. */
export type Box = { x0: number; y0: number; x1: number; y1: number }

/** A car on the street: its lane, where it is, which way and how fast, its color. */
export type Car = { x: number; lane: 0 | 1; dir: 1 | -1; speed: number; color: number }

/** Someone walking along the near sidewalk. */
export type Walker = { x: number; dir: 1 | -1; speed: number; coat: number; step: number }

/** Someone on their feet behind the counter: where, which way, how long they stand still, and how far they go. */
export type Pacer = { x: number; dir: 1 | -1; wait: number; x0: number; x1: number; foot: number }

/** A lit pixel of the sign in the window, and which of its letters it belongs to. */
export type Tube = { i: number; letter: number }

/** The diner's state: the room, the window and its street, the neon, the traffic and the staff. */
export type Diner = {
  kind: Kind
  columns: number
  rows: number
  S: number
  w: number
  h: number
  season: Season
  cond: Conditions
  title: string
  hasTitle: boolean
  /** The room with the sign's light on it, and without, for when a letter buzzes out. */
  base: Uint32Array
  unlit: Uint32Array
  /** The pixels the sign's light reaches. */
  signLit: Int32Array
  /** The window's glass, where the street shows. */
  glass: Uint8Array
  glassAt: Int32Array
  outdoors: Uint32Array
  open: Uint8Array
  win: Box
  /** Rows in the window: the far sidewalk, the road's two lanes (where the wheels run), the near sidewalk. */
  street: { farWalk: number; road: number; farLane: number; nearLane: number; nearWalk: number }
  skyWx: SkyWeather | undefined
  fall: Fall | undefined
  drops: Drop[]
  cars: Car[]
  walkers: Walker[]
  /** The DINER sign, backwards in the glass, and the soft light round it. */
  tubes: Tube[]
  halo: Int32Array
  letters: number
  /** Frames each letter stays dark, when it buzzes out. */
  flicker: number[]
  /** The road wet enough to mirror the neon and the headlights. */
  isWet: boolean
  /** Where the coffee's steam rises from. */
  cups: { x: number; y: number }[]
  waitress: Pacer
  /** The kitchen behind the pass, and the cook in it; none when there's no room for it. */
  kitchen: Box | undefined
  cook: Pacer
  /** What stands in front of the waitress and the cook. */
  front: Int32Array
  /** How dark the room is, 0 by day to about 0.8 at night. */
  dark: number
  /** How bright the sign is: off on a clear day, on after dark and in gloomy weather. */
  neon: number
  isNight: boolean
  isDay: boolean
  flash: number
  tick: number
}

/** The card's title. */
export type DinerOptions = { title?: string }

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

const SIGN_TEXT = 'DINER'
const NEON = { tube: 0xff5a92, off: 0xf4e4ea, glow: 0xff2e74 } as const
const TITLE = { tube: 0x5af0e4, off: 0xd8ece8, glow: 0x22c8c0 } as const
const CHROME = { light: 0xe8ecf2, mid: 0xb2b8c2, dark: 0x6c727e } as const
const VINYL = { roll: 0xf0646c, light: 0xd83a46, face: 0xbc2834, seam: 0x8c1a26 } as const
const ROOM = { band: 0x1f4a50, wall: 0xe6d9ba, panel: 0x74b4ac, panelLine: 0x5f9f98, tile: 0x57aaa2, tileAlt: 0x4f9f98, tableTop: 0xcfe2da, black: 0x1c1c22, white: 0xe6e6e0 } as const
const KITCHEN = { wall: 0xf2c078, steel: 0xc89a5c, shelf: 0x9a6a3a } as const
const DARK = 0x0c0a18
const LAMP = 0xffd694
const CAR_COLORS = [0xc83a32, 0x3a74c8, 0xe8e4dc, 0x5e6a80, 0xe8c040, 0x3a9a8a, 0xd8784a] as const
const COATS = [0x3a4a8a, 0x8a3a3a, 0x2a2a30, 0xc8a060, 0x4a7a5a] as const
const WALLS = [0xb8785a, 0xa8a090, 0x8a6a5a, 0xc8b090, 0x6a7a8a] as const
const AWNINGS = [0xc83a32, 0x2a7a56, 0x2a5a9a, 0xe8c040] as const
const SHOP_NEON = [0x3ae0e8, 0xffa03a, 0x7aff8a, 0xc87aff] as const

/** A light multiplied into a color, as paint under a colored lamp. */
const under = (c: number, light: number) =>
  (Math.min(255, (((c >> 16) & 0xff) * ((light >> 16) & 0xff)) / 220) << 16) | (Math.min(255, (((c >> 8) & 0xff) * ((light >> 8) & 0xff)) / 220) << 8) | Math.min(255, ((c & 0xff) * (light & 0xff)) / 220)

/** How dark the room is for the light outside: the lamps never fully beat a night or a storm. */
const darkOf = (c: Conditions) => {
  if (c.phase === 'night') return 0.74
  if (c.phase !== 'day') return 0.46
  if (c.lightning === 'near') return 0.4
  return c.cloud === 'overcast' || c.haze === 'fog' ? 0.24 : 0
}

/** The diner at a size, for the season and the conditions. */
export const makeDiner = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'night' }, opts: DinerOptions = {}, S = SCALE): Diner => {
  const w = columns * S
  const h = rows * 2 * S
  const phase = cond.phase
  const dark = darkOf(cond)
  const nobody = (): Pacer => ({ x: -100, dir: 1, wait: 30, x0: -100, x1: -100, foot: 0 })
  const d: Diner = {
    kind,
    columns,
    rows,
    S,
    w,
    h,
    season,
    cond,
    title: opts.title ?? '',
    hasTitle: false,
    base: new Uint32Array(w * h),
    unlit: new Uint32Array(0),
    signLit: new Int32Array(0),
    glass: new Uint8Array(w * h),
    glassAt: new Int32Array(0),
    outdoors: new Uint32Array(w * h),
    open: new Uint8Array(w * h),
    win: { x0: 0, y0: 0, x1: 0, y1: 0 },
    street: { farWalk: 0, road: 0, farLane: 0, nearLane: 0, nearWalk: 0 },
    skyWx: undefined,
    fall: undefined,
    drops: [],
    cars: [],
    walkers: [],
    tubes: [],
    halo: new Int32Array(0),
    letters: SIGN_TEXT.length,
    flicker: Array.from({ length: SIGN_TEXT.length }, () => 0),
    isWet: isRainy(cond) || cond.precip === 'sleet' || cond.lightning === 'near',
    cups: [],
    waitress: nobody(),
    kitchen: undefined,
    cook: nobody(),
    front: new Int32Array(0),
    dark,
    neon: phase === 'night' ? 1 : phase === 'day' ? (dark > 0 ? 0.7 : 0) : 0.9,
    isNight: phase === 'night',
    isDay: phase === 'day',
    flash: 0,
    tick: 0,
  }
  build(d)
  // The street has traffic from the first frame.
  const rand = rng(29 + columns)
  const busy = Math.max(1, Math.round(((d.win.x1 - d.win.x0) / 160) * (d.isDay ? 3 : d.isNight ? 1 : 2)))
  for (let k = 0; k < busy; k++) d.cars.push(newCar(d, rand, true))
  for (let k = 0; k < (d.isDay ? 3 : d.isNight ? 0 : 1); k++) d.walkers.push(newWalker(d, rand, true))
  return d
}

/** Draws everything that holds still: the room, the booths, the counter and the street. */
const build = (d: Diner) => {
  const { w, h, S, kind, base, columns, season } = d
  const isCard = kind === 'card'
  const art: Sprites = isCard ? LARGE : SMALL
  // The room is laid out in blocks, half a terminal cell each, so its edges come out crisp.
  const tall = d.rows * 2
  // Lit things keep their color when the room goes dark.
  const lit = new Uint8Array(w * h)
  // The food and the guests stay a little brighter than the room, so they still read at night.
  const lifted = new Uint8Array(w * h)
  const front: number[] = []
  const block = (bx: number, by: number, c: number, isLit = false, isFront = false, isLifted = false) => {
    if (bx < 0 || by < 0 || bx >= columns || by >= tall) return
    for (let y = by * S; y < by * S + S; y++)
      for (let x = bx * S; x < bx * S + S; x++) {
        const i = y * w + x
        base[i] = c
        lit[i] = isLit ? 1 : 0
        lifted[i] = isLifted ? 1 : 0
        d.glass[i] = 0
        if (isFront) front.push(i)
      }
  }
  const box = (x0: number, y0: number, x1: number, y1: number, c: number | ((x: number, y: number) => number), isLit = false, isFront = false) => {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) block(x, y, typeof c === 'number' ? c : c(x, y), isLit, isFront)
  }
  const inks: Record<string, number> = { ...INKS, f: FILLINGS[season].face, v: FILLINGS[season].shade }
  /** A sprite with its feet on row `foot` (the row under it). */
  const stamp = (s: Sprite, bx: number, foot: number, isFront = false, swap: Record<string, number> = {}) => {
    for (const [r, line] of s.entries())
      for (const [k, ch] of [...line].entries()) {
        const c = swap[ch] ?? inks[ch]
        if (c !== undefined) block(bx + k, foot - s.length + r, c, false, isFront, true)
      }
  }
  const wide = (s: Sprite) => Math.max(...s.map(line => line.length))

  // The card's title sits on the dark band above the window, as big as fits.
  const split = Math.round(columns * 0.64)
  const chars = isCard && d.title ? [...d.title.toUpperCase()] : []
  const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  const titleF = [S, 1].find(f => chars.length > 0 && 7 * f <= h * 0.23 && widthAt(f) <= split * S * 0.92) ?? 0
  d.hasTitle = titleF > 0
  const titleRow = 1
  const bandBottom = titleF > 0 ? titleRow + Math.ceil((7 * titleF) / S) + 1 : isCard ? 2 : 0

  // Rows, from the floor up. The furniture keeps its size; the window takes what's left.
  const floorY = tall - (isCard ? 3 : tall >= 20 ? 2 : 1)
  const tableY = floorY - (isCard ? 6 : 4)
  const benchTop = tableY - (isCard ? 6 : 4)
  const winTop = bandBottom + 1
  const winBottom = tableY - (isCard ? 5 : 3)
  const counterY = tableY - (isCard ? 3 : 2)

  // The walls: a dark band along the top, cream, then the panels under a strip of chrome.
  const soffit = Math.min(bandBottom, 3)
  box(0, 0, split, bandBottom, ROOM.band)
  box(split, 0, columns, soffit, ROOM.band)
  box(0, bandBottom, split, floorY, ROOM.wall)
  box(0, winBottom + 2, split, floorY, (x, _y) => (x % (isCard ? 6 : 4) === 0 ? ROOM.panelLine : ROOM.panel))
  box(split, soffit, columns, floorY, (x, y) => ((x >> 1) + (isCard ? y >> 1 : y)) % 2 ? ROOM.tile : ROOM.tileAlt)
  const tileW = isCard ? 3 : 2
  box(0, floorY, columns, tall, (x, y) => ((Math.floor(x / tileW) + y - floorY) % 2 ? ROOM.black : ROOM.white))

  // The window: one long run of glass in chrome, with a mullion between panes.
  const gx0 = isCard ? 3 : 2
  const gx1 = split - (isCard ? 5 : 3)
  const span = gx1 - gx0 + 1
  const glassRows = winBottom - winTop + 1
  const panes = Math.max(1, Math.floor(span / Math.max(34, glassRows * 1.8)))
  const bars = Array.from({ length: panes - 1 }, (_, k) => gx0 + Math.round((span * (k + 1)) / panes))
  box(gx0 - 1, winTop - 1, gx1 + 2, winBottom + 2, (x, y) => (y < winTop || x < gx0 ? CHROME.light : CHROME.mid))
  d.win = { x0: gx0 * S, y0: winTop * S, x1: (gx1 + 1) * S - 1, y1: (winBottom + 1) * S - 1 }
  for (let y = winTop; y <= winBottom; y++)
    for (let x = gx0; x <= gx1; x++) {
      if (bars.includes(x)) continue
      for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) d.glass[(y * S + yy) * w + x * S + xx] = 1
    }
  const paneAt = (k: number) => ({ x0: k === 0 ? gx0 : bars[k - 1]! + 1, x1: k === panes - 1 ? gx1 : bars[k]! - 1 })
  const signPane = Math.floor((panes - 1) / 2)
  const sign = paneAt(signPane)

  // The booths, one under each stretch of window: a bench at either end, a table between.
  const backW = isCard ? 3 : 2
  const seatW = isCard ? 9 : 6
  const booths = Math.max(1, Math.round(span / (isCard ? 62 : 40)))
  const seatY = tableY + (isCard ? 2 : 1)
  const signX = (sign.x0 + sign.x1) / 2
  const mine = Math.min(booths - 1, Math.max(0, Math.floor(((signX - gx0) * booths) / span)))
  const tables: { x0: number; x1: number; isMine: boolean }[] = []
  for (let b = 0; b < booths; b++) {
    const x0 = gx0 - 1 + Math.round(((span + 2) * b) / booths)
    const x1 = gx0 - 1 + Math.round(((span + 2) * (b + 1)) / booths)
    const isRoomy = x1 - x0 >= (backW + seatW) * 2 + 8
    const seat = isRoomy ? seatW : Math.max(2, Math.floor((x1 - x0) / 6))
    for (const side of [0, 1]) {
      const back = side ? x1 - backW : x0
      const from = side ? x1 - backW - seat : x0 + backW
      box(back, benchTop, back + backW, floorY, (x, y) => (y === benchTop ? VINYL.roll : (side ? x === back + backW - 1 : x === back) ? VINYL.light : (y - benchTop) % 3 === 0 && isCard ? VINYL.seam : VINYL.face))
      box(from, seatY, from + seat, floorY, (_x, y) => (y === seatY ? VINYL.light : y < floorY - 1 ? VINYL.face : VINYL.seam))
    }
    // The table: pale formica, a ribbed chrome edge, one chrome leg.
    const reach = isRoomy ? Math.max(1, Math.floor(seat / 3)) : 0
    const t0 = x0 + backW + seat - reach
    const t1 = x1 - backW - seat + reach
    if (t1 - t0 < 4) continue
    const mid = Math.round((t0 + t1) / 2)
    box(mid - 1, tableY + 2, mid + 1, floorY, (x, _y) => (x === mid - 1 ? CHROME.light : CHROME.dark))
    box(mid - (isCard ? 4 : 3), floorY - 1, mid + (isCard ? 4 : 3), floorY, CHROME.mid)
    box(t0, tableY, t1, tableY + 1, ROOM.tableTop)
    box(t0, tableY + 1, t1, tableY + 2, (x, _y) => (x % 2 ? CHROME.light : CHROME.mid))
    tables.push({ x0: t0, x1: t1, isMine: b === mine })
  }
  // What's on them: at yours, coffee and the season's pie; a shake and a burger at the next.
  for (const [n, t] of tables.entries()) {
    const room = t.x1 - t.x0
    const meal = t.isMine || n % 2 === mine % 2 ? [art.pie, art.condiments, art.mug] : [art.burger, art.condiments, art.shake]
    const order = [meal[2]!, meal[0]!, meal[1]!]
    // The coffee first, then the plate, then the condiments, as many as the table has room for.
    let fits = order.length
    const need = (k: number) => order.slice(0, k).reduce((sum, s) => sum + wide(s) + 2, 0)
    while (fits > 1 && need(fits) > room) fits--
    const shown = meal.filter(s => order.indexOf(s) < fits)
    const gap = (room - shown.reduce((sum, s) => sum + wide(s), 0)) / (shown.length + 1)
    let x = t.x0 + gap
    for (const s of shown) {
      const bx = Math.round(x)
      stamp(s, bx, tableY)
      if (s === art.mug) d.cups.push({ x: (bx + Math.floor(wide(s) * 0.35)) * S, y: (tableY - s.length) * S - 1 })
      x += wide(s) + gap
    }
  }

  // The counter: a steel front, a white top, the stools along it.
  const cx = split + 1
  box(cx, counterY, columns, counterY + 1, ROOM.tableTop)
  box(cx, counterY + 1, columns, counterY + 2, CHROME.light)
  box(cx, counterY + 2, columns, floorY, (x, y) => (y === floorY - 1 ? CHROME.dark : x % (isCard ? 4 : 3) === 0 ? 0x8a909c : 0xa4aab6))
  box(split, winTop - 1, split + 1, floorY, CHROME.dark)
  // On the wall behind it, left to right while there's room: the menu, the pass, the clock.
  const wallY = isCard ? soffit + 2 : 2
  const wallEnd = columns - 2
  const fixtures = isCard ? { menuW: 16, menuH: 9, passW: 20, passH: 9, clock: 7 } : { menuW: 11, menuH: 5, passW: 15, passH: 5, clock: 5 }
  // A tall card hangs them lower, so they stay above people's heads and not up at the ceiling.
  const hangY = wallY + (isCard ? Math.max(0, Math.floor((counterY - wallY - fixtures.menuH - art.waitress.length) / 2)) : 0)
  let fx = cx + 2
  const lamps: { x: number; y: number; rx: number; ry: number; color: number; amount: number }[] = []
  if (fx + fixtures.passW <= wallEnd) {
    // The pass: the bright kitchen through a gap in the wall, tickets along the rail.
    const { passW, passH } = fixtures
    box(fx, hangY, fx + passW, hangY + passH, CHROME.light)
    box(fx + 1, hangY + 1, fx + passW - 1, hangY + passH - 1, (x, y) => (y === hangY + passH - 2 ? KITCHEN.steel : (x - fx) % 5 === 0 ? KITCHEN.steel : KITCHEN.wall), true)
    if (isCard) box(fx + 1, hangY + 3, fx + passW - 1, hangY + 4, KITCHEN.shelf, true)
    d.kitchen = { x0: (fx + 1) * S, y0: (hangY + 1) * S, x1: (fx + passW - 1) * S - 1, y1: (hangY + passH - 1) * S - 1 }
    for (let k = 0, x = fx + 2; x < fx + passW - 2; x += 3, k++) if (hash(k, columns) < 0.75) box(x, hangY + 1, x + 1, hangY + (isCard ? 3 : 2), 0xfffdf0, true, true)
    d.cook = { x: (fx + passW / 2) * S, dir: 1, wait: 20, x0: (fx + 1 + wide(art.cook) / 2) * S, x1: (fx + passW - 1 - wide(art.cook) / 2) * S, foot: hangY + passH - 1 }
    lamps.push({ x: fx + passW / 2, y: hangY + passH / 2, rx: passW * 1.3, ry: tall * 0.62, color: 0xffc67a, amount: 0.8 })
    fx += passW + 2
  }
  if (fx + fixtures.menuW <= wallEnd) {
    const { menuW, menuH } = fixtures
    box(fx, hangY, fx + menuW, hangY + menuH, CHROME.mid)
    box(fx + 1, hangY + 1, fx + menuW - 1, hangY + menuH - 1, 0x22262c)
    for (let y = hangY + (isCard ? 2 : 1), k = 0; y < hangY + menuH - 1; y += 2, k++) {
      box(fx + 2, y, fx + 2 + Math.round((menuW - 7) * (0.55 + hash(k, 3) * 0.45)), y + 1, 0xd8d8cc)
      box(fx + menuW - 4, y, fx + menuW - 2, y + 1, 0xf0c850)
    }
    fx += menuW + 2
  }
  if (fx + fixtures.clock <= wallEnd) {
    // The clock, in a ring of its own neon.
    const r = Math.floor(fixtures.clock / 2)
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const dist = Math.hypot(x, y)
        if (dist > r + 0.4) continue
        const isHand = (x === 0 && y <= 0 && y > -r) || (y === 0 && x >= 0 && x < Math.max(2, r - 1))
        if (dist > r - 0.6) block(fx + r + x, hangY + r + y, d.dark > 0 ? 0x4ae8dc : 0x9ad8d0, d.dark > 0)
        else block(fx + r + x, hangY + r + y, isHand ? 0x2a2a30 : 0xf8f4e4)
      }
    lamps.push({ x: fx + r, y: hangY + r, rx: r * 3.4, ry: r * 3.4, color: 0x50f0e4, amount: 0.6 })
  }
  // A long counter has a shelf along the rest of the wall: glasses, plates and jars.
  const shelfX = fx + (fx + fixtures.clock <= wallEnd ? fixtures.clock + 2 : 0)
  const shelfY = hangY + fixtures.menuH - 1
  if (wallEnd - shelfX >= 8) {
    box(shelfX, shelfY, wallEnd, shelfY + 1, CHROME.mid)
    for (let x = shelfX + 1, k = 0; x + 2 < wallEnd; x += 3, k++) {
      const n = Math.floor(hash(k, 21) * 4)
      if (n === 0) box(x, shelfY - 2, x + 1, shelfY, 0xc4e0e8)
      else if (n === 1) box(x, shelfY - 1, x + 2, shelfY, 0xf4f4f0)
      else if (n === 2) box(x, shelfY - 2, x + 2, shelfY, (_x, y) => (y === shelfY - 2 ? CHROME.dark : [0xd8a050, 0xc83a32, 0xf0c850][k % 3]!))
    }
  }
  // On the counter, in front of whoever's behind it: the coffee machine and the pie case.
  const urnX = cx + (isCard ? 3 : 2)
  stamp(art.urn, urnX, counterY, true)
  const domeX = Math.round(cx + (columns - cx) * 0.66)
  if (domeX + wide(art.dome) < columns - 1 && domeX > urnX + wide(art.urn) + 6) stamp(art.dome, domeX, counterY, true)
  const half = wide(art.waitress) / 2
  d.waitress = { x: Math.round(cx + (columns - cx) * 0.45) * S, dir: 1, wait: 25, x0: (cx + half) * S, x1: (columns - half) * S, foot: counterY }
  // The stools, and who's on them: a few by day, one hat late at night.
  const pitch = isCard ? 12 : 8
  const seatRow = counterY + (isCard ? 3 : 2)
  const stools: number[] = []
  for (let x = cx + (isCard ? 5 : 3); x + wide(art.stool) <= columns; x += pitch) stools.push(x)
  const regular = Math.min(stools.length - 1, Math.round(stools.length * 0.35))
  for (const [k, x] of stools.entries()) {
    stamp(art.stool, x, floorY, true)
    const isHat = k === regular
    const isTaken = isHat || (d.isNight ? false : hash(k, 11) < (d.isDay ? 0.34 : 0.2))
    if (!isTaken) continue
    const jacket = isHat ? 0x3a4668 : COATS[Math.floor(hash(k, 5) * COATS.length)]!
    const guest = isHat ? art.hat : art.guest
    stamp(guest, x + Math.floor((wide(art.stool) - wide(guest)) / 2), seatRow, true, { J: jacket, j: mixColor(jacket, 0x000000, 0.25) })
  }
  // The lamps hang from the ceiling over the counter, and over every table but the sign's.
  const shadeY = isCard ? bandBottom + 2 : 0
  const lampAt = (x: number, y: number, over: number) => {
    const r = isCard ? 3 : 2
    for (let k = isCard ? bandBottom : 0; k < y; k++) block(x, k, 0x2a2a32, false, true)
    box(x - r + 1, y, x + r, y + 1, 0xd8404a, false, true)
    box(x - r, y + 1, x + r + 1, y + 2, d.dark > 0 ? 0xfff0c0 : 0xb83440, d.dark > 0, true)
    lamps.push({ x, y: over, rx: isCard ? 26 : 17, ry: isCard ? 16 : 9, color: LAMP, amount: 0.75 })
  }
  const letters = fitSign(d, sign)
  for (const t of tables) {
    // Your table is lit by the sign; one long enough to reach past it gets a lamp there.
    const x = Math.round(t.isMine ? (sign.x1 + 1 + t.x1) / 2 : (t.x0 + t.x1) / 2)
    const isUnderSign = letters !== undefined && x + 4 > letters.x0 / S && x - 4 < (letters.x0 + letters.width) / S
    if (!isUnderSign && (!t.isMine || t.x1 - sign.x1 > 16)) lampAt(x, shadeY, tableY)
  }
  for (let x = columns - (isCard ? 9 : 6); x > cx + (columns - cx) * 0.62; x -= isCard ? 34 : 24) lamps.push({ x, y: counterY, rx: isCard ? 24 : 16, ry: isCard ? 14 : 8, color: LAMP, amount: 0.7 })

  // The room goes dark after dusk, but for what the lamps, the kitchen and the neon reach.
  const day = base.slice()
  const glowing = Math.min(1, d.dark * 1.35)
  if (d.dark > 0) {
    for (let i = 0; i < base.length; i++) if (!d.glass[i] && !lit[i]) base[i] = mixColor(day[i]!, DARK, lifted[i] ? d.dark * 0.62 : d.dark)
    for (const l of lamps) {
      const g = makeGlow(w, h, l.x * S, l.y * S, l.rx * S, l.ry * S)
      for (let i = 0; i < base.length; i++) if (g[i]! > 0 && !d.glass[i] && !lit[i]) base[i] = mix(base[i]!, under(day[i]!, l.color), Math.sqrt(g[i]!) * l.amount * glowing)
    }
  }

  // The title: teal tubes on the band, white and unlit by day.
  if (titleF > 0) {
    const tubes: number[] = []
    let tx = Math.max(S, Math.round((split * S - widthAt(titleF)) / 2 / S) * S)
    for (const ch of chars) {
      const g = glyph(ch)
      for (const [gy, line] of g.entries())
        for (const [gx, on] of [...line].entries()) {
          if (on !== '#') continue
          for (let yy = 0; yy < titleF; yy++) for (let xx = 0; xx < titleF; xx++) tubes.push((titleRow * S + gy * titleF + yy) * w + tx + gx * titleF + xx)
        }
      tx += (g[0]!.length + 1) * titleF
    }
    const isOn = d.dark > 0
    const inTube = new Set(tubes)
    if (isOn)
      for (const i of haloOf(tubes, w, h, S * 2)) if (!inTube.has(i) && !d.glass[i]) base[i] = mix(base[i]!, TITLE.glow, 0.3)
    for (const i of tubes) {
      base[i] = isOn ? TITLE.tube : TITLE.off
      lit[i] = 1
    }
  }

  d.glassAt = indexesOf(d.glass)
  d.front = Int32Array.from(new Set(front))
  if (letters) hangSign(d, letters)
  // The sign lights the booth under it, the table and the wall round the window.
  d.unlit = base
  if (d.neon > 0) {
    const reach = makeGlow(w, h, signX * S, (winTop + glassRows * 0.6) * S, Math.max(30, (sign.x1 - sign.x0) * 1.15) * S, tall * 0.95 * S)
    const withSign = base.slice()
    const reached: number[] = []
    for (let i = 0; i < base.length; i++) {
      if (!(reach[i]! > 0.01) || d.glass[i] || lit[i]) continue
      withSign[i] = mix(base[i]!, under(mix(day[i]!, 0xffffff, 0.12), NEON.tube), Math.sqrt(reach[i]!) * (lifted[i] ? 0.45 : 0.8) * d.neon * glowing)
      reached.push(i)
    }
    d.base = withSign
    d.signLit = Int32Array.from(reached)
  }
  paintStreet(d, { gx0, gx1, winTop, winBottom, gasPane: panes > 1 ? paneAt(signPane + 1) : undefined })
}

/** The indexes set in a mask. */
const indexesOf = (mask: Uint8Array) => {
  const out: number[] = []
  for (let i = 0; i < mask.length; i++) if (mask[i]) out.push(i)
  return Int32Array.from(out)
}

/** The pixels within `r` of any of the tubes' (a diamond round each). */
const haloOf = (tubes: readonly number[], w: number, h: number, r: number) => {
  const out = new Set<number>()
  for (const i of tubes) {
    const x = i % w
    const y = Math.floor(i / w)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r + Math.abs(dy); dx <= r - Math.abs(dy); dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) out.add((y + dy) * w + x + dx)
  }
  return out
}

/** Where the sign's letters go: how many pixels a dot of them is, their left edge and how wide they run. */
type SignFit = { f: number; x0: number; width: number }

/** The sign as big as fits in its pane, in the middle of it; undefined when no size does. */
const fitSign = (d: Diner, pane: { x0: number; x1: number }): SignFit | undefined => {
  const { S, win } = d
  const widthAt = (f: number) => (SIGN_TEXT.length * 6 - 1) * f
  const f = [2 * S, S, 1].find(k => 7 * k <= (win.y1 - win.y0 + 1) * (k > S ? 0.6 : 0.9) && widthAt(k) <= (pane.x1 - pane.x0 - 1) * S)
  return f ? { f, x0: Math.round((((pane.x0 + pane.x1 + 1) * S - widthAt(f)) / 2) / S) * S, width: widthAt(f) } : undefined
}

/** Hangs the DINER sign in the window, facing the street: from in here it reads backwards. */
const hangSign = (d: Diner, { f, x0 }: SignFit) => {
  const { w, h, win, S } = d
  const y0 = win.y0 + S
  for (const [n, ch] of [...SIGN_TEXT].entries()) {
    const g = glyph(ch)
    // Mirrored: the first letter lands at the right, each one flipped.
    const lx = x0 + (SIGN_TEXT.length - 1 - n) * 6 * f
    for (const [gy, line] of g.entries())
      for (const [gx, on] of [...line].entries()) {
        if (on !== '#') continue
        for (let yy = 0; yy < f; yy++)
          for (let xx = 0; xx < f; xx++) {
            const i = (y0 + gy * f + yy) * w + lx + (4 - gx) * f + xx
            if (d.glass[i]) d.tubes.push({ i, letter: n })
          }
      }
  }
  const inTube = new Set(d.tubes.map(t => t.i))
  d.halo = Int32Array.from([...haloOf([...inTube], w, h, S)].filter(i => d.glass[i] && !inTube.has(i)))
}

/** The street through the window, drawn once: sky, storefronts, the gas station, the road. */
const paintStreet = (d: Diner, at: { gx0: number; gx1: number; winTop: number; winBottom: number; gasPane: { x0: number; x1: number } | undefined }) => {
  const { w, win, season, cond, S, isNight, isDay } = d
  const { gx0, gx1, winTop, winBottom } = at
  const out = d.outdoors
  const isCard = d.kind === 'card'
  const block = (bx: number, by: number, c: number) => {
    if (bx < gx0 || bx > gx1 || by < winTop || by > winBottom) return
    for (let y = by * S; y < by * S + S; y++) for (let x = bx * S; x < bx * S + S; x++) out[y * w + x] = c
  }
  const shine = (bx: number, by: number, c: number, t: number) => {
    if (bx < gx0 || bx > gx1 || by < winTop || by > winBottom) return
    for (let y = by * S; y < by * S + S; y++) for (let x = bx * S; x < bx * S + S; x++) out[y * w + x] = mix(out[y * w + x]!, c, t)
  }
  const rows = winBottom - winTop + 1
  // Rows from the top of the glass: sky and storefronts, the far sidewalk, the road, the near one.
  const farWalk = winTop + Math.round(rows * 0.54)
  const road = farWalk + 1
  const nearWalk = Math.max(road + 2, winBottom - Math.max(0, Math.round(rows * 0.1) - 1))
  d.street = { farWalk: farWalk * S, road: road * S, farLane: (road + Math.max(1, Math.round((nearWalk - road) * 0.4))) * S - 1, nearLane: nearWalk * S - 1, nearWalk: nearWalk * S }
  const overcast = cond.cloud === 'overcast' ? (cond.lightning === 'near' ? 0.8 : 0.6) : 0
  const skies = { day: [0x6aa0d8, 0xcfe2f2], dawn: [0x4a5aa0, 0xffb08a], dusk: [0x2a2a62, 0xff7a5a], night: [0x070a1c, 0x1c1c3e] } as const
  const [top, low] = skies[cond.phase]
  const gray = isNight ? 0x14161c : 0xa0a6b0
  const snowy = season === 'winter' || isSnowy(cond)
  const dim = (c: number, k = 0.68) => (isNight ? mixColor(c, 0x05060e, k) : isDay ? c : mixColor(c, 0x1a1430, k * 0.55))
  const roadColor = dim(d.isWet ? 0x2c2e38 : 0x4a4c54, 0.6)
  for (let y = winTop; y <= winBottom; y++)
    for (let x = gx0; x <= gx1; x++) {
      if (y < farWalk) block(x, y, mixColor(mix(top, low, (y - winTop) / Math.max(1, farWalk - winTop)), gray, overcast))
      else block(x, y, y === farWalk || y >= nearWalk ? dim(snowy ? 0xd8dee8 : 0x9a968c, 0.6) : roadColor)
    }
  // The line down the middle of the road.
  const middle = Math.floor((road * S + nearWalk * S) / 2)
  for (let x = win.x0; x <= win.x1; x++) if ((x >> 2) % 3 === 0) out[middle * w + x] = dim(0xe8d060, 0.5)
  const beforeLand = out.slice()

  const rand = rng(13 + w)
  // Storefronts across the street, with a gap for the gas station.
  const gasW = isCard ? 26 : 22
  const hasGas = at.gasPane !== undefined && at.gasPane.x1 - at.gasPane.x0 >= gasW
  const gasX = hasGas ? Math.round((at.gasPane!.x0 + at.gasPane!.x1 - gasW) / 2) : -1000
  const story = farWalk - winTop
  let x = gx0 - Math.floor(rand() * 4)
  while (x <= gx1) {
    if (x + 7 > gasX && x < gasX + gasW + 4) {
      x = gasX + gasW + 4
      continue
    }
    const bw = Math.min((isCard ? 11 : 8) + Math.floor(rand() * (isCard ? 9 : 6)), x < gasX ? gasX - 1 - x : 99)
    const bh = Math.max(4, Math.round(story * (0.55 + rand() * 0.4)))
    const wall = WALLS[Math.floor(rand() * WALLS.length)]!
    const awning = AWNINGS[Math.floor(rand() * AWNINGS.length)]!
    const isLate = rand() < 0.4
    const glow = SHOP_NEON[Math.floor(rand() * SHOP_NEON.length)]!
    for (let dx = 0; dx < bw; dx++) {
      for (let dy = 1; dy <= bh; dy++) {
        const isIn = dx > 0 && dx < bw - 1
        const isUpper = dy >= 5 && dy < bh && dy % 2 === 1 && dx % 3 === 1 && isIn
        const lampLit = !isDay && hash(x + dx, dy) < 0.4
        let c = dim(wall)
        if (dy <= 2 && isIn) c = !isDay && isLate ? 0xffdc98 : isDay ? 0x7a90a4 : 0x1c1e2a
        else if (dy === 3) c = dim(awning, 0.5)
        else if (isUpper) c = lampLit ? 0xf0c880 : isDay ? 0x8a9cb0 : 0x141624
        block(x + dx, farWalk - dy, c)
      }
      if (snowy) block(x + dx, farWalk - bh, dim(0xf0f4fa, 0.45))
    }
    // A shop with its lights on has a sign of its own, and lights the sidewalk.
    if (!isDay && isLate && bw >= 7) {
      for (let k = 2; k < 5; k++) block(x + k, farWalk - 4, glow)
      for (let k = 1; k < bw - 1; k++) shine(x + k, farWalk, 0xffdc98, 0.35)
    }
    x += bw + (rand() < 0.3 ? 2 : 0)
  }
  if (hasGas) {
    // The gas station: a canopy on two posts, the pumps under it, the price sign by the road.
    const canopyY = farWalk - Math.max(4, Math.min(isCard ? 8 : 5, Math.round(story * 0.72)))
    if (!isDay) for (let y = canopyY + 2; y <= farWalk; y++) for (let k = 0; k < gasW; k++) shine(gasX + k, y, 0xfff2cc, 0.3)
    for (let k = 0; k < gasW; k++) {
      block(gasX + k, canopyY, snowy ? 0xf0f4fa : isNight ? 0xd8dce6 : 0xf0f0f2)
      block(gasX + k, canopyY + 1, k % 7 === 6 ? 0xe8e8ec : isNight ? 0xc02e34 : 0xd03a34)
    }
    for (const k of [2, gasW - 3]) for (let y = canopyY + 2; y < farWalk; y++) block(gasX + k, y, dim(0xd0d4dc, 0.35))
    for (const k of [Math.round(gasW * 0.35), Math.round(gasW * 0.6)]) {
      block(gasX + k, farWalk - 2, 0xd03a34)
      block(gasX + k + 1, farWalk - 2, 0xd03a34)
      block(gasX + k, farWalk - 1, dim(0xf0f0f2, 0.2))
      block(gasX + k + 1, farWalk - 1, dim(0xf0f0f2, 0.2))
    }
    const poleX = gasX + gasW + 1
    for (let y = canopyY; y < farWalk; y++) block(poleX, y, dim(0x8a8e98, 0.4))
    for (let k = -1; k <= 1; k++) {
      block(poleX + k, canopyY - 1, 0xd03a34)
      block(poleX + k, canopyY, isDay ? 0xf4f4f0 : 0xfff4d0)
    }
  }
  // Street trees on the far sidewalk, in their season.
  const leaf = { winter: [0, 0], spring: [0x8ac87a, 0xf4b8d0], summer: [0x3a7a3a, 0x54a04a], autumn: [0xd8762a, 0xe8b03a] }[season]
  const crown = isCard ? 3 : 2
  for (let tx = gx0 + 5; tx <= gx1; tx += isCard ? 24 : 19) {
    if (tx > gasX - 4 && tx < gasX + gasW + 5) continue
    const ty = farWalk - crown - 1
    for (let y = ty; y <= farWalk; y++) block(tx, y, dim(0x5a4030))
    for (let y = -crown; y <= crown; y++)
      for (let k = -crown; k <= crown; k++) {
        const dist = Math.hypot(k, y)
        if (season === 'winter') {
          if (y <= 0 && Math.abs(k) === -y && y > -crown) block(tx + k, ty + y, snowy && k !== 0 ? dim(0xe8eef6, 0.5) : dim(0x5a4030))
        } else if (dist <= crown + 0.2 && y < crown) block(tx + k, ty + y, dim(leaf[hash(tx + k, y + 9) < 0.35 ? 1 : 0]!))
      }
  }
  // Streetlamps between them, each in its own cone of light after dark.
  for (let lx = gx0 + 14; lx <= gx1; lx += isCard ? 48 : 38) {
    const lampY = farWalk - Math.max(4, Math.round(story * 0.6))
    for (let y = lampY; y <= farWalk; y++) for (let yy = 0; yy < S; yy++) if (y * S + yy <= win.y1) out[(y * S + yy) * w + lx * S] = dim(0x3a3c48, 0.3)
    block(lx + 1, lampY, isDay ? 0xc8ccd4 : 0xfff2c4)
    if (!isDay)
      for (let y = lampY + 1; y < nearWalk; y++) {
        const spread = Math.round((y - lampY) * 0.7)
        for (let k = -spread; k <= spread; k++) shine(lx + 1 + k, y, 0xffe8b0, 0.24 * (1 - Math.abs(k) / (spread + 1)))
      }
  }
  // Stars on a clear night.
  if (isNight && cond.cloud !== 'overcast' && cond.haze === 'none')
    for (let k = 0; k < ((win.x1 - win.x0) * (d.street.farWalk - win.y0)) / 60; k++) {
      const i = (win.y0 + Math.floor(rand() * Math.max(1, (d.street.farWalk - win.y0) * 0.5))) * w + win.x0 + Math.floor(rand() * (win.x1 - win.x0))
      if (out[i] === beforeLand[i]) out[i] = mix(out[i]!, 0xe8ecff, 0.35 + rand() * 0.3)
    }

  d.open = openAir(out, beforeLand)
  for (let i = 0; i < d.open.length; i++) if (!d.glass[i] || i >= d.street.farWalk * w) d.open[i] = 0
  d.skyWx = makeSkyWeather(cond, out, d.open, w, win.x0, win.x1, win.y0, d.street.farWalk, S, isNight, rng(41 + w))
  if (cond.haze !== 'none' || cond.precip === 'drizzle') {
    const veil = isNight ? 0x30343e : 0xc8ccd4
    const amount = cond.haze === 'fog' ? 0.6 : cond.haze === 'mist' ? 0.3 : 0.25
    for (let n = 0; n < d.glassAt.length; n++) out[d.glassAt[n]!] = mix(out[d.glassAt[n]!]!, veil, amount)
  }
  const isGlass = (gx: number, gy: number) => gx >= win.x0 && gx <= win.x1 && gy >= win.y0 && gy <= win.y1 && d.glass[gy * w + gx] === 1
  if (cond.precip === 'freezing') drawIcicles(out, w, win.y0, S, rand, isGlass)
  if (isSnowy(cond) || cond.precip === 'hail' || cond.precip === 'sleet') {
    const isHail = cond.precip === 'hail'
    const isSlush = cond.precip === 'sleet' || cond.precip === 'mix'
    const depth = (isHail ? 1 : isSlush ? 0.8 : cond.isBlowing ? 2.2 : 1.3) * amountOf(cond) * S
    drawPile(out, w, win.y1, depth, dim(isSlush ? 0xb8c2cc : 0xf6f9fc, 0.3), dim(isSlush ? 0x8a96a4 : 0xc8d6e4, 0.3), rand, isGlass, isHail)
  }
  const isBeads = cond.precip === 'drizzle' || cond.precip === 'freezing'
  d.drops =
    isRainy(cond) || cond.lightning === 'near'
      ? makeDrops(Math.round((((win.x1 - win.x0) * (win.y1 - win.y0)) / (S * S * (isBeads ? 7 : 14))) * amountOf(cond)), rand, isGlass, w, win.y0, win.y1, S, isBeads ? 0 : cond.intensity === 'heavy' ? 0.45 : 0.2)
      : []
  d.fall = makeFall(season, cond, win.x0, win.y0, win.x1, win.y1, S, isNight, rand, 2)
}

/** How long a car is, in pixels: a block more on the card. */
const carLength = (d: Diner) => (d.kind === 'card' ? 13 : 9) * d.S

/** A car coming along one lane, from off one side (or anywhere, at the start). */
const newCar = (d: Diner, rand: () => number, isAnywhere: boolean): Car => {
  const lane: 0 | 1 = rand() < 0.5 ? 0 : 1
  const dir: 1 | -1 = lane === 0 ? -1 : 1
  const len = carLength(d)
  const { x0, x1 } = d.win
  const x = isAnywhere ? x0 + rand() * (x1 - x0) : dir > 0 ? x0 - len - rand() * 40 : x1 + rand() * 40
  return { x, lane, dir, speed: (0.7 + rand() * 0.5) * d.S * (d.kind === 'card' ? 1.3 : 1), color: CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)]! }
}

/** Someone walking the near sidewalk. */
const newWalker = (d: Diner, rand: () => number, isAnywhere: boolean): Walker => {
  const dir: 1 | -1 = rand() < 0.5 ? 1 : -1
  const { x0, x1 } = d.win
  return { x: isAnywhere ? x0 + rand() * (x1 - x0) : dir > 0 ? x0 - 3 : x1 + 3, dir, speed: (0.1 + rand() * 0.07) * d.S, coat: COATS[Math.floor(rand() * COATS.length)]!, step: 0 }
}

/** Walks someone along behind the counter: a stretch, a stop, then on or back the other way. */
const pace = (p: Pacer, speed: number, rand: () => number) => {
  if (p.x1 <= p.x0) return
  if (p.wait > 0) {
    p.wait--
    return
  }
  p.x += p.dir * speed
  if (p.x > p.x1 || p.x < p.x0 || rand() < 0.012) {
    p.dir = p.x > p.x1 ? -1 : p.x < p.x0 ? 1 : rand() < 0.5 ? 1 : -1
    p.x = Math.max(p.x0, Math.min(p.x1, p.x))
    p.wait = 20 + Math.floor(rand() * 70)
  }
}

/** Moves the diner on a frame: the traffic, the walkers, the staff, the neon, the weather. */
export const stepDiner = (d: Diner, rand: () => number = Math.random) => {
  d.tick++
  const { x0, x1 } = d.win
  for (let k = d.cars.length - 1; k >= 0; k--) {
    const c = d.cars[k]!
    c.x += c.dir * c.speed
    if (c.x > x1 + 60 || c.x < x0 - 100) d.cars.splice(k, 1)
  }
  // Busy by day, quiet at night, and busier the longer the window.
  const long = (x1 - x0) / 160
  if (rand() < (d.isDay ? 0.028 : d.isNight ? 0.007 : 0.016) * long && d.cars.length < 5 * long + 2) d.cars.push(newCar(d, rand, false))
  for (let k = d.walkers.length - 1; k >= 0; k--) {
    const p = d.walkers[k]!
    p.x += p.dir * p.speed
    p.step++
    if (p.x > x1 + 6 || p.x < x0 - 6) d.walkers.splice(k, 1)
  }
  if (rand() < (d.isDay ? 0.015 : d.isNight ? 0.002 : 0.008) && d.walkers.length < 5) d.walkers.push(newWalker(d, rand, false))
  pace(d.waitress, 0.4 * d.S, rand)
  pace(d.cook, 0.25 * d.S, rand)
  // Now and then a letter of the sign buzzes out for a moment.
  if (d.neon > 0)
    for (let n = 0; n < d.flicker.length; n++) {
      if (d.flicker[n]! > 0) d.flicker[n]!--
      else if (rand() < 0.003) d.flicker[n] = 1 + Math.floor(rand() * 4)
    }
  if (d.skyWx) stepSkyWeather(d.skyWx)
  if (d.fall) stepFall(d.fall, d.tick, windPush(d.cond.wind), rand)
  if (d.drops.length) moveDrops(d.drops, d.win.y0, d.win.y1, rand)
  if (d.flash > 0) d.flash--
  else if (d.cond.lightning !== 'none' && rand() < (d.cond.lightning === 'near' ? 0.02 : 0.008)) d.flash = d.cond.lightning === 'near' ? 4 : 2
}

/** Paints the diner's pixels for this frame over its base layer. */
export const paintDiner = (d: Diner): Uint32Array => {
  const { w, h, win, S } = d
  const px = d.base.slice()
  const lettersLit = d.flicker.filter(n => n === 0).length / d.letters
  // With a letter out, the sign throws that much less light on the room.
  if (lettersLit < 1) for (const i of d.signLit) px[i] = mix(d.unlit[i]!, d.base[i]!, lettersLit)
  for (let n = 0; n < d.glassAt.length; n++) px[d.glassAt[n]!] = d.outdoors[d.glassAt[n]!]!
  if (d.skyWx) paintSkyWeather(px, w, d.skyWx, d.open, d.tick, d.isNight)
  const isGlass = (x: number, y: number) => x >= win.x0 && x <= win.x1 && y >= win.y0 && y <= win.y1 && d.glass[y * w + x] === 1
  if (d.isWet) paintNeonOnRoad(d, px)
  paintTraffic(d, px, isGlass)
  if (d.cond.precip === 'freezing') paintGlaze(px, d.tick, i => d.glass[i] === 1 && !d.open[i], d.isNight)
  if (d.fall) paintFall(px, w, d.fall, d.cond, windPush(d.cond.wind), isGlass)
  if (d.drops.length) paintDrops(px, w, d.drops, isGlass, d.cond.precip === 'freezing')

  // The sign in the glass: tubes and a soft halo when it's on, dull glass when it isn't.
  if (d.neon > 0) for (const i of d.halo) px[i] = mix(px[i]!, NEON.glow, 0.34 * d.neon * lettersLit)
  for (const t of d.tubes) px[t.i] = d.neon > 0 && d.flicker[t.letter] === 0 ? mix(px[t.i]!, NEON.tube, 0.5 + 0.5 * d.neon) : mix(px[t.i]!, NEON.off, d.isDay ? 0.4 : 0.14)

  // The cook behind the pass and the waitress behind the counter, then what's in front of them.
  const art = d.kind === 'card' ? LARGE : SMALL
  if (d.kitchen) paintPerson(d, px, art.cook, d.cook, 0, d.kitchen)
  paintPerson(d, px, art.waitress, d.waitress, d.dark * 0.3, { x0: 0, y0: 0, x1: w - 1, y1: h - 1 })
  for (const i of d.front) px[i] = lettersLit < 1 ? mix(d.unlit[i]!, d.base[i]!, lettersLit) : d.base[i]!

  // Steam off the coffee.
  for (const cup of d.cups)
    for (let k = 0; k < 4 * S; k++) {
      const x = Math.round(cup.x + Math.sin((d.tick + k * 3) * 0.22) * (k / 4))
      const i = (cup.y - k) * w + x
      if (cup.y - k >= 0 && x >= 0 && x < w && ((d.tick >> 2) + k) % 5 !== 0) px[i] = mix(px[i]!, 0xf4f4f8, 0.42 - k * 0.045)
    }

  // Lightning lights the street and, faintly, the diner.
  if (d.flash > 0) {
    const [street, room] = d.flash >= 3 ? [0.5, 0.12] : [0.22, 0.04]
    for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, d.glass[i] ? street : room)
  }
  return px
}

/** The sign's pink on a wet road: a broken smear under each letter, fading toward the near side. */
const paintNeonOnRoad = (d: Diner, px: Uint32Array) => {
  if (d.neon <= 0) return
  const { w, street, win } = d
  const seen = new Set<number>()
  for (const t of d.tubes) {
    const x = t.i % w
    if (d.flicker[t.letter]! > 0 || seen.has(x)) continue
    seen.add(x)
    for (let y = street.road; y <= win.y1; y++) {
      const i = y * w + x
      if (d.glass[i] && hash(x >> 1, y + (d.tick >> 3)) < 0.6) px[i] = mix(px[i]!, NEON.glow, 0.5 * d.neon * (1 - (y - street.road) / (win.y1 - street.road + 4)))
    }
  }
}

/** The cars, lit after dark and in the murk, and whoever's on the sidewalk. */
const paintTraffic = (d: Diner, px: Uint32Array, isGlass: (x: number, y: number) => boolean) => {
  const { w, S, street } = d
  const put = (x: number, y: number, c: number, t = 1) => {
    if (isGlass(x, y)) px[y * w + x] = t >= 1 ? c : mix(px[y * w + x]!, c, t)
  }
  const isLit = !d.isDay || d.cond.haze !== 'none' || d.cond.cloud === 'overcast'
  const len = carLength(d)
  const tall = d.kind === 'card' ? 2 * S : S + 1
  // The far lane first, so the near one passes in front.
  for (const c of [...d.cars].sort((a, b) => a.lane - b.lane)) {
    const foot = c.lane === 0 ? street.farLane : street.nearLane
    const left = Math.round(c.x)
    const body = d.isNight ? mixColor(c.color, 0x05060e, 0.45) : c.color
    for (let k = 0; k < len; k++) {
      const t = k / len
      const isWheel = (t > 0.14 && t < 0.32) || (t > 0.68 && t < 0.86)
      if (isWheel) put(left + k, foot, 0x101016)
      for (let y = 1; y <= tall; y++) put(left + k, foot - y, y === tall ? mixColor(body, 0xffffff, 0.18) : body)
      // The cabin, set back from the nose, its window glass.
      const at = c.dir > 0 ? t : 1 - t
      if (at > 0.2 && at < 0.68) for (let y = 1; y <= S; y++) put(left + k, foot - tall - y, y === S ? body : d.isNight ? 0x2a3040 : 0xa8c4d8)
    }
    const nose = c.dir > 0 ? left + len - 1 : left
    const tail = c.dir > 0 ? left : left + len - 1
    for (let y = 1; y < tall; y++) {
      put(nose, foot - y, isLit ? 0xfffbe0 : 0xe0e0d8)
      put(tail, foot - y, isLit ? 0xff3a2a : 0x8a2a2a)
    }
    if (!isLit) continue
    // The beam ahead along the road, and its streak where the road is wet.
    const reach = 11 * S
    for (let k = 1; k < reach; k++) for (let y = 0; y < tall; y++) put(nose + c.dir * k, foot - y, 0xfff2c4, 0.42 * (1 - k / reach))
    if (d.isWet) for (let k = 1; k < 3 * S; k++) for (const e of [nose, nose - c.dir]) put(e, foot + k, 0xfff0c0, 0.45 * (1 - k / (3 * S)))
    if (d.isWet) for (let k = 1; k < 2 * S; k++) put(tail, foot + k, 0xff3a2a, 0.4 * (1 - k / (2 * S)))
  }
  const high = (d.kind === 'card' ? 6 : 4) * S
  for (const p of d.walkers) {
    const coat = d.isNight ? mixColor(p.coat, 0x05060e, 0.5) : p.coat
    const skin = d.isNight ? 0x6a5444 : 0xd8a888
    const x = Math.round(p.x)
    for (let k = 0; k < high; k++) for (let xx = 0; xx < S; xx++) {
      const isLeg = k < S
      if (isLeg && xx === Math.floor(p.step / 5) % S) continue
      put(x + xx, d.win.y1 - k, k >= high - S ? skin : isLeg ? 0x24242c : coat)
    }
  }
}

/** Someone behind the counter, facing the way they walk, within a box of pixels. */
const paintPerson = (d: Diner, px: Uint32Array, s: Sprite, p: Pacer, dark: number, within: Box) => {
  const { S, w } = d
  const wide = s[0]!.length
  const left = Math.round(p.x) - Math.round((wide * S) / 2)
  for (const [r, line] of s.entries())
    for (let k = 0; k < wide; k++) {
      const ink = INKS[line[p.dir > 0 ? k : wide - 1 - k]!]
      if (ink === undefined) continue
      const c = dark > 0 ? mixColor(ink, DARK, dark) : ink
      for (let yy = 0; yy < S; yy++)
        for (let xx = 0; xx < S; xx++) {
          const x = left + k * S + xx
          const y = (p.foot - s.length + r) * S + yy
          if (x >= within.x0 && x <= within.x1 && y >= within.y0 && y <= within.y1) px[y * w + x] = c
        }
    }
}

/** The diner's pixels as the terminal's cells. */
export const dinerCells = (d: Diner, px: Uint32Array) => toCellsFine(d.columns, d.rows, px)
