// The neon city's welcome card: the whole megacity at night, every stop pulled out.
//
// Back to front: a violet sky glowing magenta at the horizon, a hazy moon, smog clouds lit
// from below and searchlights sweeping them; a far city of hundreds of thin towers; a
// colossal megastructure rising out of the frame; the mid city with neon trim, stacked
// signs, rolling holo-billboards and sky-bridges; a giant holographic jellyfish drifting
// between the towers, an airship with a scrolling ad, flying cars trailing light; near
// rooftops with antennas and dishes; an elevated highway streaming headlights and
// taillights; and a dark channel of water mirroring all of it. The title hangs in the sky
// as a huge neon sign. A bloom pass, a vignette and faint scanlines finish it.

import type { City } from './shared/city'
import { windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import type { Season, Speck } from './shared/season'
import { driftFor, moveSpeck, newSpeck, paintSpeck, speckDensity } from './shared/season'
import { cityPalette } from './shared/skyline'
import { funnelColor, makeBolt, paintBolt, paintFunnel, paintGlaze } from './shared/weather-fx'
import type { Bolt } from './shared/weather-fx'

type Screen = { x0: number; y0: number; x1: number; y1: number; c0: number; c1: number; phase: number }
type Lane = { y: number; size: number; speed: number; cars: number[] }

/** How much a scanline darkens a pixel. */
const SCANLINE = 0.04
/** Each channel value darkened by a scanline: mix's own arithmetic, worked out once. */
const SCANLINE_LUT = Uint8Array.from({ length: 256 }, (_, x) => Math.round(x + (0 - x) * SCANLINE))

/** Halcyon's welcome card: the whole megacity, its signs and screens, flying cars and searchlights. */
export type Panorama = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  /** Everything that holds still, lights off. */
  base: Uint32Array
  /** 1 on open sky, for searchlights and lightning. */
  sky: Uint8Array
  /** Neon that holds still (trim, signs, rooftop signs), lit at night. */
  neon: { i: number; color: number; flicker: boolean }[]
  /** Bloom around the steady neon, worked out once: r, g, b per pixel. */
  bloom: Float32Array
  screens: Screen[]
  lights: { x: number; y: number; phase: number }[]
  lanes: Lane[]
  highway: { y: number; x0: number; x1: number }
  blimp: { x: number; y: number }
  jelly: { x: number; y: number; size: number }
  title: { i: number; flicker: boolean; t: number }[]
  hasTitle: boolean
  waterY: number
  flakes: Speck[]
  /** What far specks of snow, sleet or hail fade toward. */
  speckFar: number
  drift: ReturnType<typeof driftFor>
  cond: Conditions
  isDay: boolean
  phase: Conditions['phase']
  isSnowy: boolean
  fog: number
  fogAmt: number
  flash: number
  bolt: Bolt
  tick: number
  /** The pixels with any bloom: everywhere else it adds nothing, so painting skips them. */
  glowing: Int32Array
  /**
   * What the vignette and scanlines darken, worked out once: the scanline rows darkened by
   * their fixed share alone, and the pixels toward the corners with a share of their own.
   */
  vignette: { lines: Int32Array; at: Int32Array; k: Float64Array }
}

const hash = (a: number, b: number) => (Math.imul(a ^ Math.imul(b, 40503), 2654435761) >>> 0) / 4294967296

