// The train theme's welcome card: a steam locomotive and its coaches crossing a tall stone
// viaduct over a wooded valley, rolling hills behind, a river far below, its smoke trailing
// back in a long billowing plume. The title is in the sky.

import { countryIn, hash, wave } from './route'
import type { Country } from './route'
import { trainPalette } from './carriage'
import { mixColor } from './shared/conditions'
import type { Conditions, Lighting } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import type { Season, Speck } from './shared/season'
import { driftFor, makeClouds, moveClouds, moveSpeck, newSpeck, paintClouds, paintSpeck, speckDensity } from './shared/season'
import type { Cloud } from './shared/season'
import { drawThunderhead, funnelColor, paintFunnel, paintGlaze } from './shared/weather-fx'

type Puff = { x: number; y: number; r: number; age: number; life: number }

/** The train's welcome card: the train crossing a viaduct, with its title in the sky. */
export type Viaduct = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  /** The landscape and the viaduct, which hold still. */
  base: Uint32Array
  sky: Uint8Array
  letter: Uint8Array
  hasTitle: boolean
  deck: number
  /** The locomotive's front, in pixels; it loops across. */
  trainX: number
  smoke: Puff[]
  clouds: Cloud[]
  flakes: Speck[]
  drift: ReturnType<typeof driftFor>
  cond: Conditions
  isNight: boolean
  lighting: Lighting
  country: Country
  cloudColors: { color: number; shade: number }
  /** What far specks of rain or snow fade toward. */
  speckFar: number
  tick: number
}

const COACHES = 4
const COACH = 22
const LOCO = 30

