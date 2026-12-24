// The view from a steam train's carriage window: rolling country sliding past in layers.
// Far ridges barely move; the middle hills, patched with fields and hedgerows and dotted
// with trees, roll by; the route's own stretches (forest, villages, stone bridges over
// rivers, stations, cobblestone tunnels) pass closer; a grassy embankment streams past
// with poles and wires.
// Rain streaks backwards, snow flies sideways, and at night the carriage's gas lamp shows
// faintly in the glass.

import { countryIn, hash, STRETCH, stretchAt, TUNNEL, wave } from './route'
import type { Country, Stretch } from './route'
import { atmosphere, CLEAR, mixColor } from './shared/conditions'
import type { Conditions, Lighting, SkyPalette } from './shared/conditions'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import type { Season, Speck } from './shared/season'
import { driftFor, makeClouds, moveClouds, moveSpeck, newSpeck, paintClouds, paintSpeck, speckDensity } from './shared/season'
import type { Cloud } from './shared/season'
import { drawThunderhead, funnelColor, makeBolt, paintBolt, paintFunnel, paintGlaze } from './shared/weather-fx'
import type { Bolt } from './shared/weather-fx'

type Palette = SkyPalette & { star: number }

const DAY: Record<Season, Palette> = (() => {
  const base: Palette = {
    skyTop: 0x6aa8e0,
    skyLow: 0xd0e4f0,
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
  }
  return {
    winter: { ...base, skyTop: 0x8ab4dc, skyLow: 0xe0eaf2 },
    spring: { ...base, skyTop: 0x7cb4e8, skyLow: 0xe8e6f0 },
    summer: { ...base, skyTop: 0x3a8ae0, skyLow: 0xb0dcff },
    autumn: { ...base, skyTop: 0x6a9ad0, skyLow: 0xf0e0c8 },
  }
})()

/** The carriage window's colors for the season and the conditions. */
export const trainPalette = (season: Season, c: Conditions) => atmosphere<Palette>(DAY[season], undefined, season, c, {})

/**
 * How far each layer moves a frame, in old pixels. The middle ground moves exactly one
 * fine pixel a frame and the embankment two, so shapes slide rigidly instead of being
 * redrawn at a new fraction of a pixel each frame (which makes edges shimmer); the hills
 * and ridges step a pixel every few frames.
 */
export const SPEED = { ridges: 0.03, hills: 0.125, middle: 0.5, near: 1.0 }

const WOOD = 0x6a3e22
const WOOD_DARK = 0x4a2a16
const WOOD_LIT = 0x8a5632
const BRASS = 0xc8a050
const WALL = 0x5a2e28

/** The train carriage's state: the window, the country passing outside, and the weather. */
export type Carriage = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  pal: Palette
  lighting: Lighting
  country: Country
  cond: Conditions
  frame: Uint32Array
  solid: Uint8Array
  top: number
  bottom: number
  stars: { x: number; y: number; phase: number }[]
  clouds: Cloud[]
  drift: ReturnType<typeof driftFor>
  flakes: Speck[]
  drops: { x: number; y: number; trail: number }[]
  flash: number
  bolt: Bolt
  /** Where along the route the train is, in old pixels of the middle ground. */
  traveled: number
  tick: number
}

