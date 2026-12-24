// The Lighthouse theme's scene: a lighthouse on a rocky coast, drawn two ways (a wide strip
// above the prompt and the welcome card). The sea rolls to the horizon, the surf builds with
// the real wind and crashes white on the rocks in a storm, fog rolls in off the water, and at
// night the beam sweeps out across the sky and sea. The grass and sky follow the season.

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

type Spray = { x: number; y: number; vx: number; vy: number; age: number; life: number }

/** The lighthouse's state: the tower on its rocks, the sea, the surf and the beam. */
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
  /** 1 where the open sky shows (above the horizon and clear of the tower): the beam lights it. */
  sky: Uint8Array
  /** 1 on the sea's surface, from the horizon down: waves and the beam's glitter go here. */
  sea: Uint8Array
  /** 1 on a title pixel, kept clear of the beam. */
  letter: Uint8Array
  horizon: number
  /** The lantern at the top of the tower, where the beam turns. */
  lantern: { x: number; y: number }
  /** The sun or moon, for its glitter on the water. */
  orb: { x: number; y: number; color: number } | undefined
  rockTop: number
  isNight: boolean
  light: number
  /** What falls past: rain, snow, sleet, hail and the rest. */
  fall: Fall | undefined
  /** Clouds, wind, a distant thunderhead or a tornado, and the open sky they show in. */
  skyWx: SkyWeather | undefined
  open: Uint8Array
  spray: Spray[]
  flash: number
  hasTitle: boolean
  tick: number
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The card's title, and the clock the scene is drawn at. */
export type SceneOptions = { title?: string; now?: () => number }

/** The lighthouse at a size, for the season and the conditions. */
export const makeScene = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'night' }, opts: SceneOptions = {}, S = SCALE): Scene => {
  const w = columns * S
  const h = rows * 2 * S
  const now = opts.now ?? Date.now
  const isNight = cond.phase === 'night'
  const r: Scene = {
    kind, columns, rows, S, w, h, season, cond, now,
    title: opts.title ?? '',
    base: new Uint32Array(w * h),
    sky: new Uint8Array(w * h),
    sea: new Uint8Array(w * h),
    letter: new Uint8Array(w * h),
    horizon: 0,
    lantern: { x: 0, y: 0 },
    orb: undefined,
    rockTop: 0,
    isNight,
    light: isNight ? 0.6 : cond.phase === 'day' ? 0 : 0.3,
    fall: undefined,
    skyWx: undefined,
    open: new Uint8Array(0),
    spray: [],
    flash: 0,
    hasTitle: false,
    tick: 0,
  }
  build(r)
  return r
}

/** Draws a line of big pixel text centered on `cx`, top at `topY`, each dot `f` across. */
const drawTitle = (r: Scene, text: string, cx: number, topY: number, f: number) => {
  const chars = text.toUpperCase().split('')
  const width = chars.reduce((s, ch) => s + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  let x = Math.round(cx - width / 2)
  for (const ch of chars) {
    const g = glyph(ch)
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++)
          for (let xx = 0; xx < f; xx++) {
            const px = x + gx * f + xx
            const py = topY + gy * f + yy
            if (px >= 0 && px < r.w && py >= 0 && py < r.h) {
              r.base[py * r.w + px] = mix(0xfff0c8, 0xe8a830, (gy * f + yy) / (7 * f))
              r.letter[py * r.w + px] = 1
            }
            if (px + 1 < r.w && py + 1 < r.h) r.base[(py + 1) * r.w + px + 1] = mixColor(r.base[(py + 1) * r.w + px + 1]!, 0x1a1428, 0.6)
          }
      }
    x += g[0]!.length * f + f
  }
}

const fitTitle = (text: string, maxW: number, maxH: number, S: number) => {
  const cols = text.toUpperCase().split('').reduce((s, ch) => s + glyph(ch)[0]!.length, 0) + Math.max(0, text.length - 1)
  let f = 0
  for (let k = 1; k <= 7 * S; k++) if (7 * k <= maxH && cols * k <= maxW) f = k
  return f
}

const SKIES: Record<string, readonly [number, number]> = {
  day: [0x4f8fd0, 0xbfe0ee],
  dawn: [0x4a5a9a, 0xf0a878],
  dusk: [0x2e3268, 0xdc8a6a],
  night: [0x060a1e, 0x16203e],
}

