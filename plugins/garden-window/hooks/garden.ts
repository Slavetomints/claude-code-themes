// The Garden theme's scene: a Japanese garden through the seasons, drawn two ways (a wide
// strip above the prompt and the welcome card). A maple that blossoms pink in spring, greens
// in summer, turns red in autumn and stands bare under snow in winter; a koi pond dotted with
// lily pads and crossed by stepping stones, the carp turning under the surface; a stone
// lantern, snow-capped in winter and lit at night; an arched red bridge; and a bamboo grove
// and pagoda behind. The season, sun and weather are the real ones.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { isSnowy, makeSkyWeather, openAir, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

/** A koi: `home` is the row it swims along, `y` where it is now, swaying a little about it. */
type Koi = { x: number; y: number; home: number; dir: 1 | -1; speed: number; phase: number; color: number; spot: number; len: number }
type Petal = { x: number; y: number; vy: number; vx: number; phase: number; color: number }
type Lily = { x: number; y: number; r: number; flower: number }
type Bug = { x: number; y: number; phase: number; vx: number; color: number }

/** The garden's state: the maple, the koi pond, the stone lantern, the bridge and everything that moves. */
export type Scene = {
  kind: Kind
  columns: number
  rows: number
  S: number
  w: number
  h: number
  season: Season
  cond: Conditions
  now: () => number
  title: string
  base: Uint32Array
  /** 1 on the pond's surface: ripples, reflections and koi go here. */
  pond: Uint8Array
  /** 1 on open sky, for petals and snow and the title. */
  sky: Uint8Array
  letter: Uint8Array
  waterline: number
  lantern: { x: number; y: number; lit: number }
  koi: Koi[]
  /** The basin's left and right edge on each row of the pond, for the koi to turn at. */
  pondRows: ([number, number] | undefined)[]
  petals: Petal[]
  /** What falls when the weather says so: rain, snow, sleet, hail and the rest. */
  fall: Fall | undefined
  /** Clouds, wind, a distant thunderhead or a tornado, and the open sky they show in. */
  skyWx: SkyWeather | undefined
  open: Uint8Array
  lilies: Lily[]
  fireflies: Bug[]
  dragonflies: Bug[]
  flash: number
  isNight: boolean
  hasTitle: boolean
  tick: number
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The tree's look for the season: its leaf colors, and what drifts down. */
const foliageOf = (season: Season): { leaves: readonly number[]; drift: number[] | undefined; bare: boolean } => {
  switch (season) {
    case 'spring': return { leaves: [0xffc8dc, 0xffb0cc, 0xff9ab8, 0xffe0ec], drift: [0xffc8dc, 0xffb0cc, 0xffffff], bare: false }
    case 'summer': return { leaves: [0x3a8a3a, 0x2e7a32, 0x4aa84a, 0x55b855], drift: undefined, bare: false }
    case 'autumn': return { leaves: [0xd84828, 0xe87838, 0xc83020, 0xf0a040], drift: [0xd84828, 0xe87838, 0xf0a040], bare: false }
    default: return { leaves: [0x6a5038], drift: [0xffffff], bare: true }
  }
}

/** The card's title, and the clock the scene is drawn at. */
export type SceneOptions = { title?: string; now?: () => number }

/** The garden at a size, for the season and the conditions. */
export const makeScene = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'day' }, opts: SceneOptions = {}, S = SCALE): Scene => {
  const w = columns * S
  const h = rows * 2 * S
  const now = opts.now ?? Date.now
  const r: Scene = {
    kind, columns, rows, S, w, h, season, cond, now,
    title: opts.title ?? '',
    base: new Uint32Array(w * h),
    pond: new Uint8Array(w * h),
    sky: new Uint8Array(w * h),
    letter: new Uint8Array(w * h),
    waterline: 0,
    lantern: { x: 0, y: 0, lit: cond.phase === 'night' ? 1 : cond.phase === 'dusk' || cond.phase === 'dawn' ? 0.5 : 0 },
    koi: [],
    pondRows: [],
    petals: [],
    fall: undefined,
    skyWx: undefined,
    open: new Uint8Array(0),
    lilies: [],
    fireflies: [],
    dragonflies: [],
    flash: 0,
    isNight: cond.phase === 'night',
    hasTitle: false,
    tick: 0,
  }
  build(r)
  return r
}