/** The panorama of a neon city at a size, with its title, for the season and the conditions. */
export const makePanorama = (city: City, columns: number, rows: number, title: string, season: Season, cond: Conditions, S = SCALE): Panorama => {
  const colors = city.neon?.colors ?? [0xff2a8a, 0x2af0ff, 0xb04aff, 0xffd02a]
  const { pal } = cityPalette(city, season, cond)
  const isDay = pal.isDay
  const isNight = cond.phase === 'night'
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng(41 + columns)
  const pick = () => colors[Math.floor(rand() * colors.length)]!
  const base = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => {
    if (isIn(x, y)) {
      base[at(x, y)] = c
      sky[at(x, y)] = 0
    }
  }
  const neon: Panorama['neon'] = []
  const glowAt = (x: number, y: number, color: number, flicker = false) => {
    if (isIn(x, y)) neon.push({ i: at(x, y), color, flicker })
  }
  const waterY = h - Math.max(3 * S, Math.round(h * 0.11))
  const horizon = waterY - Math.round(h * 0.05)
  const isSnowy = cond.precip === 'snow' || cond.precip === 'mix' || cond.precip === 'hail' || (season === 'winter' && cond.precip !== 'none')
  const isGloomy = cond.cloud === 'overcast'

  // The sky: deep violet overhead, magenta smog glowing at the horizon by night; brown smog by day.
  const skyTop = isDay ? mix(pal.skyTop, 0x6a6a78, 0.4) : isGloomy ? 0x0a0814 : 0x05031a
  const skyMid = isDay ? mix(pal.skyLow, 0xa89a88, 0.4) : isGloomy ? 0x1e1428 : 0x2a0a3e
  const skyLow = isDay ? 0xc8a888 : cond.phase === 'dusk' || cond.phase === 'dawn' ? 0xff7a4a : isGloomy ? 0x5a2a5a : 0xb02a6a
  for (let y = 0; y < h; y++) {
    const t = y / horizon
    const c = t < 0.55 ? mix(skyTop, skyMid, t / 0.55) : mix(skyMid, skyLow, Math.min(1, (t - 0.55) / 0.45))
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      sky[at(x, y)] = 1
    }
  }
  // A few stars where the smog thins, overhead only.
  if (isNight && !isGloomy) for (let k = 0; k < w / 6; k++) {
    const x = Math.floor(rand() * w)
    const y = Math.floor(rand() * horizon * 0.35)
    base[at(x, y)] = mix(base[at(x, y)]!, 0xd8d0ff, 0.3 + rand() * 0.4)
  }
  // A big hazy moon (or a pale sun in the smog), high on the left.
  if (pal.showOrb) {
    const mx = Math.round(w * 0.16)
    const my = Math.round(h * 0.2)
    const r = 5 * S
    const orb = isDay ? 0xfff0d8 : 0xffe8f0
    for (let y = my - 3 * r; y <= my + 3 * r; y++) for (let x = mx - 3 * r; x <= mx + 3 * r; x++) {
      if (!isIn(x, y)) continue
      const d = Math.hypot(x - mx, y - my)
      if (d <= r) base[at(x, y)] = mix(orb, skyLow, 0.25 + (x - mx + y - my > r * 0.6 ? 0.12 : 0))
      else if (d < 3 * r) base[at(x, y)] = mix(base[at(x, y)]!, mix(orb, skyLow, 0.5), 0.35 * (1 - (d - r) / (2 * r)) ** 2)
    }
  }
  // Smog clouds, lit from below by the city.
  const cloudLit = isDay ? 0xb8a898 : 0xd03a8a
  for (let y = Math.round(h * 0.08); y < Math.round(h * (isGloomy ? 0.5 : 0.38)); y++) {
    for (let x = 0; x < w; x++) {
      const n = Math.sin(x / (17 * S) + y * 0.25) * 0.5 + Math.sin(x / (7 * S) - y * 0.6 + 2) * 0.3 + Math.sin(x / (31 * S) + 1) * 0.4
      const cover = isGloomy ? 0.1 : 0.55
      if (n > cover) {
        const under = Math.min(1, (y - h * 0.08) / (h * 0.3))
        base[at(x, y)] = mix(base[at(x, y)]!, mix(isDay ? 0x9a9488 : 0x2a1a3a, cloudLit, under * 0.6), Math.min(0.85, (n - cover) * 2.2))
      }
    }
  }

  // The far city: hundreds of thin towers, hazy violet, pricked with lights.
  const farColor = isDay ? 0x8a8090 : 0x2a1a44
  for (let x = -2 * S; x < w; ) {
    const bw = (1 + Math.floor(rand() * 3)) * S
    const top = horizon - Math.round(h * (0.2 + rand() * rand() * 0.5))
    const c = mix(farColor, skyLow, 0.18 + rand() * 0.2)
    for (let y = top; y < horizon + S; y++) for (let xx = x; xx < x + bw; xx++) put(xx, y, c)
    for (let y = top + S; y < horizon; y += 2) for (let xx = x; xx < x + bw; xx += 2) if (rand() < (isNight ? 0.35 : 0.08)) glowAt(xx, y, [0xffd890, 0x9af0ff, 0xff8ac0][Math.floor(rand() * 3)]!)
    if (rand() < 0.3) glowAt(x + Math.floor(bw / 2), top - 1, 0xff3a3a, true)
    x += bw + Math.floor(rand() * 2)
  }
  // Fog and smoke swallow the far city first.
  if (pal.fogAmt > 0 && cond.haze !== 'mist') for (let i = 0; i < base.length; i++) base[i] = mix(base[i]!, pal.fog, Math.min(0.8, pal.fogAmt * 1.5))

  // A colossal megastructure rising out of the top of the frame, banded with light.
  const megaX = Math.round(w * 0.6)
  const megaW = Math.round(w * 0.11)
  for (let y = 0; y < horizon + S; y++) {
    const half = Math.round(megaW / 2 + (y / horizon) * megaW * 0.25)
    for (let x = megaX - half; x <= megaX + half; x++) {
      const edge = x === megaX - half || x === megaX + half
      put(x, y, edge ? 0x2a2440 : mix(0x120c1e, 0x1e1830, (x - megaX + half) / (2 * half)))
      if ((x - megaX + half) % (4 * S) === 2 && y % 3 !== 0) glowAt(x, y, 0x2af0ff, false)
      if (y % (10 * S) === 0) glowAt(x, y, 0xff2a8a)
    }
  }

  // The mid city: towers with trim, signs down their faces, billboards and sky-bridges.
  const screens: Screen[] = []
  const facades = city.facades
  const towers: { x0: number; x1: number; top: number }[] = []
  for (let x = -S; x < w; ) {
    const bw = (5 + Math.floor(rand() * 7)) * S
    if (Math.abs(x + bw / 2 - megaX) < megaW * 0.7) {
      x += bw
      continue
    }
    const top = horizon - Math.round(h * (0.12 + rand() * rand() * 0.3))
    const fc = facades[Math.floor(rand() * facades.length)]!
    const c = isDay ? mix(fc, 0x8a8a96, 0.3) : fc
    for (let y = top; y < horizon + 2 * S; y++) {
      for (let xx = x; xx < x + bw; xx++) {
        let col = xx === x ? mix(c, 0xffffff, 0.08) : xx === x + bw - 1 ? mix(c, 0x000000, 0.25) : c
        if (y === top && isSnowy) col = 0xe8ecf2
        put(xx, y, col)
        if (y > top + S && (y - top) % 3 === 0 && (xx - x) % 2 === 1 && xx > x && xx < x + bw - 1 && rand() < (isNight ? 0.4 : 0.1)) glowAt(xx, y, rand() < 0.75 ? 0xffd890 : 0xd8e8ff)
      }
    }
    towers.push({ x0: x, x1: x + bw - 1, top })
    // Glowing edge, and maybe a stacked sign down the face.
    if (rand() < 0.45) {
      const tc = pick()
      const ex = rand() < 0.5 ? x : x + bw - 1
      for (let y = top; y < top + (horizon - top) * (0.3 + rand() * 0.4); y++) glowAt(ex, y, tc, false)
      if (rand() < 0.3) for (let xx = x; xx < x + bw; xx++) glowAt(xx, top, tc)
    }
    if (rand() < 0.55) {
      const sc = pick()
      const sx = x + S + Math.floor(rand() * Math.max(1, bw - 4 * S))
      const sy = top + 2 * S + Math.floor(rand() * 4 * S)
      const cells = 3 + Math.floor(rand() * 4)
      const dying = rand() < 0.3 ? Math.floor(rand() * cells) : -1
      for (let k = 0; k < cells; k++) {
        const cy = sy + k * (3 * S)
        // A box per glyph: a frame of tube with a bar inside.
        for (let dy = 0; dy < 2 * S + 1; dy++) for (let dx = 0; dx < 2 * S; dx++) {
          const isFrame = dy === 0 || dy === 2 * S || dx === 0 || dx === 2 * S - 1
          const isBar = hash(k, sx) < 0.5 ? dy === S : dx === S
          if (isFrame || isBar) glowAt(sx + dx, cy + dy, sc, k === dying)
        }
      }
    }
    if (rand() < 0.3 && bw > 6 * S) {
      const sy = top + 3 * S + Math.floor(rand() * 6 * S)
      screens.push({ x0: x + S, y0: sy, x1: x + bw - 1 - S, y1: sy + (4 + Math.floor(rand() * 4)) * S, c0: pick(), c1: pick(), phase: rand() * 10 })
    }
    x += bw + Math.floor(rand() * 2) * S
  }
  // Sky-bridges between neighbors.
  for (let k = 0; k + 1 < towers.length; k++) {
    const a = towers[k]!
    const b = towers[k + 1]!
    if (rand() > 0.35 || b.x0 - a.x1 > 8 * S) continue
    const y = Math.max(a.top, b.top) + Math.round((horizon - Math.max(a.top, b.top)) * (0.2 + rand() * 0.3))
    const bc = pick()
    for (let x = a.x1; x <= b.x0; x++) {
      put(x, y, 0x2a2638)
      put(x, y + 1, 0x1e1a2a)
      if (x % 2 === 0) glowAt(x, y + 1, bc)
    }
  }

  // Near rooftops along the bottom: dark, with antennas, dishes, water tanks and rooftop signs.
  for (let x = -S; x < w; ) {
    const bw = (8 + Math.floor(rand() * 12)) * S
    const top = waterY - Math.round(h * (0.06 + rand() * 0.1))
    for (let y = top; y < waterY; y++) for (let xx = x; xx < x + bw; xx++) put(xx, y, y === top && isSnowy ? 0xe8ecf2 : xx === x ? 0x1e1a28 : 0x120e1a)
    const kind = rand()
    const mid = x + Math.floor(bw * (0.2 + rand() * 0.6))
    if (kind < 0.3) {
      for (let y = top - 6 * S; y < top; y++) put(mid, y, 0x3a3648)
      glowAt(mid, top - 6 * S - 1, 0xff3a3a, true)
    } else if (kind < 0.55) {
      // A dish, tilted to the sky.
      for (let k = -2 * S; k <= 2 * S; k++) put(mid + k, top - 2 * S + Math.round((k * k) / (4 * S)), 0x5a566a)
      put(mid, top - 1, 0x3a3648)
    } else if (kind < 0.8) {
      // A rooftop sign on a frame: a bar of light.
      const rc = pick()
      for (let xx = mid - 4 * S; xx < mid + 4 * S; xx++) {
        put(xx, top - 3 * S, 0x2a2638)
        for (let k = 1; k < 2 * S; k++) glowAt(xx, top - 3 * S + k, rc, false)
      }
      put(mid - 3 * S, top - 1, 0x3a3648)
      put(mid + 3 * S, top - 1, 0x3a3648)
    }
    x += bw
  }

  // The elevated highway just above the water, on its piers.
  const hwY = waterY - 3 * S
  for (let x = 0; x < w; x++) {
    put(x, hwY, 0x3a3648)
    put(x, hwY + 1, 0x24202e)
    if (x % (16 * S) < S) for (let y = hwY + 2; y < waterY; y++) put(x, y, 0x1a1624)
  }

  // Bloom: a soft colored glow around every steady light, worked out once.
  const bloom = new Float32Array(w * h * 3)
  const radius = 3
  for (const g of neon) {
    if (g.flicker) continue
    const x0 = g.i % w
    const y0 = (g.i - x0) / w
    const r = (g.color >> 16) & 0xff
    const gr = (g.color >> 8) & 0xff
    const b = g.color & 0xff
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const x = x0 + dx
      const y = y0 + dy
      if (!isIn(x, y)) continue
      const f = Math.max(0, 1 - Math.hypot(dx, dy) / (radius + 0.5)) ** 2 * 0.06
      const k = at(x, y) * 3
      bloom[k] = bloom[k]! + r * f
      bloom[k + 1] = bloom[k + 1]! + gr * f
      bloom[k + 2] = bloom[k + 2]! + b * f
    }
  }
  const glowingAt: number[] = []
  for (let i = 0; i < w * h; i++) if (bloom[i * 3]! || bloom[i * 3 + 1]! || bloom[i * 3 + 2]!) glowingAt.push(i)
  const glowing = Int32Array.from(glowingAt)

  // A soft vignette and faint scanlines, darkening each pixel by a fixed amount.
  // Only the pixels it darkens are listed. Most are on a scanline with no vignette, all
  // darkened by the scanline's share alone; the rest each have a share of their own.
  const lineAt: number[] = []
  const darkAt: number[] = []
  const darkBy: number[] = []
  for (let y = 0; y < h; y++) {
    const vy = Math.abs(y - h / 2) / (h / 2)
    for (let x = 0; x < w; x++) {
      const vx = Math.abs(x - w / 2) / (w / 2)
      const edge = Math.max(0, Math.hypot(vx * 0.9, vy) - 0.7) * 0.45
      const v = edge + (y % 2 ? SCANLINE : 0)
      if (v <= 0) continue
      if (edge === 0) lineAt.push(at(x, y))
      else {
        darkAt.push(at(x, y))
        darkBy.push(Math.min(0.5, v))
      }
    }
  }
  const vignette = { lines: Int32Array.from(lineAt), at: Int32Array.from(darkAt), k: Float64Array.from(darkBy) }

  // The title: a huge neon sign in the sky.
  const titleCells: Panorama['title'] = []
  const chars = title.toUpperCase().split('')
  const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  let f = 0
  for (let k = 1; k <= 7 * S; k++) if (7 * k <= h * 0.3 && widthAt(k) <= w * 0.5) f = k
  if (f > 0 && chars.length) {
    const tx = Math.round(w * 0.06)
    const ty = Math.round(h * 0.07)
    const blink = Math.floor(rand() * chars.length)
    let x = tx
    chars.forEach((ch, k) => {
      const g = glyph(ch)
      for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) {
          const lx = x + gx * f + xx
          const ly = ty + gy * f + yy
          if (isIn(lx, ly)) titleCells.push({ i: at(lx, ly), flicker: k === blink, t: (gy * f + yy) / (7 * f) })
        }
      }
      x += g[0]!.length * f + f
    })
  }

  // Searchlights on far towers; flying cars in lanes at several depths, nearer ones bigger
  // and faster; an airship; the hologram.
  const lights = Array.from({ length: 4 }, (_, k) => ({ x: Math.round(w * (0.12 + 0.25 * k + rand() * 0.08)), y: horizon - Math.round(h * 0.3), phase: rand() * 6 }))
  const lanes: Lane[] = [0.36, 0.44, 0.52, 0.6, 0.68].map((t, k) => ({
    y: Math.round(h * t),
    size: k >= 3 ? 2 : 1,
    speed: (k % 2 ? -1 : 1) * (0.35 + k * 0.18) * S,
    cars: Array.from({ length: 3 + Math.floor(columns / 30) }, () => rand() * w),
  }))
  const drift = driftFor(season, cond)
  const fall = drift === 'petal' || drift === 'leaf' || drift === 'firefly' || drift === 'butterfly' ? 'none' : drift
  const flakes: Speck[] = []
  const count = Math.floor((columns * rows * 2) / speckDensity(fall, cond.intensity))
  for (let k = 0; k < count; k++) flakes.push(newSpeck(fall, pal.speck, rand, columns, 0, rows * 2, true))

  return {
    columns,
    rows,
    S,
    w,
    h,
    base,
    sky,
    neon,
    bloom,
    glowing,
    vignette,
    screens,
    lights,
    lanes,
    highway: { y: hwY, x0: 0, x1: w },
    blimp: { x: w * 0.36, y: Math.round(h * 0.33) },
    jelly: { x: Math.round(w * 0.84), y: Math.round(h * 0.24), size: 7 * S },
    title: titleCells,
    hasTitle: f > 0,
    waterY,
    flakes,
    speckFar: pal.speckFar,
    drift: fall,
    cond,
    isDay,
    phase: cond.phase,
    isSnowy,
    fog: pal.fog,
    fogAmt: pal.fogAmt,
    flash: 0,
    bolt: [],
    tick: 0,
  }
}