const build = (r: Scene) => {
  const { w, h, S, kind, season, cond } = r
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = r.base
  base.fill(0)
  r.sky.fill(0)
  r.sea.fill(0)
  r.letter.fill(0)
  const night = r.isNight
  const phase = cond.phase
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (isIn(x, y)) base[at(x, y)] = c }
  const overcast = cond.cloud === 'overcast' ? 0.55 : 0
  const gray = night ? 0x1a1c26 : 0xaab2be

  // Sky.
  const horizon = Math.round(h * (isCard ? 0.5 : 0.52))
  r.horizon = horizon
  const [top, low] = SKIES[phase] ?? SKIES.night!
  for (let y = 0; y < horizon; y++) {
    const t = y / horizon
    const c = mixColor(mix(top, low, t), gray, overcast)
    for (let x = 0; x < w; x++) { base[at(x, y)] = c; r.sky[at(x, y)] = 1 }
  }
  // Stars on a clear night.
  if (night && cond.cloud !== 'overcast' && cond.haze === 'none') {
    const rand = rng(13 + w)
    for (let k = 0; k < (w * horizon) / (70 * S); k++) {
      const x = Math.floor(rand() * w)
      const y = Math.floor(rand() * horizon * 0.85)
      base[at(x, y)] = mix(base[at(x, y)]!, 0xe6ecff, 0.4 + rand() * 0.5)
    }
  }
  // Sun or moon, low over the water, on a clear-ish sky.
  if (cond.cloud !== 'overcast' && phase !== 'dawn') {
    const ox = Math.round(w * (isCard ? 0.22 : 0.18))
    const oy = Math.round(horizon * (phase === 'day' ? 0.4 : 0.6))
    const orb = night ? 0xf0f0d8 : phase === 'dusk' ? 0xffd090 : 0xfff4d0
    const rr = Math.max(2, U(2))
    for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) if (dx * dx + dy * dy <= rr * rr) put(ox + dx, oy + dy, orb)
    if (night) { put(ox - rr + 1, oy - 1, mix(orb, top, 0.6)); put(ox - 1, oy - rr + 1, mix(orb, top, 0.5)) } // a crescent shade
    r.orb = { x: ox, y: oy, color: orb }
  }

  const beforeLand = base.slice()

  // The sea, horizon to the bottom: darker and greener with depth.
  let seaTop = night ? 0x0a1830 : phase === 'dusk' ? 0x33406a : phase === 'dawn' ? 0x33496e : 0x2f6a94
  let seaLow = night ? 0x05101f : phase === 'dusk' ? 0x1e2746 : 0x1f4e6e
  // A gentle seasonal cast on the water: cold steel in winter, slate in autumn, deep blue in
  // summer, a fresher green in spring. Softer at night, when the sea is nearly black anyway.
  const seaTint = season === 'winter' ? 0x9fb4c8 : season === 'autumn' ? 0x546a74 : season === 'summer' ? 0x2a9ad0 : 0x3aae9c
  const tintAmt = (season === 'winter' ? 0.26 : season === 'summer' ? 0.18 : 0.14) * (night ? 0.3 : 1)
  seaTop = mixColor(seaTop, seaTint, tintAmt)
  seaLow = mixColor(seaLow, seaTint, tintAmt * 0.6)
  for (let y = horizon; y < h; y++) {
    const t = (y - horizon) / Math.max(1, h - horizon)
    const c = mixColor(mix(seaTop, seaLow, t), gray, overcast * 0.5)
    for (let x = 0; x < w; x++) { base[at(x, y)] = c; r.sea[at(x, y)] = 1 }
  }

  // The rocky headland across the foreground bottom, the lighthouse rising from it.
  const rockTop = Math.round(h * (isCard ? 0.78 : 0.82))
  r.rockTop = rockTop
  const snowy = season === 'winter' || isSnowy(cond)
  const snow = night ? 0xaab6cc : 0xeef4fc
  for (let x = 0; x < w; x++) {
    const ridge = rockTop + Math.round(Math.sin(x * 0.05) * U(1.5) + Math.sin(x * 0.17 + 2) * U(1) - hash(x >> 1, 3) * U(1.5))
    for (let y = ridge; y < h; y++) {
      r.sea[at(x, y)] = 0
      r.sky[at(x, y)] = 0
      const d = (y - ridge) / Math.max(1, h - ridge)
      const n = hash(x >> 1, y >> 1)
      let c = night ? mix(0x1c1e26, 0x0c0d12, d) : mix(0x5a5660, 0x343038, d)
      if (n < 0.14) c = mixColor(c, 0x000000, 0.4)
      else if (n > 0.86) c = mixColor(c, night ? 0x2e3240 : 0x7a7682, 0.5)
      // Snow settling on the upper rocks in winter, catching on the flatter faces.
      if (snowy && d < 0.4 && hash(x >> 1, (y >> 1) + 5) > 0.45 + d) c = mixColor(c, snow, 0.7 - d)
      base[at(x, y)] = c
    }
    // A fringe on the headland top: grass in the green seasons, snow in winter.
    if (hash(x, 7) < 0.5) {
      const grass = snowy ? snow : season === 'autumn' ? 0xb08a46 : season === 'summer' ? 0x3f8a3a : 0x5aa84a
      put(x, ridge - 1, night && !snowy ? mixColor(grass, 0x0a0f18, 0.6) : grass)
      if (hash(x, 11) < 0.25) put(x, ridge - 2, night && !snowy ? mixColor(grass, 0x0a0f18, 0.6) : grass)
    }
  }

  // The lighthouse tower: tapered, white with red bands, a lantern room and gallery on top.
  const tx = Math.round(w * (isCard ? 0.72 : 0.76))
  const towerBase = rockTop - U(1)
  const towerH = Math.round(h * (isCard ? 0.5 : 0.56))
  const towerTop = towerBase - towerH
  const baseW = U(isCard ? 9.5 : 8)
  const topW = U(isCard ? 6 : 5.5)
  for (let y = towerTop; y <= towerBase; y++) {
    const t = (y - towerTop) / towerH
    const hw = (topW + (baseW - topW) * t) / 2
    const band = Math.floor(((y - towerTop) / towerH) * 5) % 2 === 1
    for (let x = Math.round(tx - hw); x <= Math.round(tx + hw); x++) {
      const edge = x <= tx - hw + 0.6 || x >= tx + hw - 0.6
      let c = band ? 0xc83a32 : 0xf2efe8
      if (edge) c = mixColor(c, 0x000000, 0.3)
      c = mixColor(c, 0x16213a, r.light * 0.5) // night/dusk shading on the tower
      put(x, y, c)
      r.sky[at(Math.round(x), y)] = 0
    }
  }
  // Gallery rail and lantern room.
  const lanternY = towerTop - U(3)
  for (let x = Math.round(tx - topW / 2 - U(1)); x <= Math.round(tx + topW / 2 + U(1)); x++) { put(x, towerTop, mixColor(0x5a5048, 0x16213a, r.light * 0.5)); r.sky[at(Math.round(x), towerTop)] = 0 }
  for (let y = lanternY; y < towerTop; y++)
    for (let x = Math.round(tx - topW / 2); x <= Math.round(tx + topW / 2); x++) {
      const glass = y > lanternY && (Math.round(x) + y) % 2 === 0
      put(x, y, glass ? (night ? 0xfff0a0 : 0x9ab0c0) : mixColor(0x3a3630, 0x16213a, r.light * 0.4))
      r.sky[at(Math.round(x), y)] = 0
    }
  // The cap.
  for (let k = 0; k <= topW / 2 + 1; k++) put(tx, lanternY - U(1) - k, 0x2a2622)
  put(tx, lanternY - U(2) - topW / 2, 0x2a2622)
  for (let x = Math.round(tx - topW / 2); x <= Math.round(tx + topW / 2); x++) put(x, lanternY - U(1), mixColor(0x403a34, 0x16213a, r.light * 0.4))
  r.lantern = { x: tx, y: Math.round((lanternY + towerTop) / 2) }

  // The sky's weather, in whatever sky the rocks and the tower leave open.
  r.open = openAir(base, beforeLand)
  for (let i = 0; i < r.open.length; i++) if (!r.sky[i]) r.open[i] = 0
  r.skyWx = makeSkyWeather(cond, base, r.open, w, 0, w, 0, horizon, S, night, rng(41 + w))

  // The card's title across the sky, in gold.
  if (isCard && r.title) {
    const f = fitTitle(r.title, w * 0.6, h * 0.17, S)
    if (f > 0) { drawTitle(r, r.title, Math.round(w * 0.4), U(4), f); r.hasTitle = true }
  }

  // Falling weather.
  const frand = rng(27 + w)
  r.fall = makeFall(season, cond, 0, 0, w, h, S, r.isNight, frand)
}