const drawTitle = (r: Scene, text: string, cx: number, topY: number, f: number) => {
  const chars = text.toUpperCase().split('')
  const width = chars.reduce((s, ch) => s + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  let x = Math.round(cx - width / 2)
  for (const ch of chars) {
    const g = glyph(ch)
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) {
          const px = x + gx * f + xx, py = topY + gy * f + yy
          if (px >= 0 && px < r.w && py >= 0 && py < r.h) { r.base[py * r.w + px] = mix(0x3a2a2e, 0x8a4a5a, (gy * f + yy) / (7 * f)); r.letter[py * r.w + px] = 1 }
        }
      }
    x += g[0]!.length * f + f
  }
}

const SKIES: Record<string, readonly [number, number]> = {
  day: [0x8fbfe0, 0xdcecf2],
  dawn: [0x6a7ab0, 0xf4c8a8],
  dusk: [0x4a4a86, 0xe0a088],
  night: [0x0a1024, 0x1c2a44],
}

const build = (r: Scene) => {
  const { w, h, S, kind, season, cond } = r
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = r.base
  base.fill(0); r.pond.fill(0); r.sky.fill(0); r.letter.fill(0)
  const night = r.isNight
  const phase = cond.phase
  const snow = season === 'winter' || isSnowy(cond)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (isIn(x, y)) base[at(x, y)] = c }
  const fill = (x0: number, y0: number, x1: number, y1: number, c: number) => { for (let y = Math.round(y0); y <= Math.round(y1); y++) for (let x = Math.round(x0); x <= Math.round(x1); x++) put(x, y, c) }
  const overcast = cond.cloud === 'overcast' ? 0.5 : 0
  const gray = night ? 0x1c1e26 : 0xb2b6bc
  const dk = (c: number, a = night ? 0.5 : 0) => mixColor(c, 0x0a0e18, a)

  // Sky.
  const skyBottom = Math.round(h * (isCard ? 0.34 : 0.4))
  const [top, low] = SKIES[phase] ?? SKIES.day!
  for (let y = 0; y < skyBottom; y++) {
    const c = mixColor(mix(top, low, y / skyBottom), gray, overcast)
    for (let x = 0; x < w; x++) { base[at(x, y)] = c; r.sky[at(x, y)] = 1 }
  }
  if (night && cond.cloud !== 'overcast' && cond.haze === 'none') {
    const rand = rng(11 + w)
    for (let k = 0; k < (w * skyBottom) / (80 * S); k++) { const x = Math.floor(rand() * w), y = Math.floor(rand() * skyBottom * 0.8); base[at(x, y)] = mix(base[at(x, y)]!, 0xe6ecff, 0.4 + rand() * 0.5) }
    // The moon.
    const mx = Math.round(w * 0.82), my = Math.round(skyBottom * 0.36), rr = U(2.4)
    for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) if (dx * dx + dy * dy <= rr * rr) put(mx + dx, my + dy, 0xf0f0d8)
  }

  const beforeLand = base.slice()
  const hillTop = skyBottom

  // A pagoda set back in the middle: three storeys stacked up from the hill, each with a
  // swept tiled roof, narrowing toward the top.
  {
    const px0 = Math.round(w * 0.52)
    const roof = dk(night ? 0x3a2630 : 0x8a4038)
    const roofHi = dk(night ? 0x4a3038 : 0xa05048)
    const body = dk(night ? 0x2a2026 : 0x5a4642)
    let y = hillTop + U(2) // base sits on the hill
    let tw = U(6)
    for (let tier = 0; tier < 3; tier++) {
      const storeyH = U(2)
      fill(px0 - tw * 0.5, y - storeyH, px0 + tw * 0.5, y, body) // the storey
      if (tier === 0) for (let dy = 1; dy < storeyH; dy++) put(px0, y - dy, night ? 0xffcf7a : 0xd8c0a0) // a lit doorway on the ground floor
      // a solid tiled roof, widest at the eaves and narrowing to a ridge, corners turned up
      const ry = y - storeyH
      const roofH = Math.max(2, U(1.5))
      for (let dyr = 0; dyr < roofH; dyr++) {
        const ww = Math.round(tw * (1 - dyr / roofH))
        for (let dx = -ww; dx <= ww; dx++) put(px0 + dx, ry - dyr, dyr === 0 ? roofHi : roof)
      }
      put(px0 - tw, ry - 1, roofHi); put(px0 + tw, ry - 1, roofHi) // up-turned eave tips
      y = ry - roofH + 1; tw = Math.max(U(2.5), tw * 0.68)
    }
    put(px0, y - 1, body); put(px0, y - 2, roofHi) // finial
  }

  // A bamboo grove on the far right, slender stalks with leaf tufts.
  {
    const bcol = snow ? (night ? 0x4a5a56 : 0xaebfb2) : night ? 0x24402c : 0x4a8a46
    const leaf = snow ? (night ? 0x5a6a66 : 0xc2d2c6) : night ? 0x2e5236 : 0x62a850
    const brand = rng(53 + w)
    for (let k = 0; k < (isCard ? 6 : 9); k++) {
      const sx = Math.round(w * (isCard ? 0.78 : 0.82) + k * U(1.6) - U(5))
      const sh = U(10 + brand() * 5)
      const topY = hillTop - sh + U(2)
      for (let y = hillTop + U(2); y > topY; y--) {
        put(sx, y, bcol)
        if ((hillTop + U(2) - y) % Math.max(2, U(2.4) | 0) === 0) put(sx, y, mix(bcol, 0xffffff, 0.25)) // node
      }
      // a couple of leaf tufts near the top
      for (let l = 0; l < 3; l++) { const ly = topY + U(l * 1.4); for (let d = 0; d < U(2.5); d++) { put(sx + d, ly - d, leaf); put(sx - d, ly - d - 1, leaf) } }
    }
  }

  // Distant hills behind the garden.
  const hillColor = snow ? (night ? 0x2a3242 : 0xdce6ee) : night ? 0x18241c : season === 'autumn' ? 0x4a5236 : 0x3a5a36
  for (let x = 0; x < w; x++) {
    const ridge = hillTop + Math.round(Math.sin(x * 0.03) * U(2) + Math.sin(x * 0.09 + 1) * U(1.2))
    for (let y = ridge; y < hillTop + U(5); y++) if (isIn(x, y)) { base[at(x, y)] = mix(hillColor, 0x000000, (y - ridge) / Math.max(1, U(5)) * 0.3); r.sky[at(x, y)] = 0 }
  }

  // A row of flowering cherry trees along the far bank, pink in spring.
  {
    const fol2 = foliageOf(season)
    const trunk = mixColor(0x4a3528, 0x0a0e18, night ? 0.5 : 0)
    const baseY = hillTop + U(4.5)
    const brand = rng(29 + w)
    for (let cx = Math.round(w * 0.04); cx < w * 0.98; cx += U(4.5)) {
      if (Math.abs(cx - w * 0.52) < U(5)) { brand(); continue } // leave the pagoda room to stand
      const cr = U(2.1 + brand() * 1.2)
      const cy = baseY - cr - U(1.5)
      for (let y = baseY; y > cy + cr * 0.4; y--) put(cx, y, trunk) // short trunk
      for (let dy = -cr; dy <= cr * 0.85; dy++) for (let dx = -cr; dx <= cr; dx++) {
        if (Math.hypot(dx, dy * 1.2) > cr) continue
        const x = cx + dx, y = cy + dy
        if (!isIn(x, y)) continue
        if (fol2.bare) { if (hash(x, y) < 0.22) put(x, y, trunk); if (snow && hash(x + 2, y) < 0.12) put(x, y, 0xeef4fc) }
        else if (hash(x, y) < 0.86) { const c = fol2.leaves[Math.floor(hash(x, y + 3) * fol2.leaves.length)]!; put(x, y, mixColor(dy > cr * 0.4 ? mix(c, 0x000000, 0.18) : c, 0x101820, night ? 0.5 : 0)) }
      }
    }
  }

  // The pond, filling the lower middle; a grassy or snowy bank in front.
  const waterTop = Math.round(h * (isCard ? 0.5 : 0.52))
  const waterBottom = Math.round(h * (isCard ? 0.84 : 0.9))
  r.waterline = waterTop
  const groundTop = hillTop + U(4)
  const ground = snow ? (night ? 0x9aa6bc : 0xeef2f8) : night ? 0x1a2e1c : season === 'autumn' ? 0x6a6238 : 0x3e7a3a
  for (let y = groundTop; y < h; y++) for (let x = 0; x < w; x++) base[at(x, y)] = mix(ground, 0x000000, Math.min(0.35, (y - groundTop) / h * 0.5))
  const pondDeep = night ? 0x0c1a24 : 0x244a52
  const pondLow = night ? 0x060f16 : 0x152e34
  const pondL = Math.round(w * 0.1), pondR = Math.round(w * 0.92)
  r.pondRows = []
  for (let y = waterTop; y < waterBottom; y++) {
    const t = (y - waterTop) / Math.max(1, waterBottom - waterTop)
    for (let x = pondL; x < pondR; x++) {
      // The pond is an ellipse-ish basin, narrowing at the ends.
      const edge = Math.abs(x - w * 0.5) / (w * 0.42)
      if (edge > 1 - t * 0.2 && t < 0.5) continue
      base[at(x, y)] = mixColor(mix(pondDeep, pondLow, t), gray, overcast * 0.4)
      r.pond[at(x, y)] = 1
      const row = r.pondRows[y]
      r.pondRows[y] = row ? [Math.min(row[0], x), Math.max(row[1], x)] : [x, x]
    }
  }

  // A stone edging around the pond.
  for (let x = 0; x < w; x++) for (let y = waterTop - U(1); y <= waterTop; y++) if (isIn(x, y) && r.pond[at(x, y + 1)]) put(x, y, snow ? 0xd8dee6 : 0x8a847a)

  // Stepping stones across the water, a path from the near bank.
  {
    const stoneC = snow ? 0xdfe6ee : night ? 0x4a4e54 : 0x8e887e
    const sxs = [0.5, 0.58, 0.66, 0.74]
    for (let i = 0; i < sxs.length; i++) {
      const sx = Math.round(w * sxs[i]!)
      const sy = waterTop + U(2) + Math.round((i % 2 === 0 ? 0 : 1.6) * U(1) + i * U(1.1))
      const rw = U(2.4), rh = U(1.3)
      for (let dy = -rh; dy <= rh; dy++) for (let dx = -rw; dx <= rw; dx++) if ((dx * dx) / (rw * rw) + (dy * dy) / (rh * rh) <= 1) {
        put(sx + dx, sy + dy, dy < 0 ? mix(stoneC, 0xffffff, 0.2) : mix(stoneC, 0x000000, 0.3))
        r.pond[at(((sx + dx) % w + w) % w, ((sy + dy) % h + h) % h)] = 0
      }
    }
  }

  // Lily pads scattered on the pond, a few with a lotus flower.
  {
    const lrand = rng(71 + w)
    const pad = night ? 0x1c3a24 : 0x2e6a36
    const padHi = night ? 0x2a4e30 : 0x3f8a46
    r.lilies = []
    const nL = isCard ? 7 : 9
    for (let k = 0; k < nL; k++) {
      const lx = Math.round(w * (0.14 + lrand() * 0.74))
      const ly = Math.round(waterTop + U(3) + lrand() * (waterBottom - waterTop - U(5)))
      if (!r.pond[at(lx, ly)]) continue
      const rr = U(1.4 + lrand() * 1.2)
      const flower = lrand() < 0.4 ? (season === 'summer' ? 0xff8ab0 : 0xf0e0ec) : 0
      r.lilies.push({ x: lx, y: ly, r: rr, flower })
      for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) {
        if (dx * dx + dy * dy > rr * rr) continue
        // a notch so it reads as a lily pad
        if (dx > rr * 0.3 && Math.abs(dy) < rr * 0.35) continue
        put(lx + dx, ly + dy, dy < 0 ? padHi : pad)
        r.pond[at(((lx + dx) % w + w) % w, ((ly + dy) % h + h) % h)] = 0
      }
      if (flower) { put(lx, ly - 1, flower); put(lx - 1, ly - 1, mix(flower, 0xffffff, 0.3)); put(lx, ly - 2, mix(flower, 0xffffff, 0.3)); put(lx, ly, night ? 0xd8c870 : 0xffe88a) }
    }
  }

  // The arched red bridge over the near end of the pond, with a railing and a reflection.
  const bx = Math.round(w * (isCard ? 0.3 : 0.32))
  const bw = U(isCard ? 24 : 22)
  const byBase = waterTop + U(3)
  const red = mixColor(0xc84230, 0x101018, night ? 0.5 : 0)
  const redDk = mixColor(0x92301c, 0x101018, night ? 0.5 : 0)
  for (let dx = -bw / 2; dx <= bw / 2; dx++) {
    const t = dx / (bw / 2)
    const arch = byBase - Math.round((1 - t * t) * U(6))
    for (let k = 0; k < U(2.2); k++) put(bx + dx, arch + k, k === 0 ? red : redDk) // deck
    put(bx + dx, arch - U(2), red) // railing top
    if (Math.round(dx) % Math.max(2, U(2) | 0) === 0) put(bx + dx, arch - U(1), redDk) // balusters
    if (Math.abs(dx) > bw / 2 - U(1)) for (let y = arch; y < byBase + U(4); y++) put(bx + dx, y, redDk) // posts
    // reflection
    if (r.pond[at(((bx + Math.round(dx)) % w + w) % w, Math.min(h - 1, byBase + U(3)))]) for (let k = 1; k <= U(3); k++) { const ry = byBase + U(3) + k; if (isIn(bx + dx, ry) && r.pond[at(bx + Math.round(dx), ry)] && hash(bx + dx, ry) < 0.5) put(bx + dx, ry, mix(base[at(bx + Math.round(dx), ry)]!, red, 0.25)) }
  }

  // The stone lantern (yukimi-doro) on the far bank: a wide snow-viewing lantern, clearly tiered.
  {
    const lx = Math.round(w * (isCard ? 0.7 : 0.74))
    const ground2 = waterTop - U(1)
    const stone = night ? 0x6e6c64 : 0xaaa296
    const stoneHi = mix(stone, 0xffffff, 0.24)
    const stoneLo = mix(stone, 0x000000, 0.32)
    const legH = U(3.5)
    const boxH = U(4)
    const boxHalf = U(3)
    const boxY = ground2 - legH - boxH
    r.lantern = { x: lx, y: boxY + U(2), lit: r.lantern.lit }
    // a base platform and three legs
    for (let dx = -U(3); dx <= U(3); dx++) put(lx + dx, ground2, stoneLo)
    for (const dx of [-U(2.4), 0, U(2.4)]) for (let y = ground2 - 1; y > ground2 - legH; y--) { put(lx + dx, y, stone); put(lx + dx - 1, y, stoneHi); put(lx + dx + 1, y, stoneLo) }
    // the fire box with a big lit window
    for (let dy = 0; dy < boxH; dy++) for (let dx = -boxHalf; dx <= boxHalf; dx++) {
      const win = Math.abs(dx) <= boxHalf - U(0.9) && dy >= U(0.8) && dy <= boxH - U(0.8)
      put(lx + dx, boxY + dy, win ? (night ? 0xffd27a : 0xf6ead0) : dx < -boxHalf + U(1) ? stoneHi : dx > boxHalf - U(1) ? stoneLo : stone)
    }
    // the wide tiled roof: a solid sweep, widest at the eaves, narrowing to a ridge
    const roofY = boxY - 1
    const roofHalf = U(5.5)
    const roofH = Math.max(2, U(2.4))
    for (let dyr = 0; dyr < roofH; dyr++) {
      const ww = Math.round(roofHalf * (1 - dyr / roofH))
      for (let dx = -ww; dx <= ww; dx++) put(lx + dx, roofY - dyr, dyr === 0 ? stoneLo : dyr >= roofH - 1 ? stoneHi : stone)
    }
    put(lx - roofHalf, roofY - 1, stoneHi); put(lx + roofHalf, roofY - 1, stoneHi) // up-turned eave tips
    put(lx, roofY - roofH, stone); put(lx, roofY - roofH - 1, stoneHi) // finial
    if (snow) for (let dx = -roofHalf; dx <= roofHalf; dx++) { const topDyr = Math.round((roofH - 1) * (1 - Math.abs(dx) / roofHalf)); put(lx + dx, roofY - topDyr - 1, 0xf4f8fc) } // snow along the ridge
  }

  // The maple, on the near bank to the left, its crown over the pond.
  const tx = Math.round(w * (isCard ? 0.15 : 0.13))
  const groundY = waterTop + U(1)
  const fol = foliageOf(season)
  const bark = mixColor(0x5a4030, 0x101018, night ? 0.5 : 0)
  for (let y = groundY; y > groundY - U(13); y--) { const xx = tx + Math.round(Math.sin((groundY - y) * 0.3) * U(1)); put(xx, y, bark); put(xx + 1, y, mix(bark, 0x000000, 0.3)) }
  const crownY = groundY - U(13)
  const crownR = U(isCard ? 10 : 9)
  for (let dy = -crownR; dy <= crownR * 0.7; dy++) for (let dx = -crownR; dx <= crownR; dx++) {
    const d = Math.hypot(dx, dy * 1.3)
    if (d > crownR) continue
    const x = tx + dx + U(3), y = crownY + dy
    if (!isIn(x, y)) continue
    if (fol.bare) { if (hash(x, y) < 0.14) put(x, y, bark); if (snow && hash(x + 3, y) < 0.07) put(x, y, 0xf4f8fc) }
    else if (hash(x, y) < 0.82) { const c = fol.leaves[Math.floor(hash(x, y + 5) * fol.leaves.length)]!; put(x, y, mixColor(d > crownR * 0.8 ? mix(c, 0x000000, 0.2) : c, 0x101820, night ? 0.45 : 0)) }
  }

  // A clipped shrub and a rock on the near bank, for a foreground anchor.
  {
    const rx = Math.round(w * 0.9)
    const rockC = snow ? 0xcfd6de : night ? 0x30343a : 0x6e6a64
    for (let dy = 0; dy < U(2.5); dy++) for (let dx = -U(2.5); dx <= U(2.5); dx++) if ((dx * dx) / (U(2.5) ** 2) + (dy * dy) / (U(2.5) ** 2) <= 1 && dy >= -dx * 0.2) put(rx + dx, groundY + U(1) + dy, dy < U(1) ? mix(rockC, 0xffffff, 0.15) : mix(rockC, 0x000000, 0.25))
    const shrubC = snow ? 0xdfe8ee : night ? 0x1e3622 : season === 'autumn' ? 0x8a6a30 : 0x2e6a32
    const sx = Math.round(w * 0.04)
    for (let dy = -U(2); dy <= U(1.5); dy++) for (let dx = -U(2.5); dx <= U(2.5); dx++) if (Math.hypot(dx, dy * 1.3) <= U(2.3) && hash(sx + dx, groundY + dy) < 0.85) put(sx + dx, groundY + U(1) + dy, mix(shrubC, 0x000000, dy > 0 ? 0.3 : 0))
  }

  // The sky's weather, in whatever sky the hill, the pagoda and the trees leave open.
  r.open = openAir(base, beforeLand)
  for (let i = 0; i < r.open.length; i++) if (i >= skyBottom * w) r.open[i] = 0
  r.skyWx = makeSkyWeather(cond, base, r.open, w, 0, w, 0, skyBottom, S, night, rng(41 + w))

  // The card's title across the sky.
  if (isCard && r.title) {
    const cols = r.title.toUpperCase().split('').reduce((s, ch) => s + glyph(ch)[0]!.length, 0) + Math.max(0, r.title.length - 1)
    let f = 0
    for (let k = 1; k <= 7 * S; k++) if (7 * k <= h * 0.16 && cols * k <= w * 0.5) f = k
    if (f > 0) { drawTitle(r, r.title, Math.round(w * 0.5), U(3), f); r.hasTitle = true }
  }

  // Koi in the pond: a few slender carp, mostly a solid natural colour, some a white koi with
  // a single red head spot (tancho). `spot` is 0 for a plain koi.
  const krand = rng(19 + w)
  const nk = Math.max(3, Math.round((w * (waterBottom - waterTop)) / (2800 * S)))
  r.koi = Array.from({ length: nk }, (_, i) => {
    const roll = krand()
    const home = waterTop + U(3.5) + ((i % 2) * 0.5 + krand() * 0.4) * (waterBottom - waterTop - U(7))
    const [color, spot] = roll < 0.34 ? [0xe9e0cf, 0xcf3a22] : roll < 0.62 ? [0xe0762a, 0] : roll < 0.82 ? [0xd6a636, 0] : [0xc9512a, 0]
    return {
      // spread across the pond in bands so they do not overlap, each in its own depth
      x: w * (0.17 + (i + 0.2 + krand() * 0.6) / nk * 0.66),
      y: home,
      home,
      dir: krand() < 0.5 ? -1 : 1, speed: (0.12 + krand() * 0.16) * S, phase: krand() * 6,
      len: Math.round(U(9) + krand() * U(5)), color, spot,
    }
  })

  // Falling petals or leaves, or a quiet winter snow; real weather falls instead when it comes.
  const isWeather = cond.precip !== 'none' || cond.isBlowing
  r.fall = isWeather ? makeFall(season, cond, 0, 0, w, h, S, night, rng(37 + w)) : undefined
  const drift = isWeather ? undefined : fol.drift ?? (snow ? [0xffffff] : undefined)
  const count = drift ? Math.round((w * skyBottom) / 1200) : 0
  const prand = rng(31 + w)
  r.petals = drift ? Array.from({ length: count }, () => ({ x: prand() * w, y: prand() * h, vy: (0.15 + prand() * 0.25) * S, vx: (prand() - 0.5) * 0.3 * S, phase: prand() * 6, color: drift[Math.floor(prand() * drift.length)]! })) : []

  // Fireflies on clear summer and autumn nights; dragonflies on clear summer days.
  const frand = rng(43 + w)
  r.fireflies = (night && !snow && (season === 'summer' || season === 'autumn') && cond.precip === 'none')
    ? Array.from({ length: isCard ? 10 : 14 }, () => ({ x: frand() * w, y: hillTop + frand() * (waterTop - hillTop), phase: frand() * 6, vx: (frand() - 0.5) * 0.2 * S, color: 0xcfff8a }))
    : []
  r.dragonflies = (!night && season === 'summer' && cond.precip === 'none')
    ? Array.from({ length: 3 }, () => ({ x: frand() * w, y: waterTop - U(3) - frand() * U(4), phase: frand() * 6, vx: (0.2 + frand() * 0.2) * S * (frand() < 0.5 ? 1 : -1), color: night ? 0x6a8aa0 : 0x3a6a8a }))
    : []
}