/** The carriage window at a size, for the season and the conditions. */
export const makeCarriage = (columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'day' }, opts: { S?: number; start?: number } = {}): Carriage => {
  const S = opts.S ?? SCALE
  const { pal, lighting } = trainPalette(season, cond)
  const country = countryIn(season, cond.precip === 'snow' || cond.precip === 'mix')
  const w = columns * S
  const h = rows * 2 * S
  const rand = rng(17 + columns)
  const frame = new Uint32Array(w * h)
  const solid = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const top = 2 * S
  const bottom = h - 4 * S - 1
  const span = bottom - top

  // A carriage window: varnished wood with rounded top corners and brass catches, the
  // panelled wall around it, a sill with a teacup on its saucer.
  const r = 4 * S
  const x0 = 3 * S
  const x1 = w - 3 * S - 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let isGlass = x >= x0 && x <= x1 && y >= top && y <= bottom
      if (isGlass && y < top + r) {
        const cx = x < x0 + r ? x0 + r : x > x1 - r ? x1 - r : x
        if (Math.hypot(x - cx, y - (top + r)) > r) isGlass = false
      }
      if (isGlass) continue
      const nearGlass = x >= x0 - 2 * S && x <= x1 + 2 * S && y >= top - 2 * S && y <= bottom + 2 * S
      let c: number
      if (y >= h - 3 * S) c = y === h - 3 * S ? WOOD_LIT : (x >> 3) % 2 ? WOOD : mix(WOOD, WOOD_DARK, 0.3)
      else if (nearGlass) c = y < top || x < x0 ? WOOD_LIT : WOOD_DARK
      else c = x % (24 * S) === 0 ? mix(WALL, 0x000000, 0.25) : WALL
      frame[at(x, y)] = c
      solid[at(x, y)] = 1
    }
  }
  // Brass window catches.
  for (const bx of [x0 + Math.round((x1 - x0) * 0.25), x0 + Math.round((x1 - x0) * 0.75)]) {
    for (let k = 0; k < S; k++) frame[at(bx + k, bottom + S)] = BRASS
  }
  // A teacup and saucer on the sill.
  const cx = Math.round(w * 0.84)
  const ty = h - 3 * S
  for (let x = cx - 2 * S; x <= cx + 2 * S; x++) frame[at(x, ty)] = 0xf0eee8
  for (let y = ty - 2 * S; y < ty; y++) for (let x = cx - S - 1; x <= cx + S; x++) frame[at(x, y)] = y === ty - 2 * S ? 0x8a5a2a : x === cx + S ? 0xd0cec8 : 0xf4f2ec
  frame[at(cx + S + 1, ty - S - 1)] = 0xe0ded8

  const stars = Array.from({ length: pal.isDay ? 0 : Math.round(((w * span * 0.5) / (40 * S * S)) * pal.starAmt) }, () => ({
    x: Math.floor(rand() * w),
    y: top + Math.floor(rand() * span * 0.45),
    phase: rand() * 6,
  }))
  const clouds =
    pal.cloudAmt > 0
      ? makeClouds(rand, Math.max(2, Math.round((columns / 30) * (cond.cloud === 'overcast' ? 2.5 : 1.4))), w, top + 6 * S, top + Math.round(span * 0.38), 8 * S, 22 * S, S, cond.cloud === 'overcast' ? 0.45 : 1.1)
      : []
  // The train runs left to right, so the world streams right to left; clouds drift back slowly.
  for (const c of clouds) c.speed = -0.06 * S
  const seasonal = driftFor(season, cond)
  const drift = seasonal === 'firefly' || seasonal === 'butterfly' ? 'none' : seasonal
  const flakes: Speck[] = []
  const count = Math.floor((columns * (span / S)) / speckDensity(drift, cond.intensity))
  for (let k = 0; k < count; k++) flakes.push(newSpeck(drift, pal.speck, rand, columns, top / S, bottom / S, true))
  const drops =
    cond.precip === 'rain' || cond.precip === 'drizzle' || cond.precip === 'freezing' || cond.precip === 'mix' || cond.lightning === 'near'
      ? Array.from({ length: Math.round(columns / (cond.intensity === 'heavy' ? 2 : 4)) }, () => ({ x: rand() * w, y: top + rand() * span, trail: 0 }))
      : []

  return {
    columns,
    rows,
    S,
    w,
    h,
    pal,
    lighting,
    country,
    cond,
    frame,
    solid,
    top,
    bottom,
    stars,
    clouds,
    drift,
    flakes,
    drops,
    flash: 0,
    bolt: [],
    traveled: opts.start ?? hash(columns, 3) * 50_000,
    tick: 0,
  }
}