/** The viaduct at a size, with its title, for the season and the conditions. */
export const makeViaduct = (columns: number, rows: number, title: string, season: Season, cond: Conditions, S = SCALE): Viaduct => {
  const { pal, lighting } = trainPalette(season, cond)
  const country = countryIn(season, cond.precip === 'snow' || cond.precip === 'mix')
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng(23 + columns)
  const base = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const lit = (c: number) => lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), c)
  const put = (x: number, y: number, c: number) => {
    if (!isIn(x, y)) return
    base[at(x, y)] = c
    sky[at(x, y)] = 0
  }
  const fogFar = pal.fogAmt > 0 && cond.haze !== 'mist' ? Math.min(0.8, pal.fogAmt * 1.6) : 0

  for (let y = 0; y < h; y++) {
    const c = mix(pal.skyTop, pal.skyLow, y / (h * 0.7))
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      sky[at(x, y)] = 1
    }
  }
  if (pal.showOrb) {
    const mx = Math.round(w * 0.84)
    const my = Math.round(h * 0.18)
    const r = 3 * S
    for (let y = my - 7 * S; y <= my + 7 * S; y++) for (let x = mx - 7 * S; x <= mx + 7 * S; x++) {
      if (!isIn(x, y)) continue
      const d = Math.hypot(x - mx, y - my)
      if (d <= r) base[at(x, y)] = pal.moon
      else if (d < r + 4 * S) base[at(x, y)] = mix(base[at(x, y)]!, pal.moonHalo, 1 - (d - r) / (4 * S))
    }
  }
  if (!pal.isDay) for (let k = 0; k < (w * h) / (90 * S) * pal.starAmt; k++) {
    const x = Math.floor(rand() * w)
    const y = Math.floor(rand() * h * 0.4)
    base[at(x, y)] = mix(base[at(x, y)]!, 0xd8e0ff, 0.5 + rand() * 0.5)
  }
  // A distant storm's thunderhead over the far hills.
  if (cond.lightning === 'distant') drawThunderhead(base, sky, w, Math.round(w * 0.2), Math.round(h * 0.05), Math.round(h * 0.6), pal.isDay ? 0x5a6070 : 0x262a36, pal.isDay ? 0xe8ecf2 : 0x4a5062, S)

  // Rolling hills in three ranges, the far ones blue with distance.
  const ranges = [
    { base: 0.55, amp: 0.22, freq: 0.012, col: mix(country.hillFar, pal.skyLow, 0.35), seed: 1 },
    { base: 0.66, amp: 0.18, freq: 0.02, col: country.hillFar, seed: 2 },
    { base: 0.76, amp: 0.14, freq: 0.03, col: country.hill, seed: 3 },
  ]
  for (const [k, range] of ranges.entries()) {
    for (let x = 0; x < w; x++) {
      const top = Math.round(h * (range.base - range.amp * wave((x / S) * range.freq, range.seed + 10)))
      for (let y = top; y < h; y++) {
        let c = mix(range.col, 0x000000, ((y - top) / h) * 0.3)
        // The nearest hills are patched with fields and dotted with trees.
        if (k === 2) {
          const band = Math.floor((y - top) / (3 * S))
          const patch = Math.floor((x / S + band * 9) / 18)
          if ((x / S + band * 9) % 18 < 0.6) c = mix(country.pine, c, 0.4)
          else if (hash(patch, band) < 0.5) c = mix(c, country.crops[0], 0.45)
        }
        if (k === 0 && country.snowCap && y < top + 2 * S) c = mix(c, 0xf4f8fc, 0.6)
        if (fogFar) c = mix(c, pal.fog, fogFar * (1 - k * 0.3))
        put(x, y, lit(c))
      }
    }
  }

  // The wooded valley below the viaduct, a river at its foot.
  const deck = Math.round(h * 0.56)
  const river = h - 3 * S
  for (let x = 0; x < w; x++) {
    const treeTop = Math.round(h * 0.74 + wave((x / S) * 0.15, 7) * 3 * S)
    for (let y = treeTop; y < river; y++) {
      const slot = Math.floor(x / (4 * S))
      const bump = Math.abs((x % (4 * S)) - 2 * S) / (2 * S)
      if (y < treeTop + bump * 2 * S) continue
      const leaf = country.isSnowy ? (hash(slot, 3) < 0.6 ? country.pine : 0x6a5a4a) : country.leaves[Math.floor(hash(slot, 4) * country.leaves.length)]!
      let c = mix(leaf, 0x000000, 0.15 + ((y - treeTop) / (river - treeTop)) * 0.35)
      if (country.isSnowy && y === Math.round(treeTop + bump * 2 * S)) c = 0xf0f4f8
      put(x, y, lit(c))
    }
    for (let y = river; y < h; y++) put(x, y, lit(mix(0x2a5a8a, 0x5a8ab8, ((x >> 2) + y) % 4 === 0 ? 0.6 : 0.15)))
  }

  // The viaduct: tall arches on slender piers, stone in courses, a parapet along the deck.
  const archW = 16 * S
  for (let x = 0; x < w; x++) {
    const ax = x % archW
    const u = (ax - archW / 2) / (archW / 2 - 2 * S)
    for (let y = deck; y < river; y++) {
      const archTop = deck + 4 * S + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 6 * S
      if (Math.abs(u) < 1 && y > archTop) continue
      const course = Math.floor((y - deck) / (2 * S))
      const isMortar = (y - deck) % (2 * S) === 0 || (x + (course % 2) * 3 * S) % (6 * S) === 0
      let c = isMortar ? 0x6a5e50 : [0xa89880, 0x9a8a72, 0xb8a88e][Math.floor(hash(Math.floor((x + (course % 2) * 3 * S) / (6 * S)), course) * 3)]!
      if (y < deck + S) c = 0xc8b8a0
      if (Math.abs(u) < 1.15 && Math.abs(u) >= 1 && y > deck + 3 * S) c = mix(c, 0x000000, 0.2)
      put(x, y, lit(c))
    }
  }

  // The title in the sky.
  const letter = new Uint8Array(w * h)
  const chars = title.toUpperCase().split('')
  const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  let f = 0
  for (let k = 1; k <= 6 * S; k++) if (7 * k <= h * 0.26 && widthAt(k) <= w * 0.55) f = k
  if (f > 0 && chars.length) {
    let x = Math.round(w * 0.05)
    for (const ch of chars) {
      const g = glyph(ch)
      for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) if (isIn(x + gx * f + xx, 2 * S + gy * f + yy)) letter[at(x + gx * f + xx, 2 * S + gy * f + yy)] = 1
      }
      x += g[0]!.length * f + f
    }
  }

  const clouds =
    pal.cloudAmt > 0 ? makeClouds(rand, Math.max(2, Math.round((columns / 26) * (cond.cloud === 'overcast' ? 2.2 : 1.2))), w, 8 * S, Math.round(h * 0.4), 10 * S, 26 * S, S, cond.cloud === 'overcast' ? 0.45 : 1.1) : []
  const seasonal = driftFor(season, cond)
  const drift = seasonal === 'firefly' || seasonal === 'butterfly' ? 'none' : seasonal
  const flakes: Speck[] = []
  const count = Math.floor((columns * rows * 2) / speckDensity(drift, cond.intensity))
  for (let k = 0; k < count; k++) flakes.push(newSpeck(drift, pal.speck, rand, columns, 0, rows * 2, true))

  return {
    columns,
    rows,
    S,
    w,
    h,
    base,
    sky,
    letter,
    hasTitle: f > 0,
    deck,
    trainX: w * 0.75,
    smoke: [],
    clouds,
    flakes,
    drift,
    cond,
    isNight: !pal.isDay,
    lighting,
    country,
    cloudColors: { color: pal.cloud, shade: pal.cloudShade },
    speckFar: pal.speckFar,
    tick: 0,
  }
}