/** Moves the scene on a frame: the swell, the surf and its spray, the beam and the weather. */
export const stepScene = (r: Scene, rand: () => number = Math.random) => {
  r.tick++
  // Spray thrown up where the surf hits the rocks, more in wind, bursting in a storm.
  const windF = r.cond.wind === 'windy' ? 1 : r.cond.wind === 'breezy' ? 0.5 : 0.15
  const storm = r.cond.lightning !== 'none' || r.cond.intensity === 'heavy'
  const spawn = windF * (storm ? 0.9 : 0.4)
  if (rand() < spawn) {
    const x = rand() * r.w
    r.spray.push({ x, y: r.rockTop + Math.sin(x * 0.05) * 2, vx: (rand() - 0.5) * r.S, vy: -(1 + rand() * 1.6) * r.S * (storm ? 1.3 : 1), age: 0, life: 10 + Math.floor(rand() * 10) })
  }
  for (const s of r.spray) { s.x += s.vx; s.y += s.vy; s.vy += 0.16 * r.S; s.age++ }
  r.spray = r.spray.filter(s => s.age < s.life)
  // Falling weather.
  if (r.skyWx) stepSkyWeather(r.skyWx)
  if (r.fall) stepFall(r.fall, r.tick, windPush(r.cond.wind), rand)
  if (r.flash > 0) r.flash--
  else if (r.cond.lightning !== 'none' && rand() < (r.cond.lightning === 'near' ? 0.02 : 0.008)) r.flash = r.cond.lightning === 'near' ? 4 : 2
}