/** Moves the panorama on a frame: the traffic, the screens, the searchlights and the weather. */
export const stepPanorama = (p: Panorama, rand: () => number = Math.random) => {
  p.tick++
  for (const lane of p.lanes) {
    for (let k = 0; k < lane.cars.length; k++) {
      let x = lane.cars[k]! + lane.speed
      if (x > p.w + 10) x = -10
      if (x < -10) x = p.w + 10
      lane.cars[k] = x
    }
  }
  p.blimp.x += 0.04 * p.S
  if (p.blimp.x > p.w + 20 * p.S) p.blimp.x = -20 * p.S
  for (let i = 0; i < p.flakes.length; i++) {
    if (!moveSpeck(p.drift, p.flakes[i]!, p.tick, p.columns, 0, p.rows * 2 - 1, 0)) p.flakes[i] = newSpeck(p.drift, [p.flakes[i]!.color], rand, p.columns, 0, p.rows * 2 - 1, false)
  }
  if (p.flash > 0) p.flash--
  else if (p.cond.lightning !== 'none' && rand() < 0.008) {
    p.flash = p.cond.lightning === 'near' ? 4 : 2
    const x = Math.floor(rand() * p.w)
    p.bolt = makeBolt(p.w, x, 0, Math.round(p.h * (p.cond.lightning === 'near' ? 0.55 : 0.35)), p.S, rand, (bx, by) => bx >= 0 && bx < p.w && by >= 0 && p.sky[by * p.w + bx] === 1)
  }
}

