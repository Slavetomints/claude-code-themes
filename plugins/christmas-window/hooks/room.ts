// The Christmas theme's scene: a living room on Christmas Eve, drawn two ways (a wide strip
// above the prompt and the welcome card). A window onto the real weather, a fire under a
// mantel hung with stockings, a tree with twinkling lights, milk and cookies on a side
// table, and a wall clock showing the real time.
//
// The night tells a story by your own clock: around midnight on Christmas Eve the view goes
// up on the roof (rooftop.ts), where Santa stands in the chimney and the sleigh waits; after
// that the stockings are full, there are presents under the tree and the cookies are half
// eaten.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { makeFire, makeGlow, paintFire, stepFire } from './shared/fire'
import type { Fire } from './shared/fire'
import { makeRooftop, paintRooftop, stepRooftop } from './rooftop'
import type { Rooftop } from './rooftop'
import { glyph } from './shared/font'
import { LIGHTS, paintLights } from './shared/holidays'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { isSnowy, makeSkyWeather, openAir, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

/** Where the night is: before Santa, while his sleigh is about, or after he's been. */
export type Stage = { isAfter: boolean; isSleigh: boolean }

/**
 * The story by the host's own clock. The sleigh is about from 11:30 on Christmas Eve to
 * half past midnight; from midnight until Twelfth Night, Santa has been.
 */
export const stageAt = (d: Date): Stage => {
  const m = d.getMonth()
  const day = d.getDate()
  const minutes = d.getHours() * 60 + d.getMinutes()
  const isSleigh = (m === 11 && day === 24 && minutes >= 23 * 60 + 30) || (m === 11 && day === 25 && minutes < 30)
  const isAfter = (m === 11 && day >= 25) || (m === 0 && day <= 6)
  return { isAfter, isSleigh }
}

/** For the `scene` option: preview a moment of the night, or follow the clock. */
export const resolveStage = (option: unknown, d: Date): Stage => {
  if (option === 'eve') return { isAfter: false, isSleigh: false }
  if (option === 'visit') return { isAfter: false, isSleigh: true }
  if (option === 'morning') return { isAfter: true, isSleigh: false }
  return stageAt(d)
}


/** The Christmas room's state: the window, the fire, the tree and presents, and the night's story. */
export type Room = {
  kind: Kind
  columns: number
  rows: number
  S: number
  w: number
  h: number
  season: Season
  cond: Conditions
  now: () => number
  sceneOption: unknown
  title: string
  stage: Stage
  base: Uint32Array
  /** The window's glass, where the outdoors shows. */
  glass: Uint8Array
  outdoors: Uint32Array
  win: { x0: number; y0: number; x1: number; y1: number }
  /** Bulbs on the tree, twinkling. */
  bulbs: { x: number; y: number; color: number; seed: number }[]
  /** Strings of lights: the garland along the ceiling and the one on the mantel. */
  strings: { x0: number; y0: number; x1: number; y1: number; sag: number; gap: number }[]
  star: { x: number; y: number }
  clock: { x: number; y: number; r: number }
  fire: Fire
  fireX: number
  fireBottom: number
  glowMap: Float32Array
  /** The pixels of glass, and the ones the fire lights, listed so a frame doesn't go looking. */
  panes: Int32Array
  warm: Int32Array
  /** What falls past: rain, snow, sleet, hail and the rest. */
  fall: Fall | undefined
  /** Clouds, wind, a distant thunderhead or a tornado, and the open sky out the window they show in. */
  skyWx: SkyWeather | undefined
  open: Uint8Array
  /** While Santa's about, the view is up on the roof instead of in the room. */
  roof: Rooftop | undefined
  flash: number
  isNight: boolean
  light: number
  tick: number
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The card's title, the clock the night's story follows, and a stage to pin (eve, visit or morning). */
export type RoomOptions = { title?: string; now?: () => number; scene?: unknown }

/** The room at a size, for the season and conditions, at the night's stage by the clock or the one pinned. */
export const makeRoom = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'night' }, opts: RoomOptions = {}, S = SCALE): Room => {
  const w = columns * S
  const h = rows * 2 * S
  const now = opts.now ?? Date.now
  const stage = resolveStage(opts.scene, new Date(now()))
  const r: Room = {
    kind,
    columns,
    rows,
    S,
    w,
    h,
    season,
    cond,
    now,
    sceneOption: opts.scene,
    title: opts.title ?? '',
    stage,
    base: new Uint32Array(w * h),
    glass: new Uint8Array(w * h),
    outdoors: new Uint32Array(w * h),
    win: { x0: 0, y0: 0, x1: 0, y1: 0 },
    bulbs: [],
    strings: [],
    star: { x: 0, y: 0 },
    clock: { x: 0, y: 0, r: 0 },
    fire: makeFire(4, 4, { ...CLEAR, phase: cond.phase }, cond.phase === 'day'),
    fireX: 0,
    fireBottom: 0,
    glowMap: new Float32Array(w * h),
    panes: new Int32Array(0),
    warm: new Int32Array(0),
    fall: undefined,
    skyWx: undefined,
    open: new Uint8Array(0),
    roof: undefined,
    flash: 0,
    isNight: cond.phase === 'night',
    light: cond.phase === 'night' ? 0.62 : cond.phase === 'day' ? 0 : 0.3,
    tick: 0,
  }
  build(r)
  return r
}