/** Paints the lighthouse's pixels for this frame over its base layer. */
export const paintScene = (r: Scene): Uint32Array => {
  const { w, h } = r
  const px = r.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  if (r.skyWx) paintSkyWeather(px, w, r.skyWx, r.open, r.tick, r.isNight)
  const windAmp = r.cond.wind === 'windy' ? 2.2 : r.cond.wind === 'breezy' ? 1.4 : 0.8
  // Whitecaps break on the crests: a calm sea has few, a windy one many.
  const capAt = r.cond.wind === 'windy' ? 0.85 : r.cond.wind === 'breezy' ? 1.05 : 1.25

  // The sea: rolling swell, whitecaps riding its crests, bigger and whiter nearer and in wind.
  // The caps are short dashes that travel with the swell and break up slowly, so the water
  // never twinkles like falling rain or snow.
  const foam = r.isNight ? 0x9fb4c8 : 0xeef6fb
  // The second swell only depends on the column: work it out once a frame, not once a pixel.
  const swell = new Float64Array(w)
  for (let x = 0; x < w; x++) swell[x] = 0.5 * Math.sin(x * 0.15 + r.tick * 0.07)
  for (let y = r.horizon; y < h; y++) {
    const depth = (y - r.horizon) / Math.max(1, h - r.horizon)
    const amp = windAmp * (0.4 + depth * 1.6)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (!r.sea[i]) continue
      const wv = Math.sin(x * 0.07 - r.tick * 0.12 + y * 0.3) + swell[x]!
      px[i] = mix(px[i]!, 0x000000, Math.max(0, -wv) * 0.14 * (0.4 + depth))
      px[i] = mix(px[i]!, foam, Math.max(0, wv - 1.1) * 0.5 * amp * 0.2)
      if (wv > capAt && hash(x >> 2, y + (r.tick >> 4) * 7) < 0.35 + depth * 0.4) px[i] = mix(px[i]!, foam, 0.55 + depth * 0.2)
    }
  }
  // A band of surf where sea meets rock.
  for (let x = 0; x < w; x++) {
    const ridge = r.rockTop + Math.round(Math.sin(x * 0.05) * (r.h / 40 * 1.5))
    const on = (hash(x + (r.tick >> 2) * 5, 1) < 0.6)
    for (let k = 1; k <= 2; k++) { const y = ridge - k; if (isIn(x, y) && r.sea[y * w + x] && on) px[y * w + x] = mix(px[y * w + x]!, foam, 0.6 - k * 0.2) }
  }

  // The sun or moon's glitter, a shimmering path straight down the water beneath it.
  if (r.orb && r.orb.y < r.horizon) {
    const ox = r.orb.x
    for (let y = r.horizon; y < h; y++) {
      const depth = (y - r.horizon) / Math.max(1, h - r.horizon)
      const wobble = Math.round(Math.sin(y * 0.4 + r.tick * 0.1) * (1 + depth * 3))
      const width = 1 + Math.round(depth * 3)
      for (let dx = -width; dx <= width; dx++) {
        const x = ox + dx + wobble
        if (!isIn(x, y) || !r.sea[y * w + x]) continue
        if (hash(x + (r.tick >> 1) * 7, y) < 0.55 - depth * 0.2) px[y * w + x] = mix(px[y * w + x]!, r.orb.color, (0.55 - (Math.abs(dx) / (width + 1)) * 0.4) * (1 - depth * 0.4))
      }
    }
  }

  // The beam: at night it sweeps out across the sky and the sea from the lantern.
  if (r.isNight) {
    const sweep = Math.sin(r.tick * 0.03)
    const ang = -Math.PI / 2 + sweep * 1.15 // mostly up, swinging left and right over the sea
    const half = 0.1
    const reach = r.w
    const lx = r.lantern.x
    const ly = r.lantern.y
    const haze = r.cond.haze === 'fog' ? 1.3 : r.cond.haze !== 'none' ? 0.95 : 0.72
    // The beam's direction is the same for the whole frame, and its falloff only depends on
    // the distance: work them out once, not once a pixel (the night frame's hot loop).
    const cos = Math.cos(ang)
    const sin = Math.sin(ang)
    // At distance t the beam spans x = lx + t*cos ± |sin|*spread and y = ly + t*sin ± |cos|*spread.
    // Once that span is past an edge of the picture and still moving away from it, no further
    // t can land inside, so stop there: the beam mostly points up, out of a short strip.
    const upward = sin + Math.abs(cos) * half
    const downward = sin - Math.abs(cos) * half
    const leftward = cos + Math.abs(sin) * half
    const rightward = cos - Math.abs(sin) * half
    for (let t = 2; t < reach; t += 1) {
      const spread = t * half
      const yHi = ly + t * sin + Math.abs(cos) * spread
      const yLo = ly + t * sin - Math.abs(cos) * spread
      const xHi = lx + t * cos + Math.abs(sin) * spread
      const xLo = lx + t * cos - Math.abs(sin) * spread
      if ((yHi < -1 && upward <= 0) || (yLo > h + 1 && downward >= 0) || (xHi < -1 && leftward <= 0) || (xLo > w + 1 && rightward >= 0)) break
      const fade = Math.pow(1 - t / reach, 0.7)
      for (let s = -spread; s <= spread; s += 1) {
        const nx = cos - sin * (s / Math.max(1, t))
        const ny = sin + cos * (s / Math.max(1, t))
        const x = Math.round(lx + nx * t)
        const y = Math.round(ly + ny * t)
        if (!isIn(x, y)) continue
        const i = y * w + x
        if (r.letter[i]) continue
        if (!r.sky[i] && !r.sea[i]) continue
        const edge = 1 - Math.abs(s) / Math.max(1, spread)
        const core = edge > 0.82 ? 0.45 : 0
        const falloff = fade * edge
        px[i] = mix(px[i]!, 0xfff4c8, Math.min(0.9, (falloff + core) * haze * (r.sea[i] ? 0.55 : 0.95)))
      }
    }
    // The lantern flares as the beam swings toward us.
    const flare = 0.5 + 0.5 * Math.cos(r.tick * 0.03)
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const x = lx + dx, y = ly + dy
      if (isIn(x, y) && dx * dx + dy * dy <= 5) px[y * w + x] = mix(px[y * w + x]!, 0xfff6d8, 0.5 + flare * 0.5)
    }
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]] as const) if (isIn(lx + dx, ly + dy)) px[(ly + dy) * w + lx + dx] = mix(px[(ly + dy) * w + lx + dx]!, 0xffe9a0, 0.3 * flare)
  }

  // Spray off the rocks.
  for (const s of r.spray) {
    const x = Math.round(s.x), y = Math.round(s.y)
    if (isIn(x, y)) px[y * w + x] = mix(px[y * w + x]!, foam, 0.8 * (1 - s.age / s.life))
  }

  // Fog or haze rolling over the water.
  if (r.cond.haze !== 'none' || r.cond.precip === 'drizzle') {
    const veil = r.isNight ? 0x2a2f3c : 0xd0d6de
    const amt = r.cond.haze === 'fog' ? 0.55 : r.cond.haze === 'mist' ? 0.3 : 0.22
    for (let y = 0; y < h; y++) {
      const band = y > r.horizon ? amt * (0.6 + (y - r.horizon) / Math.max(1, h - r.horizon) * 0.8) : amt * 0.7
      for (let x = 0; x < w; x++) if (r.sky[y * w + x] || r.sea[y * w + x]) px[y * w + x] = mix(px[y * w + x]!, veil, Math.min(0.85, band))
    }
  }

  // Falling weather.
  // Freezing rain glazes everything it lands on.
  if (r.cond.precip === 'freezing') paintGlaze(px, r.tick, i => !r.sky[i] && !r.sea[i] && !r.letter[i], r.isNight)
  if (r.fall) paintFall(px, w, r.fall, r.cond, windPush(r.cond.wind), isIn)

  // Lightning.
  if (r.flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, (r.sky[i] || r.sea[i]) ? (r.flash >= 3 ? 0.4 : 0.18) : r.flash >= 3 ? 0.12 : 0.05)

  return px
}

/** The lighthouse's pixels as the terminal's cells. */
export const sceneCells = (r: Scene, px: Uint32Array) => toCellsFine(r.columns, r.rows, px)