// The two passes over the most pixels are functions of their own: kept small, the runtime
// plugins run in optimizes them, where inside the long paint function it doesn't.

/** The channel: everything above the water, mirrored and broken up by ripples (more in any rain or snow). */
const reflect = (px: Uint32Array, p: Panorama) => {
  const { w, h } = p
  const amp = p.cond.precip !== 'none' ? 2 : 1
  for (let y = p.waterY; y < h; y++) {
    const my = 2 * p.waterY - y - 1
    if (my < 0) break
    // mix(dark water, reflection, k) written out, the same arithmetic, k fixed along a row.
    const k = Math.max(0, Math.min(1, 0.55 - ((y - p.waterY) / (h - p.waterY)) * 0.25))
    const phase = y * 1.7 + p.tick * 0.18
    for (let x = 0; x < w; x++) {
      const ripple = Math.round(Math.sin(phase + x * 0.04) * amp)
      const src = px[my * w + Math.min(w - 1, Math.max(0, x + ripple))]!
      const r = (src >> 16) & 0xff
      const g = (src >> 8) & 0xff
      const b = src & 0xff
      px[y * w + x] = (Math.round(0x05 + (r - 0x05) * k) << 16) | (Math.round(0x03 + (g - 0x03) * k) << 8) | Math.round(0x0c + (b - 0x0c) * k)
    }
  }
}