/** Moves the garden on a frame: the koi, the petals and leaves, fireflies and the weather. */
export const stepScene = (r: Scene, rand: () => number = Math.random) => {
  r.tick++
  for (const k of r.koi) {
    k.x += k.dir * k.speed
    // A gentle sway about its own row, never drifting up out of the water or down into the bank.
    k.y = k.home + Math.sin(r.tick * 0.05 + k.phase) * r.S
    // Turn a whole fish-length short of the bank, so the body never swings out of the water.
    const row = r.pondRows[Math.round(k.y)]
    const reach = k.len + Math.max(3, Math.round(k.len * 0.45)) + r.S
    const [left, right] = row ?? [r.w * 0.13, r.w * 0.89]
    if (k.dir > 0 && k.x + reach > right) k.dir = -1
    else if (k.dir < 0 && k.x - reach < left) k.dir = 1
  }
  const windy = r.cond.wind === 'windy' ? 1.6 : r.cond.wind === 'breezy' ? 0.8 : 0.3
  for (const p of r.petals) {
    p.y += p.vy
    p.x += Math.sin(r.tick * 0.05 + p.phase) * 0.3 * windy
    if (p.y > r.h) { p.y = 0; p.x = rand() * r.w }
    if (p.x > r.w) p.x = 0
    if (p.x < 0) p.x = r.w
  }
  if (r.skyWx) stepSkyWeather(r.skyWx)
  if (r.fall) stepFall(r.fall, r.tick, windPush(r.cond.wind), rand)
  for (const f of r.fireflies) {
    f.x += f.vx + Math.sin(r.tick * 0.03 + f.phase) * 0.15 * r.S
    f.y += Math.cos(r.tick * 0.04 + f.phase * 1.3) * 0.12 * r.S
    if (f.x > r.w) f.x = 0; if (f.x < 0) f.x = r.w
  }
  for (const d of r.dragonflies) {
    d.x += d.vx
    d.y += Math.sin(r.tick * 0.08 + d.phase) * 0.2 * r.S
    if (d.x < r.w * 0.12 || d.x > r.w * 0.9) d.vx = -d.vx
  }
  if (r.flash > 0) r.flash--
  else if (r.cond.lightning !== 'none' && rand() < (r.cond.lightning === 'near' ? 0.02 : 0.008)) r.flash = r.cond.lightning === 'near' ? 4 : 2
}