/** Draws everything that holds still, for the current stage of the night. */
const build = (r: Room) => {
  const { w, h, S, kind, season, cond, title } = r
  // While Santa's about, the view is up on the roof.
  r.roof = r.stage.isSleigh ? makeRooftop(kind, w, h, S, season, cond, title) : undefined
  if (r.roof) return
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = r.base
  base.fill(0)
  r.glass.fill(0)
  r.bulbs = []
  r.strings = []
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (isIn(x, y)) base[at(x, y)] = c
  }
  const rect = (x0: number, y0: number, x1: number, y1: number, c: number | ((x: number, y: number) => number)) => {
    for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) put(x, y, typeof c === 'number' ? c : c(x, y))
  }
  // The strip above the prompt is only 40 dots tall, so it's a closer camera: the fireplace and the
  // tree nearly fill it, and the small things (the table, the clock, the wreath) are on the card.
  const isView = !isCard
  const floorY = Math.round(h * (isView ? 0.86 : 0.8))

  // The wall: plain green, plain wood paneling below it, a plain wood floor, so the things in
  // the room stand out against it.
  const panelTop = floorY - Math.round(h * (isView ? 0.14 : 0.2))
  rect(0, 0, w, panelTop, 0x3e6a4a)
  rect(0, panelTop, w, floorY, (_x, y) => (y === panelTop ? 0x9a6a3a : 0x6e4226))
  rect(0, 0, w, U(1), 0x5a3a24)
  rect(0, floorY, w, h, (_x, y) => (y === floorY ? 0x4a2c18 : 0x7e5030))

  // The window, curtains either side.
  const wx0 = Math.round(w * (isView ? 0.04 : 0.05))
  const ww = isView ? Math.max(U(30), Math.min(Math.round(h * 1.4), Math.round(w * 0.24))) : Math.max(U(24), Math.min(U(60), Math.round(w * 0.2)))
  const wx1 = wx0 + ww
  const wy0 = Math.round(h * (isView ? 0.14 : 0.16))
  const wy1 = panelTop - U(2)
  r.win = { x0: wx0, y0: wy0, x1: wx1, y1: wy1 }
  const frame = 0xe8e2d4
  for (let y = wy0 - U(1); y <= wy1 + U(1); y++)
    for (let x = wx0 - U(1); x <= wx1 + U(1); x++) {
      const isEdge = x < wx0 || x > wx1 || y < wy0 || y > wy1
      const isMuntin = Math.abs(x - (wx0 + wx1) / 2) < u * 0.6 || Math.abs(y - (wy0 + wy1) / 2) < u * 0.6
      if (isEdge || isMuntin) put(x, y, isEdge && y > wy1 ? 0xd8d2c4 : frame)
      else if (isIn(x, y)) r.glass[at(x, y)] = 1
    }
  rect(wx0 - U(3), wy1 + U(1), wx1 + U(4), wy1 + U(2) + 1, 0xd8d2c4) // the sill
  for (const side of [-1, 1]) {
    const cx = side < 0 ? wx0 - U(2) : wx1 + U(2)
    for (let y = wy0 - U(3); y < wy1 + U(1); y++) {
      const t = (y - wy0) / (wy1 - wy0)
      const width = U(3) + (t > 0.55 ? Math.round((t - 0.55) * U(5)) : 0)
      for (let k = 0; k < width; k++) {
        const x = cx + side * (k - width / 2)
        put(x, y, k % U(2) === 0 ? 0x7a1a1a : 0xa82a2a)
      }
      if (Math.abs(t - 0.55) < 0.04) for (let k = -1; k < width; k++) put(cx + side * (k - width / 2), y, 0xd8b04a)
    }
  }
  rect(wx0 - U(4), wy0 - U(4), wx1 + U(5), wy0 - U(3), 0x5a3418) // curtain rod

  // The fireplace: brick, a mantel, a black firebox with the fire in it, a stone hearth.
  const fx = Math.round(isView ? Math.max(w * 0.42, wx1 + U(12) + h * 0.65) : w * 0.46)
  const fpw = Math.round(h * (isCard ? 0.56 : 1.25))
  const mantelY = floorY - Math.round(h * (isCard ? 0.42 : 0.62))
  for (let y = mantelY; y < floorY; y++)
    for (let x = fx - fpw / 2; x < fx + fpw / 2; x++) {
      const course = Math.floor((y - mantelY) / U(2))
      const isMortar = (y - mantelY) % U(2) === 0 || (Math.round(x) + course * U(2)) % U(4) === 0
      const isEdge = x < fx - fpw / 2 + 1 || x >= fx + fpw / 2 - 1
      put(x, y, isEdge ? 0x3a1c14 : isMortar ? 0x6a3a2e : hash(Math.round(x) >> 2, course) < 0.4 ? 0x9a4a3a : 0x8a3e30)
    }
  const boxW = Math.round(fpw * (isCard ? 0.56 : 0.5))
  const boxH = Math.round((floorY - mantelY) * (isCard ? 0.62 : 0.55))
  for (let y = floorY - boxH; y < floorY; y++)
    for (let x = fx - boxW / 2; x < fx + boxW / 2; x++) {
      const isArch = y < floorY - boxH + U(2) && Math.abs(x - fx) > boxW / 2 - U(2)
      if (!isArch) put(x, y, y < floorY - boxH + U(1) ? 0x2a1610 : 0x140a08)
    }
  rect(fx - fpw / 2 - U(3), mantelY - U(2), fx + fpw / 2 + U(3), mantelY, 0x4a2c18) // the mantel
  rect(fx - fpw / 2 - U(3), mantelY - U(2), fx + fpw / 2 + U(3), mantelY - U(2) + 1, 0x7a5030)
  rect(fx - fpw / 2 - U(2), floorY, fx + fpw / 2 + U(2), floorY + U(2), 0x7a7a76) // the hearth
  const fireW = boxW - U(2)
  const fireH = Math.max(4, boxH - U(1))
  r.fire = makeFire(fireW, fireH, { ...CLEAR, phase: cond.phase }, cond.phase === 'day')
  r.fireX = fx - Math.floor(fireW / 2)
  r.fireBottom = floorY - 1
  r.glowMap = makeGlow(w, h, fx, floorY - boxH / 3, h * (isCard ? 1.1 : 1.2), h * 0.45)

  // Garland along the mantel, and stockings hung beneath it: flat before Santa, bulging after.
  r.strings.push({ x0: fx - fpw / 2 - U(2), y0: mantelY - U(2), x1: fx + fpw / 2 + U(2), y1: mantelY - U(2), sag: U(2), gap: U(3) })
  for (let x = Math.round(fx - fpw / 2 - U(3)); x < fx + fpw / 2 + U(3); x++) {
    const t = (x - (fx - fpw / 2)) / fpw
    const sag = Math.round(Math.sin(t * Math.PI * 3) ** 2 * U(1))
    for (let k = 0; k <= U(1); k++) put(x, mantelY + sag + k, hash(x, k) < 0.5 ? 0x2a6a32 : 0x1e5428)
  }
  const nStockings = isCard ? 4 : 3
  const colors = [0xc82a2a, 0x2a7a3a, 0xc82a2a, 0x2a7a3a]
  for (let k = 0; k < nStockings; k++) {
    const sx = Math.round(fx - fpw / 2 + (fpw * (k + 0.75)) / (nStockings + 0.5))
    const top = mantelY + U(2)
    // They hang over the brick, clear of the firebox.
    const len = Math.min(Math.round(h * (isCard ? 0.16 : 0.18)), floorY - boxH - top - U(1))
    const width = isView ? (r.stage.isAfter ? 5 : 4) : U(r.stage.isAfter ? 3.5 : 2.5)
    const cuff = isView ? 2 : U(1)
    for (let y = top; y < top + len; y++) for (let x = sx; x < sx + width; x++) put(x, y, y < top + cuff ? 0xf4f0e8 : x === sx || x === sx + width - 1 ? mix(colors[k]!, 0x000000, 0.35) : colors[k]!)
    for (let y = top + len - U(2); y < top + len; y++) for (let x = sx; x < sx + width + U(2); x++) put(x, y, colors[k]!) // the foot
    if (r.stage.isAfter) {
      // Candy canes and a toy peeking out of the top.
      for (let y = top - U(2); y < top; y++) put(sx + U(1), y, (y + k) % 2 ? 0xffffff : 0xd82a2a)
      put(sx + width - U(1), top - U(1), [0xffd84a, 0x4a8aff, 0xff8ad8, 0x8af08a][k]!)
      put(sx + width - U(1), top - U(1) - 1, [0xffd84a, 0x4a8aff, 0xff8ad8, 0x8af08a][k]!)
    }
  }

  // The title's place on the card: centered across the top of the wall, in gold.
  const chars = kind === 'card' && title ? title.toUpperCase().split('') : []
  const widthAt = (k: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * k, 0) + Math.max(0, chars.length - 1) * k
  let f = 0
  for (let k = 1; k <= 6 * S && chars.length; k++) if (7 * k <= h * 0.17 && widthAt(k) <= w * 0.6) f = k
  const titleY = U(5)
  const titleBottom = f > 0 ? titleY + 7 * f + 1 : U(4)

  // A wreath on the chimney breast above the mantel, a red bow at the bottom (on the card).
  const wreathR = Math.max(2, Math.round(h * 0.07))
  const wreathY = Math.round((titleBottom + mantelY - U(2)) / 2)
  if (isCard && wreathY - wreathR > titleBottom && wreathY + wreathR < mantelY - U(2)) {
    for (let y = -wreathR; y <= wreathR; y++)
      for (let x = -wreathR; x <= wreathR; x++) {
        const d = Math.hypot(x, y)
        if (d <= wreathR && d >= wreathR * 0.5) put(fx + x, wreathY + y, hash(x + 50, y + 50) < 0.15 ? 0xd82a2a : hash(x, y) < 0.5 ? 0x2a6a32 : 0x1e5428)
      }
    put(fx - 1, wreathY + wreathR, 0xd82a2a)
    put(fx + 1, wreathY + wreathR, 0xd82a2a)
    put(fx, wreathY + wreathR + 1, 0xd82a2a)
  }

  // The tree: tiers of a fir on a stand, ornaments hung through it, bulbs to twinkle, a star.
  const tx = Math.round(isView ? Math.max(w * 0.7, fx + fpw / 2 + h * 0.6) : w * 0.72)
  const treeTop = Math.round(h * (isView ? 0.1 : 0.12))
  const treeBottom = floorY - U(2)
  const th = treeBottom - treeTop
  const tiers = Math.max(3, Math.round(th / U(6)))
  for (let y = 0; y < th; y++) {
    const tierPos = (y / th) * tiers
    const inTier = tierPos - Math.floor(tierPos)
    const half = Math.round(y * (isView ? 0.46 : 0.4) * (0.6 + inTier * 0.4)) + 1
    for (let dx = -half; dx <= half; dx++) {
      const isEdge = Math.abs(dx) === half
      const c = isEdge ? 0x0e2a16 : dx > half * 0.3 ? 0x1a4a26 : dx < -half * 0.6 ? 0x2e7a3e : 0x246832
      put(tx + dx, treeTop + y, c)
      if (y > 2 && Math.abs(dx) < half - 1) {
        const n = hash(tx + dx, treeTop + y)
        if (n < (isView ? 0.03 : 0.022)) {
          const orn = [0xd82a2a, 0xffd84a, 0x4a8aff, 0xd8d8e0][Math.floor(hash(dx, y) * 4)]!
          put(tx + dx, treeTop + y, orn)
          if (isView) put(tx + dx + 1, treeTop + y, orn)
        } else if (n < (isView ? 0.06 : 0.055)) r.bulbs.push({ x: tx + dx, y: treeTop + y, color: LIGHTS.christmas[Math.floor(hash(y, dx) * 4)]!, seed: Math.floor(n * 100000) })
      }
    }
  }
  rect(tx - U(1), treeBottom, tx + U(1) + 1, floorY, 0x5a3418) // the trunk
  rect(tx - U(4), floorY - 1, tx + U(4), floorY + U(1), 0x8a2a2a) // the stand
  r.star = { x: tx, y: treeTop - 1 }
  // Presents, once Santa's been.
  if (r.stage.isAfter) {
    const PAPER = [0xd82a2a, 0x2a6ad8, 0xe8c040, 0x2a9a4a, 0xc84ac8, 0xe87a2a, 0x2aa8b8]
    const RIBBON = [0xffd84a, 0xffffff, 0xd82a2a, 0xffd84a, 0xffffff, 0x2a6ad8, 0xffd84a]
    // A wrapped box sitting on `base`, a ribbon both ways and a bow on top.
    const box = (bx: number, base: number, bw: number, bh: number, k: number) => {
      const paper = PAPER[k % PAPER.length]!
      const ribbon = RIBBON[k % RIBBON.length]!
      for (let y = base - bh; y < base; y++)
        for (let x = bx; x < bx + bw; x++) put(x, y, x === bx + Math.floor(bw / 2) || y === base - Math.ceil(bh / 2) ? ribbon : paper)
      put(bx + Math.floor(bw / 2) - 1, base - bh - 1, ribbon)
      put(bx + Math.floor(bw / 2) + 1, base - bh - 1, ribbon)
    }
    // A row along the floor round the tree, and a couple of smaller ones stacked on top.
    const boxes = isCard ? 7 : 5
    const step = isView ? 9 : U(4.5)
    const left = Math.round(tx - ((boxes - 1) * step) / 2 - (isView ? 4 : U(2)))
    const tops: { x: number; w: number; top: number }[] = []
    for (let k = 0; k < boxes; k++) {
      const bw = isView ? 6 + (k % 2) * 3 : U(3.5 + (k % 2) * 1.5)
      const bh = isView ? 5 + ((k + 1) % 3) : U(3 + ((k + 1) % 3))
      const bx = left + k * step
      box(bx, floorY + U(1), bw, bh, k)
      tops.push({ x: bx, w: bw, top: floorY + U(1) - bh - 1 })
    }
    for (const [n, k] of [[1, boxes], [boxes - 2, boxes + 1]] as const) {
      const under = tops[n]!
      const bw = Math.max(3, under.w - (isView ? 3 : U(1.5)))
      box(under.x + Math.floor((under.w - bw) / 2), under.top, bw, isView ? 4 : U(2.5), k)
    }
  }

  // A side table with milk and cookies (on the card): a full plate, or one cookie with a bite out of it and crumbs.
  const sx = Math.round(w * 0.9)
  if (isCard) {
  const tableY = floorY - Math.round(h * 0.18)
  rect(sx - U(5), tableY, sx + U(5), tableY + U(1), 0x6a4222)
  rect(sx - U(5), tableY + U(1), sx + U(5), tableY + U(1) + 1, 0x4a2c18)
  rect(sx - U(1), tableY + U(1), sx + U(1), floorY, 0x5a3418)
  rect(sx - U(3), floorY - 1, sx + U(3), floorY, 0x4a2c18)
  rect(sx - U(5), tableY - 1, sx + U(1), tableY, 0xf4f0e8) // the plate
  // Round cookies with chocolate chips: three before Santa; after, one left whole, one with a
  // bite out of it, and crumbs on the plate.
  const cookie = (cx: number, bitten: boolean) => {
    for (let dy = 0; dy < 2; dy++)
      for (let dx = 0; dx < 3; dx++) {
        if (bitten && dx === 2) continue
        if (bitten && dx === 1 && dy === 0) continue
        put(cx + dx, tableY - 2 - dy, (dx + dy) % 2 ? 0xc8884a : 0xd89a58)
      }
    put(cx + 1, tableY - 2, 0x4a2a18)
  }
  const plate0 = sx - U(5) + 1
  if (r.stage.isAfter) {
    cookie(plate0, false)
    cookie(plate0 + 4, true)
    for (const [dx, c] of [[3, 0xc8884a], [7, 0xd89a58], [8, 0xc8884a]] as const) put(plate0 + dx, tableY - 2, c)
  } else for (let k = 0; k < 3; k++) cookie(plate0 + k * 4, false)
  const glassH = U(4)
  const milk = r.stage.isAfter ? 0.45 : 0.9
  for (let y = tableY - glassH; y < tableY; y++)
    for (let x = sx + U(2); x < sx + U(2) + U(2); x++) {
      const t = (tableY - y) / glassH
      put(x, y, t <= milk ? 0xf8f8f4 : 0xb8c8d0)
    }

  // The wall clock, above the table; its hands are drawn each frame.
  r.clock = { x: sx, y: Math.round(h * 0.32), r: Math.max(2, Math.round(h * 0.08)) }
  for (let y = -r.clock.r - 1; y <= r.clock.r + 1; y++)
    for (let x = -r.clock.r - 1; x <= r.clock.r + 1; x++) {
      const d = Math.hypot(x, y)
      if (d <= r.clock.r + 1) put(r.clock.x + x, r.clock.y + y, d > r.clock.r ? 0x5a3418 : 0xf0e8d4)
    }
  } else r.clock = { x: -100, y: -100, r: 0 }

  // The garland along the ceiling, with a string of lights.
  for (let x = 0; x < w; x++) {
    const sag = Math.round(Math.abs(Math.sin((x / w) * Math.PI * Math.max(3, Math.round(w / (40 * S))))) * U(2))
    for (let k = 0; k <= U(1); k++) put(x, U(1) + sag + k, hash(x, k + 9) < 0.5 ? 0x2a6a32 : 0x1e5428)
  }
  const swags = Math.max(3, Math.round(w / (40 * S)))
  for (let k = 0; k < swags; k++) r.strings.push({ x0: (w * k) / swags, y0: U(1), x1: (w * (k + 1)) / swags, y1: U(1), sag: U(2), gap: U(4) })

  // Night dims the room; the fire, the tree and the window bring their own light later.
  // Near the fire it stays brighter: the mantel and the stockings are lit by it.
  if (r.light > 0) for (let i = 0; i < base.length; i++) if (!r.glass[i]) base[i] = mixColor(base[i]!, 0x140c10, r.light * (1 - Math.min(0.75, r.glowMap[i]! * 2.2)))

  // The title over it all, undimmed.
  if (f > 0) {
    let x = Math.round(w * 0.5 - widthAt(f) / 2)
    for (const ch of chars) {
      const g = glyph(ch)
      for (let gy = 0; gy < 7; gy++)
        for (let gx = 0; gx < g[0]!.length; gx++) {
          if (g[gy]![gx] !== '#') continue
          for (let yy = 0; yy < f; yy++)
            for (let xx = 0; xx < f; xx++) {
              put(x + gx * f + xx + 1, titleY + gy * f + yy + 1, 0x4a1418)
              put(x + gx * f + xx, titleY + gy * f + yy, mix(0xfff0b0, 0xe8a830, (gy * f + yy) / (7 * f)))
            }
        }
      x += g[0]!.length * f + f
    }
  }

  // The outdoors through the glass: the sky, the neighbors' roofs, snow or grass.
  paintOutdoors(r, season, cond)
  const rand = rng(17 + w)
  // The window is small, so snow falls thicker past it than the engine's usual.
  r.fall = makeFall(season, cond, wx0, wy0, wx1, wy1, S, r.isNight, rand, 4)

  const panes: number[] = []
  const warm: number[] = []
  for (let i = 0; i < r.glass.length; i++) {
    if (r.glass[i]) panes.push(i)
    else if (r.glowMap[i]! > 0) warm.push(i)
  }
  r.panes = Int32Array.from(panes)
  r.warm = Int32Array.from(warm)
}