/** Moves the card on a frame: the train, its smoke and the weather. */
export const stepViaduct = (v: Viaduct, rand: () => number = Math.random) => {
  v.tick++
  const S = v.S
  v.trainX += 0.45 * S
  const length = (LOCO + COACHES * (COACH + 1)) * S
  if (v.trainX - length > v.w) v.trainX = -2 * S
  // A puff from the chimney every other frame; it stays where it left, rising and spreading.
  if (v.tick % 2 === 0) v.smoke.push({ x: v.trainX - 4 * S, y: v.deck - 12 * S, r: 1.5 * S, age: 0, life: 90 + Math.floor(rand() * 40) })
  for (const p of v.smoke) {
    p.y -= 0.18 * S
    p.x -= 0.08 * S
    p.r += 0.09 * S
    p.age++
  }
  v.smoke = v.smoke.filter(p => p.age < p.life)
  moveClouds(v.clouds, v.w)
  for (let i = 0; i < v.flakes.length; i++) {
    if (!moveSpeck(v.drift, v.flakes[i]!, v.tick, v.columns, 0, v.rows * 2 - 1, 0)) v.flakes[i] = newSpeck(v.drift, [v.flakes[i]!.color], rand, v.columns, 0, v.rows * 2 - 1, false)
  }
}