/** Paints the garden's pixels for this frame over its base layer: the pond's shimmer, the koi, the lantern's glow. */
export const paintScene = (r: Scene): Uint32Array => {
  const { w, h } = r
  const px = r.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  if (r.skyWx) paintSkyWeather(px, w, r.skyWx, r.open, r.tick, r.isNight)
  const rainy = r.cond.precip === 'rain' || r.cond.precip === 'drizzle' || r.cond.precip === 'freezing'

  // The pond: a slow shimmer, reflections of the sky, and ripple rings in the rain.
  for (let y = r.waterline; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    if (!r.pond[i]) continue
    const wv = Math.sin(x * 0.12 + y * 0.2 - r.tick * 0.08) + 0.5 * Math.sin(x * 0.3 + r.tick * 0.05)
    px[i] = mix(px[i]!, 0x000000, Math.max(0, -wv) * 0.12)
    px[i] = mix(px[i]!, r.isNight ? 0x7a86a0 : 0xbfe0ee, Math.max(0, wv - 1.0) * 0.3)
    if (rainy && hash(x + (r.tick >> 1) * 3, y + (r.tick >> 2)) < 0.04) px[i] = mix(px[i]!, r.isNight ? 0x8a97b0 : 0xd0e8f2, 0.5)
  }

  // The koi, seen from above: a rounded head tapering down a solid body to the tail, then a
  // solid fan tail that flares out. A clean two-tone patch and an eye. Head at (x,y), the body
  // trailing behind the swim direction.
  const koiAt = (xx: number, yy: number, c: number, a: number) => { xx = Math.round(xx); yy = Math.round(yy); if (isIn(xx, yy) && r.pond[yy * w + xx]) px[yy * w + xx] = mix(px[yy * w + xx]!, c, a) }
  const koiSpan = (xx: number, yc: number, half: number, c: number, a: number) => { for (let t = -half; t <= half; t++) koiAt(xx, yc + t, c, a) }
  for (const k of r.koi) {
    const x = Math.round(k.x), y = Math.round(k.y)
    const maxHalf = Math.max(1, Math.round(k.len * 0.22))
    const tailLen = Math.max(3, Math.round(k.len * 0.45))
    const sway = (s: number) => Math.round(Math.sin(r.tick * 0.1 + k.phase + s * 0.3) * (s / (k.len + tailLen)) * 2.2) // whole body sways, more toward the tail
    // body: a slender ellipse, solid colour, pointed at head and tail
    for (let s = 0; s <= k.len; s++) {
      const u2 = s / k.len
      const half = Math.max(0, Math.round(maxHalf * Math.sqrt(Math.max(0, 1 - ((u2 - 0.4) / 0.56) ** 2))))
      koiSpan(x - k.dir * s, y + sway(s), half, k.color, 0.95)
    }
    // a single round red head spot (tancho) on the white koi, not a stripe
    if (k.spot) {
      const hs = Math.round(k.len * 0.2), hh = Math.max(1, Math.round(maxHalf * 0.7))
      const hx = x - k.dir * hs, hyc = y + sway(hs)
      for (let dy = -hh; dy <= hh; dy++) for (let dx = -hh; dx <= hh; dx++) if (dx * dx + dy * dy <= hh * hh) koiAt(hx + dx, hyc + dy, k.spot, 0.9)
    }
    // the tail: a solid fan that flares from the tail base
    for (let f = 1; f <= tailLen; f++) {
      const half = Math.max(1, Math.round((f / tailLen) * maxHalf * 1.4))
      koiSpan(x - k.dir * (k.len + f), y + sway(k.len + f), half, mix(k.color, 0x101018, 0.12), 0.9)
    }
    // a notch forks the tail tip
    koiAt(x - k.dir * (k.len + tailLen), y + sway(k.len + tailLen), r.isNight ? 0x0c1a24 : 0x244a52, 0.7)
    // the eye, just behind the nose
    koiAt(x + k.dir, y + sway(0), 0x120e0e, 0.75)
  }

  // The lantern's warm light at night and dusk.
  if (r.lantern.lit > 0) {
    const gx = r.lantern.x, gy = r.lantern.y, R = 5
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy)
      if (d <= R && isIn(gx + dx, gy + dy)) px[(gy + dy) * w + gx + dx] = mix(px[(gy + dy) * w + gx + dx]!, 0xffcf7a, Math.max(0, 1 - d / R) * 0.4 * r.lantern.lit)
    }
    // a wavering reflection in the pond below
    for (let yy = r.waterline; yy < r.waterline + 10; yy++) if (isIn(gx, yy) && r.pond[yy * w + gx] && hash(gx + (r.tick >> 2), yy) < 0.6) px[yy * w + gx] = mix(px[yy * w + gx]!, 0xffcf7a, 0.32 * r.lantern.lit * (1 - (yy - r.waterline) / 10))
  }

  // Dragonflies skimming the water (summer days).
  for (const d of r.dragonflies) {
    const x = Math.round(d.x), y = Math.round(d.y)
    if (isIn(x, y)) px[y * w + x] = d.color
    if (isIn(x - 1, y)) px[y * w + (x - 1)] = mix(px[isIn(x - 1, y) ? y * w + (x - 1) : 0]!, d.color, 0.7)
    // wings
    const wy = y + (r.tick % 2 === 0 ? -1 : 0)
    if (isIn(x, wy)) px[wy * w + x] = mix(px[wy * w + x]!, 0xbfe0ee, 0.5)
  }

  // Petals, leaves or snow drifting down (softer over the pond).
  for (const p of r.petals) {
    const x = Math.round(p.x), y = Math.round(p.y)
    if (isIn(x, y)) px[y * w + x] = mix(px[y * w + x]!, p.color, r.pond[y * w + x] ? 0.4 : 0.85)
  }

  // Fireflies: a soft glow with a bright core.
  for (const f of r.fireflies) {
    const x = Math.round(f.x), y = Math.round(f.y)
    const b = 0.5 + 0.5 * Math.sin(r.tick * 0.12 + f.phase)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (isIn(x + dx, y + dy)) px[(y + dy) * w + x + dx] = mix(px[(y + dy) * w + x + dx]!, f.color, (dx || dy ? 0.18 : 0.75) * b)
  }

  // Rain, snow, sleet or hail; it vanishes into the pond.
  // Freezing rain glazes everything it lands on.
  if (r.cond.precip === 'freezing') paintGlaze(px, r.tick, i => !r.open[i] && !r.pond[i] && !r.letter[i], r.isNight)
  if (r.fall) paintFall(px, w, r.fall, r.cond, windPush(r.cond.wind), (x, y) => isIn(x, y) && !r.pond[y * w + x])

  if (r.flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, r.sky[i] ? (r.flash >= 3 ? 0.4 : 0.18) : r.flash >= 3 ? 0.1 : 0.04)
  return px
}

/** The garden's pixels as the terminal's cells. */
export const sceneCells = (r: Scene, px: Uint32Array) => toCellsFine(r.columns, r.rows, px)