/** The view through the window, drawn once per build. */
const paintOutdoors = (r: Room, season: Season, cond: Conditions) => {
  const { w, win } = r
  const out = r.outdoors
  const phase = cond.phase
  const overcast = cond.cloud === 'overcast' ? (cond.lightning === 'near' ? 0.8 : 0.6) : 0
  const skies: Record<string, readonly [number, number]> = {
    day: [0x7aa8d8, 0xd8e6f2],
    dawn: [0x5a6aa8, 0xffb89a],
    dusk: [0x3a3a7a, 0xff9a6a],
    night: [0x060a1a, 0x1c2848],
  }
  const [top, low] = skies[phase]!
  const gray = phase === 'night' ? 0x16181e : 0xa8aeb8
  const isSnowGround = season === 'winter' || isSnowy(cond)
  const horizon = Math.round(win.y0 + (win.y1 - win.y0) * 0.62)
  const rand = rng(5 + w)
  for (let y = win.y0; y <= win.y1; y++) {
    const t = (y - win.y0) / Math.max(1, horizon - win.y0)
    for (let x = win.x0; x <= win.x1; x++) {
      let c = mixColor(mix(top, low, Math.min(1, t)), gray, overcast)
      if (y >= horizon) {
        const g = isSnowGround ? (phase === 'night' ? 0x7a86a0 : 0xeef2f8) : phase === 'night' ? 0x1e3020 : 0x5a8a3a
        c = mix(g, 0x000000, ((y - horizon) / Math.max(1, win.y1 - horizon)) * 0.15)
      }
      out[y * w + x] = c
    }
  }
  // Stars, on a clear night.
  if (phase === 'night' && cond.cloud !== 'overcast' && cond.haze === 'none')
    for (let k = 0; k < ((win.x1 - win.x0) * (horizon - win.y0)) / 14; k++) {
      const x = win.x0 + Math.floor(rand() * (win.x1 - win.x0))
      const y = win.y0 + Math.floor(rand() * (horizon - win.y0 - 2))
      out[y * w + x] = mix(out[y * w + x]!, 0xe8ecff, 0.4 + rand() * 0.5)
    }
  const beforeHouses = out.slice()
  // The houses across the street: dark roofs, warm windows and strings of colored lights after dark.
  const u = r.h / 40
  let x = win.x0 - Math.floor(rand() * 6)
  while (x < win.x1) {
    const hw = Math.max(6, Math.round((8 + rand() * 8) * u))
    const hh = Math.max(3, Math.round((3 + rand() * 3) * u))
    const roof = Math.round(hh * 0.8)
    const wall = phase === 'night' ? 0x2a2630 : 0xb89a7a
    for (let dx = 0; dx < hw; dx++) {
      const px = x + dx
      if (px < win.x0 || px > win.x1) continue
      for (let dy = 0; dy < hh; dy++) {
        const y = horizon - dy
        out[y * w + px] = (dx % 4 === 2 && dy === Math.floor(hh / 2)) ? (phase === 'night' ? 0xffd890 : 0x5a6a7a) : wall
      }
      const peak = Math.round(roof * (1 - Math.abs(dx - hw / 2) / (hw / 2)))
      for (let dy = 0; dy < peak; dy++) {
        const y = horizon - hh - dy
        if (y >= win.y0) out[y * w + px] = isSnowGround && dy === peak - 1 ? 0xf0f4fa : phase === 'night' ? 0x1a161e : 0x6a3a2a
      }
      // The neighbors' Christmas lights along the eaves.
      if (phase !== 'day' && dx % 2 === 0) {
        const y = horizon - hh
        if (y >= win.y0) out[y * w + px] = LIGHTS.christmas[(dx >> 1) % 4]!
      }
    }
    x += hw + Math.round((2 + rand() * 6) * u)
  }
  // The sky's weather, in the sky the houses leave open through the glass.
  r.open = openAir(out, beforeHouses)
  for (let i = 0; i < r.open.length; i++) if (!r.glass[i] || i >= horizon * w) r.open[i] = 0
  r.skyWx = makeSkyWeather(cond, out, r.open, w, win.x0, win.x1, win.y0, horizon, r.S, phase === 'night', rng(41 + w))
  if (cond.haze !== 'none' || cond.precip === 'drizzle') {
    const veil = phase === 'night' ? 0x30343e : 0xc8ccd4
    const amt = cond.haze === 'fog' ? 0.55 : cond.haze === 'mist' ? 0.3 : 0.25
    for (let y = win.y0; y <= win.y1; y++) for (let x = win.x0; x <= win.x1; x++) out[y * w + x] = mix(out[y * w + x]!, veil, amt)
  }
}