/** Where a column of the middle ground is in a tunnel stretch: inside, the portal's face, or neither. */
const tunnelAt = (wx: number): 'inside' | 'portal' | 'none' => {
  const n = Math.floor(wx / STRETCH)
  if (stretchAt(n) !== 'tunnel') return 'none'
  const fromMiddle = Math.abs(wx - n * STRETCH - STRETCH / 2)
  return fromMiddle < TUNNEL / 2 ? 'inside' : fromMiddle < TUNNEL / 2 + 14 ? 'portal' : 'none'
}

/** Moves the carriage on a frame: the country rolls past and the weather falls. */
export const stepCarriage = (c: Carriage, rand: () => number = Math.random) => {
  c.tick++
  const S = c.S
  c.traveled += SPEED.middle
  moveClouds(c.clouds, c.w)
  for (const cl of c.clouds) if (cl.x < -cl.len) cl.x = c.w
  const inTunnel = tunnelAt(c.w / 2 / S + c.traveled) === 'inside'

  // Outside, what falls streams backwards past the window.
  for (let i = 0; i < c.flakes.length; i++) {
    if (!moveSpeck(c.drift, c.flakes[i]!, c.tick, c.columns, c.top / S, c.bottom / S, -1.2)) c.flakes[i] = newSpeck(c.drift, c.pal.speck, rand, c.columns, c.top / S, c.bottom / S, false)
    if (c.flakes[i]!.x < 1) c.flakes[i]!.x += c.columns - 1
  }
  for (const d of c.drops) {
    d.x -= 1.2 * S
    d.y += 0.3 * S
    d.trail = Math.min(10 * S, d.trail + S)
    if (d.x < 0 || d.y > c.bottom) {
      d.x = c.w * (0.5 + rand() * 0.5)
      d.y = c.top + rand() * (c.bottom - c.top) * 0.7
      d.trail = 0
    }
  }
  if (c.flash > 0) c.flash--
  else if (c.cond.lightning !== 'none' && !inTunnel && rand() < 0.006) {
    c.flash = c.cond.lightning === 'near' ? 4 : 2
    c.bolt = makeBolt(c.w, Math.floor(rand() * c.w), c.top, c.top + Math.round((c.bottom - c.top) * 0.45), S, rand, (x, y) => x >= 0 && x < c.w && y >= c.top && y < c.bottom)
  }
}

/** A tree's shape: is (dx, k) inside a tree of height `tall` (pixels), deciduous or pine? */
const inTree = (dx: number, k: number, tall: number, isPine: boolean, S: number) => {
  const t = k / tall
  if (t > 1) return false
  if (t < 0.18) return Math.abs(dx) < Math.max(0.6, S * 0.4)
  const half = isPine ? (1 - t) * tall * 0.38 : Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.42) ** 2)) * tall * 0.36
  return Math.abs(dx) <= half
}