/** Paints the viaduct's pixels for this frame over its base layer. */
export const paintViaduct = (v: Viaduct): Uint32Array => {
  const { w, h, S, deck } = v
  const px = v.base.slice()
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const lit = (c: number) => v.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), c)
  const put = (x: number, y: number, c: number) => {
    if (isIn(x, y)) px[at(x, y)] = c
  }
  paintClouds(px, v.sky, w, v.clouds, v.cloudColors.color, v.cloudColors.shade, mix, S)
  // A tornado twisting down behind the far hills.
  if (v.cond.isFunnel) paintFunnel(px, w, Math.round(w * 0.45), 0, Math.round(h * 0.6), S, v.tick, funnelColor(v.isNight), i => v.sky[i] === 1)

  // The smoke plume, under the train so the train passes in front of its newest puffs.
  for (const p of v.smoke) {
    const fade = 1 - p.age / p.life
    for (let y = Math.floor(p.y - p.r); y <= p.y + p.r; y++) for (let x = Math.floor(p.x - p.r); x <= p.x + p.r; x++) {
      if (!isIn(x, y)) continue
      const d = Math.hypot(x - p.x, y - p.y) / p.r
      if (d > 1) continue
      const col = v.isNight ? mix(0x5a5a62, 0x8a8a92, (p.y - y + p.r) / (2 * p.r)) : mix(0xf4f4f6, 0xb8bcc4, (y - p.y + p.r) / (2 * p.r))
      px[at(x, y)] = mix(px[at(x, y)]!, lit(col), (1 - d * d) * fade * 0.85)
    }
  }

  // The train, facing right: coaches behind the tender behind the locomotive.
  const x0 = Math.round(v.trainX)
  const bottom = deck - 1
  const wheelTurn = v.tick * 0.35
  const wheel = (cx: number, cy: number, r: number, col: number, spokes: boolean) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy)
      if (d > r) continue
      let c = d > r - 1 ? 0x2a2a2a : col
      if (spokes && d < r - 1) {
        const a = Math.atan2(y - cy, x - cx) + wheelTurn
        if (Math.abs(Math.sin(a * 3)) > 0.5 && d > 1) c = mix(col, 0x000000, 0.5)
        if (d <= 1) c = 0xc8b878
      }
      put(x, y, lit(c))
    }
  }
  // Coaches: maroon with a cream window band, a curved gray roof, lit windows at night.
  for (let k = 0; k < COACHES; k++) {
    const cx0 = x0 - (LOCO + (k + 1) * (COACH + 1)) * S
    for (let dx = 0; dx < COACH * S; dx++) {
      const x = cx0 + dx
      for (let dy = 2 * S; dy < 9 * S; dy++) {
        let c = dy >= 8 * S ? 0x6a6a70 : 0x6a1a1a
        if (dy >= 4 * S && dy < 7 * S) {
          c = 0xe8dcc0
          const isWin = dy >= 5 * S && dy < 7 * S - 1 && dx % (4 * S) >= S && dx % (4 * S) < 3 * S
          if (isWin) c = v.isNight ? 0xffd890 : 0x3a4a5a
        }
        if ((dy === 8 * S || dx === 0 || dx === COACH * S - 1) && dy < 8 * S) c = mix(c, 0x000000, 0.3)
        put(x, bottom - dy, v.isNight && c === 0xffd890 ? c : lit(c))
      }
    }
    wheel(cx0 + 4 * S, bottom - S, 1.3 * S, 0x2a2a2a, false)
    wheel(cx0 + (COACH - 4) * S, bottom - S, 1.3 * S, 0x2a2a2a, false)
  }
  // The locomotive (from its back end at `lx`): tender, cab, boiler, smokebox, chimney.
  const lx = x0 - LOCO * S
  const box = (dx0: number, dx1: number, dy0: number, dy1: number, col: number) => {
    for (let dx = dx0 * S; dx < dx1 * S; dx++) for (let dy = dy0 * S; dy < dy1 * S; dy++) put(lx + dx, bottom - dy, lit(col))
  }
  box(0, 9, 2, 7, 0x1e1e22) // tender
  for (let dx = 0; dx < 9 * S; dx++) for (let k = 0; k < S + (dx % 3 === 0 ? 1 : 0); k++) put(lx + dx, bottom - 7 * S - k, lit(0x0e0e10)) // coal
  box(10, 16, 2, 10, 0x22242a) // cab
  box(9, 17, 10, 11, 0x14161a) // cab roof
  const fire = v.isNight ? (Math.floor(v.tick / 2) % 3 === 0 ? 0xffb040 : 0xff7a20) : 0x3a4a5a
  for (let dx = 11 * S; dx < 15 * S; dx++) for (let dy = 6 * S; dy < 8 * S; dy++) put(lx + dx, bottom - dy, v.isNight ? fire : lit(fire)) // cab window
  // The boiler: a black cylinder with a highlight along the top and red bands.
  for (let dx = 16 * S; dx < 28 * S; dx++) {
    for (let dy = 3 * S; dy < 8 * S; dy++) {
      const t = (dy - 3 * S) / (5 * S)
      let c = mix(0x14161a, 0x4a4e58, Math.max(0, 1 - Math.abs(t - 0.75) * 4))
      if (dx % (6 * S) < 1) c = 0xa82a2a
      put(lx + dx, bottom - dy, lit(c))
    }
  }
  box(27, 30, 3, 8, 0x101216) // smokebox
  box(26, 28, 8, 12, 0x14161a) // chimney
  box(25, 29, 12, 13, 0x1e2026) // its flared lip
  box(21, 23, 8, 10, 0x1e2026) // steam dome
  box(18, 20, 8, 9, 0x2a2a30) // sand dome
  box(15, 30, 2, 3, 0xa82a2a) // running board, red
  box(29, 31, 1, 3, 0xa82a2a) // buffer beam
  // Driving wheels, big and red with turning spokes, joined by a coupling rod.
  const drivers = [18, 22, 26]
  for (const d of drivers) wheel(lx + d * S, bottom - 1.6 * S, 1.8 * S, 0xb02a2a, true)
  const rodY = Math.round(bottom - 1.6 * S + Math.sin(wheelTurn) * S)
  const rodShift = Math.round(Math.cos(wheelTurn) * S)
  for (let dx = 18 * S; dx <= 26 * S; dx++) put(lx + dx + rodShift, rodY, lit(0xc8c8d0))
  wheel(lx + 29 * S, bottom - S, S, 0x2a2a2a, false)
  wheel(lx + 3 * S, bottom - S, 1.2 * S, 0x2a2a2a, false)
  wheel(lx + 7 * S, bottom - S, 1.2 * S, 0x2a2a2a, false)
  // The headlamp, and at night its beam ahead along the viaduct.
  put(lx + 30 * S, bottom - 6 * S, v.isNight ? 0xfff4c8 : 0xe8e0c0)
  if (v.isNight) {
    const hx = lx + 30 * S
    for (let x = hx; x < hx + 36 * S; x++) {
      const spread = ((x - hx) / (36 * S)) * 3 * S
      for (let y = Math.round(bottom - 6 * S - spread); y <= bottom - 6 * S + spread; y++) if (isIn(x, y)) px[at(x, y)] = mix(px[at(x, y)]!, 0xfff4c8, 0.3 * (1 - (x - hx) / (36 * S)))
    }
  }

  // What falls; the title over it all.
  // Freezing rain glazes everything it lands on.
  if (v.cond.precip === 'freezing') paintGlaze(px, v.tick, i => !v.sky[i] && !v.letter[i], v.isNight)
  const look = { S, far: v.speckFar, isHeavy: v.cond.intensity === 'heavy', isIcy: v.cond.precip === 'freezing', tail: [0, -1], push: 0 } as const
  const putSpeck = (x: number, y: number, col: number, t: number) => {
    if (isIn(x, y)) px[at(x, y)] = t >= 1 ? col : mix(px[at(x, y)]!, col, t)
  }
  for (const f of v.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isIn(x, y)) continue
    if (paintSpeck(v.drift, f, x, y, look, putSpeck)) continue
    if (v.drift !== 'none') px[at(x, y)] = mix(px[at(x, y)]!, v.drift === 'petal' || v.drift === 'leaf' ? lit(f.color) : f.color, f.isNear ? 0.95 : 0.6)
  }
  for (let i = 0; i < px.length; i++) {
    if (!v.letter[i]) continue
    px[i] = mix(0xffffff, 0xffd890, Math.min(1, Math.floor(i / w) / (h * 0.28)))
    if (i + w + 1 < px.length && !v.letter[i + w + 1]) px[i + w + 1] = 0x1a1a24
  }
  return px
}

/** The viaduct's pixels as the terminal's cells. */
export const viaductCells = (v: Viaduct, px: Uint32Array) => toCellsFine(v.columns, v.rows, px)