/**
 * The vignette and scanlines: each pixel is mix(c, black, k) written out, the same
 * arithmetic, the plain scanlines through a table of every channel value, the rest one by one.
 */
const darken = (px: Uint32Array, v: Panorama['vignette']) => {
  const { lines, at: darkAt, k: darkBy } = v
  for (let n = 0; n < lines.length; n++) {
    const i = lines[n]!
    const c = px[i]!
    px[i] = (SCANLINE_LUT[(c >> 16) & 0xff]! << 16) | (SCANLINE_LUT[(c >> 8) & 0xff]! << 8) | SCANLINE_LUT[c & 0xff]!
  }
  for (let n = 0; n < darkAt.length; n++) {
    const i = darkAt[n]!
    const k = darkBy[n]!
    const c = px[i]!
    const r = (c >> 16) & 0xff
    const g = (c >> 8) & 0xff
    const b = c & 0xff
    px[i] = (Math.round(r + (0 - r) * k) << 16) | (Math.round(g + (0 - g) * k) << 8) | Math.round(b + (0 - b) * k)
  }
}

/** Paints the panorama's pixels for this frame over its base layer. */
export const paintPanorama = (p: Panorama): Uint32Array => {
  const { w, h, S } = p
  const px = p.base.slice()
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const night = p.phase === 'night' ? 1 : p.phase === 'dusk' || p.phase === 'dawn' ? 0.75 : 0.3
  // A tornado twisting down behind the towers.
  if (p.cond.isFunnel) paintFunnel(px, w, Math.round(w * 0.8), 0, p.waterY - 1, S, p.tick, funnelColor(!p.isDay), i => p.sky[i] === 1)

  // Searchlights sweeping the smog, after dark.
  if (!p.isDay || p.phase === 'dusk') {
    for (const l of p.lights) {
      const ang = Math.sin(p.tick * 0.01 + l.phase) * 0.6
      for (let y = l.y; y >= 0; y--) {
        const dist = l.y - y
        const cx = l.x + Math.tan(ang) * dist
        const half = 0.5 + dist * 0.04
        for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
          if (!isIn(x, y) || !p.sky[at(x, y)]) continue
          px[at(x, y)] = mix(px[at(x, y)]!, 0xd8d0ff, 0.14 * (1 - dist / (l.y + 1)) * (1 - Math.abs(x - cx) / (half + 1)))
        }
      }
    }
  }

  // The hologram: a giant jellyfish of light, pulsing, in scanlines, glitching now and then.
  {
    const { x: jx, y: jy, size } = p.jelly
    const pulse = 1 + Math.sin(p.tick * 0.06) * 0.08
    const r = size * pulse
    const glitch = hash(3, Math.floor(p.tick / 5)) < 0.08 ? Math.round((hash(5, p.tick) - 0.5) * 4 * S) : 0
    const alpha = p.isDay ? 0.25 : 0.55
    for (let y = Math.floor(jy - r); y <= jy + r * 2.6; y++) {
      const scan = y % 2 === 0 ? 1 : 0.55
      const shift = Math.abs(y - jy - r * 0.3) < S ? glitch : 0
      for (let x = Math.floor(jx - r * 1.2); x <= jx + r * 1.2; x++) {
        const dx = x - jx
        const dy = y - jy
        let a = 0
        if (dy <= 0) {
          // The bell: a dome with ribs.
          const d = Math.hypot(dx / r, dy / (r * 0.8))
          if (d <= 1) a = (d > 0.85 ? 0.9 : 0.35) + (Math.abs(Math.sin(Math.atan2(dy, dx) * 5)) > 0.92 ? 0.4 : 0)
        } else if (dy < r * 2.6) {
          // The tentacles, swaying.
          for (let k = 0; k < 6; k++) {
            const tx = jx + (k - 2.5) * (r / 3) + Math.sin(dy / (3 * S) + p.tick * 0.08 + k) * S * (dy / r)
            if (Math.abs(x - tx) < 0.8) a = Math.max(a, 0.8 * (1 - dy / (r * 2.6)))
          }
        }
        if (a <= 0) continue
        const xx = x + shift
        if (!isIn(xx, y)) continue
        const col = mix(0x4af0ff, 0xb04aff, Math.max(0, dy) / (r * 2.6))
        px[at(xx, y)] = mix(px[at(xx, y)]!, col, Math.min(1, a * alpha * scan))
      }
    }
  }

  // The airship: a long dark hull with fins, an ad rolling down its side, blinking lights.
  {
    const bx = Math.round(p.blimp.x)
    const by = p.blimp.y
    const len = 24 * S
    const ht = 6 * S
    for (let y = by - ht / 2; y <= by + ht / 2; y++) for (let x = bx - len / 2; x <= bx + len / 2; x++) {
      const d = Math.hypot((x - bx) / (len / 2), (y - by) / (ht / 2))
      if (d > 1 || !isIn(x, y)) continue
      let c = d > 0.85 ? 0x3a3648 : mix(0x2a2638, 0x1a1624, (y - by + ht / 2) / ht)
      const sx = x - (bx - len / 3)
      if (sx >= 0 && sx < (len * 2) / 3 && Math.abs(y - by) < ht / 4) {
        const t = (Math.sin(sx * 0.4 - p.tick * 0.15) + 1) / 2
        c = mix(0xff2a8a, 0x2af0ff, t)
        if (y % 2) c = mix(c, 0x000000, 0.3)
        c = mix(px[at(x, y)]!, c, 0.4 + 0.6 * night)
      }
      px[at(x, y)] = c
    }
    for (let k = 0; k < 2 * S; k++) if (isIn(bx - len / 2 - k, by - k)) px[at(bx - len / 2 - k, by - k)] = 0x2a2638
    if (Math.floor(p.tick / 8) % 2 === 0) {
      if (isIn(bx - len / 2, by)) px[at(bx - len / 2, by)] = 0xff3a3a
      if (isIn(bx + len / 2, by)) px[at(bx + len / 2, by)] = 0xffffff
    }
  }

  // Neon: trim, signs, windows, beacons; a few flickering.
  for (const g of p.neon) {
    if (g.flicker && hash(g.i, Math.floor(p.tick / 3)) < 0.35) continue
    px[g.i] = mix(px[g.i]!, g.color, night)
  }
  // Holo-billboards rolling color.
  for (const sc of p.screens) {
    for (let y = sc.y0; y <= sc.y1; y++) for (let x = sc.x0; x <= sc.x1; x++) {
      if (!isIn(x, y)) continue
      const t = (Math.sin((y - sc.y0) * 0.45 + (x - sc.x0) * 0.12 - p.tick * 0.1 + sc.phase) + 1) / 2
      let c = mix(sc.c0, sc.c1, t)
      if ((y - sc.y0) % 2) c = mix(c, 0x000000, 0.35)
      if (x === sc.x0 || x === sc.x1 || y === sc.y0 || y === sc.y1) c = mix(c, 0xffffff, 0.35)
      px[at(x, y)] = mix(px[at(x, y)]!, c, p.isDay ? 0.7 : 0.95)
    }
  }
  // Flying cars and their light trails: white ahead, red behind.
  for (const lane of p.lanes) {
    const dir = lane.speed > 0 ? 1 : -1
    const trail = Math.round(Math.abs(lane.speed) * 6)
    for (const cx of lane.cars) {
      const x = Math.round(cx)
      for (let k = 0; k < trail; k++) {
        const tx = x - dir * k
        if (isIn(tx, lane.y)) px[at(tx, lane.y)] = mix(px[at(tx, lane.y)]!, 0xff3a50, (1 - k / trail) * 0.7 * night)
      }
      for (let k = 0; k < lane.size; k++) for (let j = 0; j < lane.size; j++) if (isIn(x + k, lane.y - j)) px[at(x + k, lane.y - j)] = p.isDay ? 0x3a3a48 : 0x6a6a80
      if (isIn(x + dir * lane.size, lane.y)) px[at(x + dir * lane.size, lane.y)] = p.isDay ? 0xd8d8e0 : 0xfff8e8
    }
  }
  // The highway: streams of headlights one way and taillights the other.
  {
    const y = p.highway.y - 1
    for (let x = 0; x < w; x++) {
      const head = (x + Math.floor(p.tick * 1.2 * S)) % (5 * S) === 0
      const tail = (x - Math.floor(p.tick * 1.0 * S) + 1000 * S) % (6 * S) === 0
      if (head) px[at(x, y)] = p.isDay ? 0xc8c8d0 : 0xfff0c8
      if (tail && isIn(x, y + 1)) px[at(x, y + 1)] = p.isDay ? 0x8a3a3a : 0xff3a3a
    }
  }

  // The title: neon tubes, pink to violet, split into cyan and magenta like a hologram,
  // haloed; one letter on the blink.
  const blinkOff = hash(7, Math.floor(p.tick / 4)) < 0.12
  for (const t of p.title) {
    if (t.flicker && blinkOff) continue
    for (const [d, c] of [[-2, 0x2af0ff], [2, 0xff2a8a]] as const) if (px[t.i + d] !== undefined) px[t.i + d] = mix(px[t.i + d]!, c, 0.3)
  }
  for (const t of p.title) {
    if (t.flicker && blinkOff) continue
    px[t.i] = mix(0xffb8e0, 0xc04aff, t.t * 0.8)
  }

  // Rain and snow; rain catches the neon behind it. Sleet, hail and snow are drawn as everywhere.
  // Freezing rain glazes everything it lands on.
  if (p.cond.precip === 'freezing') paintGlaze(px, p.tick, i => !p.sky[i] && i < p.waterY * w, !p.isDay)
  const look = { S, far: p.speckFar, isHeavy: p.cond.intensity === 'heavy', isIcy: false, tail: [0, -1], push: windPush(p.cond.wind) } as const
  const putSpeck = (x: number, y: number, c: number, t: number) => {
    if (isIn(x, y) && y < p.waterY) px[at(x, y)] = t >= 1 ? c : mix(px[at(x, y)]!, c, t)
  }
  for (const f of p.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isIn(x, y) || y >= p.waterY) continue
    if (p.drift === 'rain' || p.drift === 'drizzle' || (p.drift === 'mix' && !f.isSnow)) {
      const len = p.drift === 'drizzle' ? (f.isNear ? 2 : 1) : (f.isNear ? 4 : 2) * S
      for (let k = 0; k < len; k++) {
        if (!isIn(x, y - k)) continue
        const behind = px[at(x, y - k)]!
        px[at(x, y - k)] = mix(behind, mix(0xc8d8ff, behind, 0.3), 0.5 * (1 - k / len))
      }
      // Freezing rain: each drop ends in a bright bead of ice.
      if (p.cond.precip === 'freezing') px[at(x, y)] = mix(px[at(x, y)]!, 0xffffff, f.isNear ? 0.95 : 0.6)
    } else if (!paintSpeck(p.drift, f, x, y, look, putSpeck) && p.drift !== 'none') px[at(x, y)] = mix(px[at(x, y)]!, f.color, f.isNear ? 0.95 : 0.6)
  }

  // Bloom over everything that glows. Most pixels have none, so only the ones that do are visited.
  const glow = p.glowing
  const bloom = p.bloom
  for (let n = 0; n < glow.length; n++) {
    const i = glow[n]!
    const c = px[i]!
    const k = i * 3
    // A comparison rather than Math.min, three times a pixel: the same value, cheaper here.
    const r0 = ((c >> 16) & 0xff) + bloom[k]! * night
    const g0 = ((c >> 8) & 0xff) + bloom[k + 1]! * night
    const b0 = (c & 0xff) + bloom[k + 2]! * night
    px[i] = ((r0 > 255 ? 255 : r0) << 16) | ((g0 > 255 ? 255 : g0) << 8) | (b0 > 255 ? 255 : b0)
  }

  // Lightning: the bolt, and the clouds lit from inside.
  if (p.flash > 0) {
    for (let i = 0; i < px.length; i++) if (p.sky[i]) px[i] = mix(px[i]!, 0xe8e0ff, p.flash >= 3 ? 0.3 : 0.12)
    paintBolt(px, w, p.bolt, p.flash >= 2 ? 1 : 0.5)
  }
  // Fog over it all; mist only low over the water.
  if (p.fogAmt > 0) {
    for (let y = 0; y < h; y++) {
      const a = p.cond.haze === 'mist' ? p.fogAmt * 3 * Math.max(0, 1 - Math.abs(y - p.waterY) / (6 * S)) : p.fogAmt * 0.5
      for (let x = 0; x < w; x++) px[at(x, y)] = mix(px[at(x, y)]!, p.fog, Math.min(0.85, a))
    }
  }

  // The channel: everything above, mirrored and broken up by ripples (and rain).
  reflect(px, p)

  // The vignette and scanlines, worked out when the panorama is made.
  darken(px, p.vignette)
  return px
}

/** The panorama's pixels as the terminal's cells. */
export const panoramaCells = (p: Panorama, px: Uint32Array) => toCellsFine(p.columns, p.rows, px)