/** Moves the room on a frame: the fire, the snow at the window, and the stage as the clock moves on. */
export const stepRoom = (r: Room, rand: () => number = Math.random) => {
  r.tick++
  // Every few seconds: has the night moved on (the sleigh, or Santa having been)?
  if (r.tick % 25 === 0) {
    const next = resolveStage(r.sceneOption, new Date(r.now()))
    if (next.isAfter !== r.stage.isAfter || next.isSleigh !== r.stage.isSleigh) {
      r.stage = next
      build(r)
    }
    r.stage = next
  }
  stepFire(r.fire, rand)
  if (r.roof) stepRooftop(r.roof, r.tick, rand)
  if (r.skyWx) stepSkyWeather(r.skyWx)
  if (r.fall) stepFall(r.fall, r.tick, windPush(r.cond.wind), rand)
  if (r.flash > 0) r.flash--
  else if (r.cond.lightning !== 'none' && rand() < (r.cond.lightning === 'near' ? 0.02 : 0.008)) r.flash = r.cond.lightning === 'near' ? 4 : 2
}

/** Paints the room's pixels for this frame over its base layer. */
export const paintRoom = (r: Room): Uint32Array => {
  if (r.roof) return paintRooftop(r.roof, r.tick, r.flash)
  const { w, h } = r
  const px = r.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  // The outdoors, snow or rain falling past, a flash of lightning.
  for (const i of r.panes) px[i] = r.outdoors[i]!
  if (r.skyWx) paintSkyWeather(px, w, r.skyWx, r.open, r.tick, r.cond.phase === 'night')
  const glassAt = (x: number, y: number) => isIn(x, y) && r.glass[y * w + x] === 1
  // Freezing rain glazes everything it lands on.
  if (r.cond.precip === 'freezing') paintGlaze(px, r.tick, i => r.glass[i] === 1 && !r.open[i], r.cond.phase === 'night')
  if (r.fall) paintFall(px, w, r.fall, r.cond, windPush(r.cond.wind), glassAt)
  if (r.flash > 0) {
    for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, r.glass[i] ? (r.flash >= 3 ? 0.55 : 0.25) : r.flash >= 3 ? 0.15 : 0.05)
  }

  // Firelight and the tree's glow on the room, the fire itself.
  const glow = (r.isNight ? 0.45 : 0.18) * r.fire.glow
  // 0xffa04a mixed in, written out: this runs for every pixel the fire lights, every frame.
  for (const i of r.warm) {
    const k = r.glowMap[i]! * glow
    const p = px[i]!
    const red = (p >> 16) & 0xff
    const green = (p >> 8) & 0xff
    const blue = p & 0xff
    px[i] = (Math.round(red + (0xff - red) * k) << 16) | (Math.round(green + (0xa0 - green) * k) << 8) | Math.round(blue + (0x4a - blue) * k)
  }
  paintFire(px, w, r.fire, r.fireX, r.fireBottom, r.isNight ? 0x3a3034 : 0x8a8a90)

  // The bulbs on the tree, twinkling; the star; the strings of lights.
  const lit = r.light > 0.2
  for (const b of r.bulbs) {
    const on = (Math.imul(b.seed + 1, 2654435761) + (r.tick >> 2)) % 7 !== 0
    const c = on ? b.color : mix(b.color, 0x000000, 0.6)
    px[b.y * w + b.x] = c
    if (r.kind === 'view' && isIn(b.x + 1, b.y)) px[b.y * w + b.x + 1] = c
    if (lit && on)
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
        const x = b.x + dx
        const y = b.y + dy
        if (isIn(x, y)) px[y * w + x] = mix(px[y * w + x]!, b.color, 0.3)
      }
  }
  const starOn = Math.floor(r.tick / 8) % 2 === 0
  for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const x = r.star.x + dx
    const y = r.star.y + dy
    if (isIn(x, y)) px[y * w + x] = dx === 0 && dy === 0 ? (starOn ? 0xfff8c0 : 0xffe070) : 0xffd84a
  }
  for (const s of r.strings) paintLights(px, w, s.x0, s.y0, s.x1, s.y1, s.sag, s.gap, LIGHTS.christmas, r.tick, lit)

  // The clock's hands at the real time.
  const d = new Date(r.now())
  const minutes = d.getHours() * 60 + d.getMinutes()
  const hand = (turns: number, length: number, color: number) => {
    const a = turns * Math.PI * 2 - Math.PI / 2
    for (let k = 0; k <= length; k += 0.5) {
      const x = Math.round(r.clock.x + Math.cos(a) * k)
      const y = Math.round(r.clock.y + Math.sin(a) * k)
      if (isIn(x, y)) px[y * w + x] = color
    }
  }
  hand(((minutes / 60) % 12) / 12, r.clock.r * 0.55, 0x2a1a14)
  hand((minutes % 60) / 60, r.clock.r * 0.9, 0x4a2a1a)
  return px
}

/** The room's pixels as the terminal's cells. */
export const roomCells = (r: Room, px: Uint32Array) => toCellsFine(r.columns, r.rows, px)