/** Paints the carriage window's pixels for this frame. */
export const paintCarriage = (c: Carriage): Uint32Array => {
  const { w, h, S, top, bottom, pal, country } = c
  const px = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= top && y <= bottom
  const span = bottom - top
  const isNight = !pal.isDay
  const lit = (col: number) => c.lighting.reduce((acc, [toward, t]) => mixColor(acc, toward, t), col)
  // At night each layer takes its own share of the dark, so the scene keeps its shape: the
  // far ridges stand dark against the sky, the snowy hills glow pale in the moonlight, trees
  // are black shapes on them, and the embankment close by is brightest.
  const isMoonlit = c.cond.phase === 'night'
  const gloom = c.cond.cloud === 'overcast' ? 0.12 : 0
  const NIGHT = { ridges: 0.8, hills: 0.32, trees: 0.78, middle: 0.5, near: 0.26 } as const
  // A color's shade only depends on the color and its layer, and the landscape repaints a
  // handful of colors across the whole picture every frame, so each is worked out once.
  const LAYERS = { ridges: 0, hills: 1, trees: 2, middle: 3, near: 4 } as const
  const shades = new Map<number, number>()
  const shade = (col: number, layer: keyof typeof NIGHT) => {
    const key = col * 8 + LAYERS[layer]
    let out = shades.get(key)
    if (out === undefined) {
      out = isMoonlit ? mix(col, 0x161c34, Math.min(0.92, NIGHT[layer] + gloom)) : lit(col)
      shades.set(key, out)
    }
    return out
  }
  const fogFar = pal.fogAmt > 0 && c.cond.haze !== 'mist' ? Math.min(0.85, pal.fogAmt * 1.6) : 0
  const put = (x: number, y: number, col: number) => {
    if (!isIn(x, y)) return
    px[at(x, y)] = col
    sky[at(x, y)] = 0
  }
  // Each layer's scroll, snapped to a whole fine pixel, so it slides without shimmering.
  const scroll = (speed: number) => Math.round(c.traveled * (speed / SPEED.middle) * S)
  const offRidges = scroll(SPEED.ridges)
  const offHills = scroll(SPEED.hills)
  const offMiddle = scroll(SPEED.middle)
  const offNear = scroll(SPEED.near)

  // The sky, the sun or moon, stars, clouds.
  for (let y = 0; y < h; y++) {
    const col = mix(pal.skyTop, pal.skyLow, (y - top) / span)
    for (let x = 0; x < w; x++) {
      px[at(x, y)] = col
      sky[at(x, y)] = 1
    }
  }
  if (pal.showOrb) {
    const mx = Math.round(w * 0.72)
    const my = top + Math.round(span * 0.18)
    const r = 2.4 * S
    for (let y = my - 6 * S; y <= my + 6 * S; y++) for (let x = mx - 6 * S; x <= mx + 6 * S; x++) {
      if (!isIn(x, y)) continue
      const d = Math.hypot(x - mx, y - my)
      if (d <= r) px[at(x, y)] = pal.moon
      else if (d < r + 3 * S) px[at(x, y)] = mix(px[at(x, y)]!, pal.moonHalo, 1 - (d - r) / (3 * S))
    }
  }
  for (const s of c.stars) px[at(s.x, s.y)] = mix(px[at(s.x, s.y)]!, pal.star, 0.4 + 0.6 * ((Math.sin(c.tick * 0.05 + s.phase * 5) + 1) / 2))
  paintClouds(px, sky, w, c.clouds, pal.cloud, pal.cloudShade, mix, S)
  // A distant storm's thunderhead, or a tornado, out past the far ridges: too far off to slide by.
  const farLand = top + Math.round(span * 0.5)
  if (c.cond.lightning === 'distant') drawThunderhead(px, sky, w, Math.round(w * 0.22), top + Math.round(span * 0.04), farLand, pal.isDay ? 0x5a6070 : 0x262a36, pal.isDay ? 0xe8ecf2 : 0x4a5062, S)
  if (c.cond.isFunnel) paintFunnel(px, w, Math.round(w * 0.6), top, farLand, S, c.tick, funnelColor(isNight), i => sky[i] === 1)

  // Far ridges, blue with distance (and fog), barely moving.
  const ridgeBase = top + Math.round(span * 0.5)
  // A ridge pixel's color only depends on how far below the ridge line it is: one per depth.
  const ridgeCols = new Map<number, number>()
  for (let x = 0; x < w; x++) {
    const wx = (x + offRidges) / S
    const rTop = Math.round(ridgeBase - span * (0.12 + 0.18 * wave(wx * 0.03, 1) + 0.05 * wave(wx * 0.11, 2)))
    for (let y = Math.max(top, rTop); y <= bottom; y++) {
      const d = y - rTop
      let out = ridgeCols.get(d)
      if (out === undefined) {
        let col = mix(country.hillFar, pal.skyLow, 0.4 - 0.25 * (d / span))
        if (country.snowCap && d < 2 * S) col = mix(col, 0xf4f8fc, 0.7)
        if (fogFar) col = mix(col, pal.fog, fogFar)
        out = shade(col, 'ridges')
        ridgeCols.set(d, out)
      }
      put(x, y, out)
    }
  }

  // The middle hills: rolling, patched with fields and hedgerows, trees dotted on them.
  const hillBase = top + Math.round(span * 0.72)
  const fieldCols = [country.grass, country.crops[0], country.grassDark, country.crops[1]]
  // A field pixel's color only depends on its field, hedge or not, and its depth below the crest.
  const hillCols = new Map<number, number>()
  for (let x = 0; x < w; x++) {
    const wx = (x + offHills) / S
    const hTop = Math.round(hillBase - span * (0.12 + 0.22 * wave(wx * 0.045, 3) + 0.05 * wave(wx * 0.16, 4)))
    for (let y = Math.max(top, hTop); y <= bottom; y++) {
      // Field patches run along the hill in bands, hedgerows between them.
      const band = Math.floor((y - hTop) / (3 * S))
      const patch = Math.floor((wx + band * 7) / 16)
      const isHedge = (wx + band * 7) % 16 < 0.5
      const field = Math.floor(hash(patch, band) * fieldCols.length)
      const key = ((y - hTop) * fieldCols.length + field) * 2 + (isHedge ? 1 : 0)
      let out = hillCols.get(key)
      if (out === undefined) {
        let col = fieldCols[field]!
        if (isHedge) col = mix(col, 0x2a3a2a, 0.3)
        col = mix(col, pal.skyLow, 0.18 * (1 - (y - hTop) / span))
        if (fogFar) col = mix(col, pal.fog, fogFar * 0.6)
        out = shade(col, 'hills')
        hillCols.set(key, out)
      }
      put(x, y, out)
    }
    // A tree now and then on the hill's crest.
    const slot = Math.floor(wx / 6)
    if (hash(slot, 5) < 0.35) {
      const dx = wx - (slot * 6 + 3)
      const tall = (3 + hash(slot, 6) * 3) * S
      for (let k = 0; k < tall; k++) {
        if (!inTree(dx * S, k, tall, country.isSnowy, S)) continue
        let col = country.isSnowy ? country.pine : country.leaves[Math.floor(hash(slot, 7) * country.leaves.length)]!
        col = mix(col, pal.skyLow, 0.15)
        if (fogFar) col = mix(col, pal.fog, fogFar * 0.6)
        put(x, hTop - k + 1, shade(col, 'trees'))
      }
    }
  }

  // The route's own stretches, closer: forest, villages, stations, a bridge, a tunnel.
  const groundY = top + Math.round(span * 0.86)
  for (let x = 0; x < w; x++) {
    const wx = (x + offMiddle) / S
    const n = Math.floor(wx / STRETCH)
    const kind: Stretch = stretchAt(n)
    const local = wx - n * STRETCH
    const tunnel = tunnelAt(wx)
    if (tunnel === 'inside') continue
    if (tunnel === 'portal' || (kind === 'tunnel' && Math.abs(local - STRETCH / 2) < TUNNEL / 2 + 40)) {
      // The hill the tunnel goes through rises toward the portal.
      const fromPortal = Math.abs(local - STRETCH / 2) - TUNNEL / 2
      const rise = Math.max(0, 1 - fromPortal / 40)
      const hillTop = Math.round(groundY - span * 0.85 * Math.sqrt(rise))
      for (let y = Math.max(top, hillTop); y <= bottom; y++) put(x, y, shade(y < hillTop + 2 * S ? country.grassDark : country.isSnowy ? 0xdce4ec : mix(country.grassDark, 0x4a3a2a, 0.3), 'hills'))
      continue
    }
    if (kind === 'forest') {
      // Two rows of trees: a darker, smaller row behind, a bigger row in front.
      for (const [row, spacing, base, scale, depthShade] of [
        [0, 4, groundY - 3 * S, 0.7, 0.35],
        [1, 6, groundY, 1, 0],
      ] as const) {
        const slot = Math.floor((wx + row * 2) / spacing)
        const dx = wx + row * 2 - (slot * spacing + spacing / 2)
        const tall = (6 + hash(slot * 3 + row, 8) * 6) * S * scale
        const isPine = country.isSnowy ? hash(slot, 9) < 0.7 : hash(slot * 3 + row, 9) < 0.35
        for (let k = 0; k < tall; k++) {
          if (!inTree(dx * S, k, tall, isPine, S)) continue
          let col: number
          const twig = hash(Math.round(dx * S) + slot * 31, k + row * 97)
          if (k / tall < 0.18) col = 0x4a3424
          else if (isPine) {
            // Snow on the pine's boughs: on top of each tier, not in a line across the wood.
            col = country.isSnowy && (k + slot) % (3 * S) === 0 && twig < 0.7 ? 0xf0f4f8 : country.pine
          } else if (country.isSnowy) {
            // A bare tree: a twiggy crown you can see the sky through.
            if (twig > 0.45 && Math.abs(dx * S) > 1) continue
            col = 0x5a4a3c
          } else col = country.leaves[Math.floor(hash(slot * 3 + row, 10) * country.leaves.length)]!
          put(x, base - k, shade(mix(col, 0x000000, depthShade), col === 0xf0f4f8 ? 'hills' : 'trees'))
        }
      }
    } else if (kind === 'village' || kind === 'station') {
      // Stone cottages with chimneys; a church with a steeple in some villages.
      const slot = Math.floor(local / 14)
      const inSlot = local - slot * 14
      if (inSlot < 10) {
        const wallH = (4 + Math.floor(hash(n * 13 + slot, 8) * 3)) * S
        const roofH = 3 * S
        const stone = [0xc8b89a, 0xd8ccb0, 0xb8a888][Math.floor(hash(n * 13 + slot, 9) * 3)]!
        const roof = country.isSnowy ? 0xf0f4f8 : [0x5a4a4a, 0x8a4a32, 0x6a5a48][Math.floor(hash(n * 13 + slot, 10) * 3)]!
        for (let k = 0; k < wallH + roofH; k++) {
          let col: number
          if (k < wallH) {
            col = (Math.floor(k / S) + Math.floor(inSlot)) % 3 === 0 ? mix(stone, 0x000000, 0.12) : stone
            const isWin = k > S && k < wallH - S && Math.floor(inSlot) % 3 === 1 && k % (2 * S) < S
            if (isWin) col = isNight ? 0xffd890 : mix(0x3a4a5a, pal.skyLow, 0.3)
          } else {
            if (Math.abs(inSlot - 5) > (1 - (k - wallH) / roofH) * 5.5) continue
            col = roof
          }
          put(x, groundY - k, isNight && col === 0xffd890 ? col : shade(col, 'middle'))
        }
        // A chimney on the roof.
        if (Math.floor(inSlot) === 7) for (let k = wallH + roofH - 2 * S; k < wallH + roofH + S; k++) put(x, groundY - k, shade(0x7a5a4a, 'middle'))
      } else if (kind === 'station' && Math.floor(inSlot) === 12) {
        // The station's lamp posts between buildings.
        for (let k = 0; k < 8 * S; k++) put(x, groundY - k, shade(0x2a2a30, 'trees'))
        if (isNight) put(x, groundY - 8 * S, 0xfff0c0)
      }
      if (kind === 'village' && hash(n, 11) < 0.5 && Math.abs(local - 120) < 2.5) {
        for (let k = 0; k < 18 * S; k++) {
          if (k > 12 * S && Math.abs(local - 120) > ((18 * S - k) / (6 * S)) * 2.5) continue
          put(x, groundY - k, shade(k > 12 * S ? 0x5a5a62 : (k >> 1) % 3 === 0 ? 0xb8a888 : 0xd8ccb0, 'middle'))
        }
      }
    } else if (kind === 'river') {
      // The river below the bridge, glinting.
      for (let y = groundY - 2 * S; y <= bottom; y++) put(x, y, shade(mix(0x2a5a8a, 0x4a7aa8, ((Math.sin(wx * 0.8 + y * 1.3 + c.tick * 0.05) + 1) / 2) * 0.5), 'middle'))
    }
  }

  // Up close: the embankment streaming past, softly blurred by speed; poles and wires;
  // a stone bridge's parapet over a river; a station platform; the tunnel's dark.
  const poleGap = 70
  for (let x = 0; x < w; x++) {
    const midWx = (x + offMiddle) / S
    const kind = stretchAt(Math.floor(midWx / STRETCH))
    const tunnel = tunnelAt(midWx)
    const nwx = (x + offNear) / S
    if (tunnel === 'inside') {
      // Inside: dark, the walls' courses streaming past, lamps flashing by.
      for (let y = top; y <= bottom; y++) px[at(x, y)] = mix(0x14110e, 0x24201a, (Math.floor((nwx * S) / (3 * S) + y / (2 * S)) % 2) * 0.6)
      if (Math.floor(nwx) % 40 === 0) for (let y = top + Math.round(span * 0.3); y < top + Math.round(span * 0.38); y++) px[at(x, y)] = 0xffd890
      continue
    }
    if (tunnel === 'portal') {
      // The portal's face: cobblestones in courses, darker at the arch's edge.
      const fromMiddle = Math.abs(midWx - Math.floor(midWx / STRETCH) * STRETCH - STRETCH / 2) - TUNNEL / 2
      for (let y = top; y <= bottom; y++) {
        const row = Math.floor(y / (2 * S))
        const brick = Math.floor((nwx * S + (row % 2) * 3 * S) / (6 * S))
        const isMortar = y % (2 * S) === 0 || Math.floor(nwx * S + (row % 2) * 3 * S) % (6 * S) === 0
        let col = isMortar ? 0x5a5048 : [0x9a8a78, 0x8a7a68, 0xa89880, 0x7a6e60][Math.floor(hash(brick, row) * 4)]!
        if (fromMiddle < 3) col = mix(col, 0x000000, 0.3)
        px[at(x, y)] = shade(col, 'near')
        sky[at(x, y)] = 0
      }
      continue
    }
    if (kind === 'river') {
      // The bridge's stone parapet passing just under the window.
      for (let y = bottom - 4 * S; y <= bottom; y++) {
        const row = Math.floor((y - (bottom - 4 * S)) / (2 * S))
        const isMortar = (y - (bottom - 4 * S)) % (2 * S) === 0 || Math.floor(nwx * S + row * 3 * S) % (7 * S) === 0
        px[at(x, y)] = shade(isMortar ? 0x6a6050 : y === bottom - 4 * S ? 0xb8a890 : 0x9a8a72, 'near')
      }
      continue
    }
    if (kind === 'station') {
      for (let y = bottom - 3 * S; y <= bottom; y++) px[at(x, y)] = shade(y === bottom - 3 * S ? 0xe8d8a0 : 0x8a8478, 'near')
      continue
    }
    // The embankment: grass sloping away below the line, shaded in long soft bands.
    const slope = bottom - Math.round(3 * S + wave(nwx * 0.08, 12) * 2 * S)
    for (let y = slope; y <= bottom; y++) {
      const bandShade = wave(nwx * 0.05, 13) * 0.3 + ((y - slope) / (4 * S)) * 0.2
      px[at(x, y)] = shade(mix(country.grass, country.grassDark, bandShade), 'near')
      sky[at(x, y)] = 0
    }
    const pole = Math.floor(nwx) % poleGap
    if (pole < 1) for (let y = top + 2 * S; y <= bottom; y++) px[at(x, y)] = shade(0x3a2a1c, 'trees')
    if (pole < 3) px[at(x, top + 3 * S)] = shade(0x3a2a1c, 'trees')
  }
  // Wires sagging from pole to pole, over the open country.
  for (let x = 0; x < w; x++) {
    const midWx = (x + offMiddle) / S
    if (tunnelAt(midWx) !== 'none') continue
    const nwx = (x + offNear) / S
    const t = (nwx % poleGap) / poleGap
    const y = top + 3 * S + Math.round(Math.sin(Math.PI * t) * 3 * S)
    if (isIn(x, y)) px[at(x, y)] = shade(0x2a2a30, 'trees')
  }

  // Fog; mist low along the ground; lightning in the sky.
  if (pal.fogAmt > 0) {
    for (let y = top; y <= bottom; y++) {
      const a = c.cond.haze === 'mist' ? pal.fogAmt * 2.5 * Math.max(0, 1 - Math.abs(y - groundY) / (5 * S)) : pal.fogAmt * 0.5
      for (let x = 0; x < w; x++) px[at(x, y)] = mix(px[at(x, y)]!, pal.fog, Math.min(0.85, a))
    }
  }
  if (c.flash > 0) {
    for (let i = 0; i < px.length; i++) if (sky[i]) px[i] = mix(px[i]!, 0xe8ecff, c.flash >= 3 ? 0.3 : 0.12)
    paintBolt(px, w, c.bolt, c.flash >= 2 ? 1 : 0.5)
  }

  const inTunnel = tunnelAt((w / 2 + offMiddle) / S) === 'inside'

  // Blossom, leaves, rain and snow, all streaming backwards.
  // Freezing rain glazes everything it lands on.
  if (c.cond.precip === 'freezing') paintGlaze(px, c.tick, i => i >= top * w && i < (bottom + 1) * w && !sky[i], isNight)
  const look = { S, far: pal.speckFar, isHeavy: c.cond.intensity === 'heavy', isIcy: c.cond.precip === 'freezing', tail: [0.8, -1], push: 0 } as const
  const putSpeck = (x: number, y: number, col: number, t: number) => {
    if (isIn(x, y)) px[at(x, y)] = t >= 1 ? col : mix(px[at(x, y)]!, col, t)
  }
  for (const f of c.flakes) {
    const x = Math.floor(f.x * S)
    const y = Math.round(f.y * S)
    if (!isIn(x, y) || inTunnel) continue
    // Rain slants back in long thin lines; sleet and hail are pellets.
    const isFlake = c.drift === 'snow' || (c.drift === 'mix' && f.isSnow)
    if (!isFlake && paintSpeck(c.drift, f, x, y, look, putSpeck)) continue
    if (isFlake) {
      // Snow: a bright flake with a short trail behind it, so it never reads as rain.
      if (!f.isNear) putSpeck(x, y, pal.speckFar, 0.85)
      else for (let k = 0; k <= S; k++) putSpeck(x + k, y, f.color, k === 0 ? 1 : 0.5 / k)
    } else if (c.drift !== 'none') {
      for (let k = 0; k < 2 * S; k++) if (isIn(x + k, y)) px[at(x + k, y)] = mix(px[at(x + k, y)]!, c.drift === 'petal' || c.drift === 'leaf' ? lit(f.color) : f.color, (f.isNear ? 0.9 : 0.5) * (1 - k / (2 * S)))
    }
  }

  // Raindrops on the glass, blown backwards; at night or in a tunnel, the gas lamp in the glass.
  for (const d of c.drops) {
    const x = Math.round(d.x)
    const y = Math.round(d.y)
    for (let k = 0; k < d.trail; k++) {
      const tx = x + k
      const ty = y - Math.round(k * 0.25)
      if (isIn(tx, ty)) px[at(tx, ty)] = mix(px[at(tx, ty)]!, 0xffffff, 0.2 * (1 - k / d.trail))
    }
    if (isIn(x, y)) px[at(x, y)] = mix(px[at(x, y)]!, 0xffffff, 0.6)
  }
  if (isNight || inTunnel) {
    for (let y = top; y <= bottom; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - w * 0.18, (y - top) * 1.6)
      if (d < span * 1.3) px[at(x, y)] = mix(px[at(x, y)]!, 0xffc880, 0.1 * (1 - d / (span * 1.3)))
    }
  }
  for (let i = 0; i < px.length; i++) if (c.solid[i]) px[i] = c.frame[i]!
  return px
}

/** The carriage's pixels as the terminal's cells. */
export const carriageCells = (c: Carriage, px: Uint32Array) => toCellsFine(c.columns, c.rows, px)
