// The New Year's theme's scene: a city skyline at night, drawn two ways (a wide strip above
// the prompt and the welcome card). Lit windows across the towers, your real weather over it,
// and the night told by your own clock: a quiet skyline earlier on New Year's Eve with a
// countdown clock, a one-minute countdown in the last sixty seconds, fireworks over the city
// at midnight that thin out across the next twenty minutes, and HAPPY NEW YEAR with the year.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { glyph } from './shared/font'
import { LIGHTS, makeHolidayFx, paintHolidayFx, stepHolidayFx } from './shared/holidays'
import type { HolidayFx } from './shared/holidays'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { makeSkyWeather, openAir, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'

/** Which picture: the view above the prompt or the welcome card. */
export type Kind = 'view' | 'card'

/**
 * Where the night is. `before` is the quiet skyline (with a countdown clock on New Year's Eve);
 * `countdown` is the last minute, `secs` seconds to midnight; `fireworks` is from midnight on,
 * `mins` minutes after it (the fireworks thin out and stop by twenty-five).
 */
export type Stage = { kind: 'before' | 'countdown' | 'fireworks'; secs: number; mins: number; toMidnight: number }

const FIREWORKS_MINUTES = 25

/** The story by the host's own clock, around the nearest New Year's midnight. */
export const stageAt = (d: Date): Stage => {
  const t = d.getTime()
  const sinceMidnight = t - new Date(d.getFullYear(), 0, 1).getTime()
  const toMidnight = new Date(d.getFullYear() + 1, 0, 1).getTime() - t
  if (toMidnight > 0 && toMidnight <= 60_000) return { kind: 'countdown', secs: Math.ceil(toMidnight / 1000), mins: 0, toMidnight }
  if (sinceMidnight >= 0 && sinceMidnight < FIREWORKS_MINUTES * 60_000) return { kind: 'fireworks', secs: 0, mins: sinceMidnight / 60_000, toMidnight }
  return { kind: 'before', secs: 0, mins: 0, toMidnight }
}

/** For the `scene` option: preview a moment of the night, or follow the clock. */
export const resolveStage = (option: unknown, d: Date): Stage => {
  if (option === 'eve') return { kind: 'before', secs: 0, mins: 0, toMidnight: 3 * 3600_000 + 47 * 60_000 }
  if (option === 'countdown') return { kind: 'countdown', secs: 10, mins: 0, toMidnight: 10_000 }
  if (option === 'midnight') return { kind: 'fireworks', secs: 0, mins: 0, toMidnight: 0 }
  if (option === 'after') return { kind: 'fireworks', secs: 0, mins: 16, toMidnight: 0 }
  return stageAt(d)
}

type Win = { x: number; y: number; w: number; h: number; color: number; seed: number }

/** New Year's state: the city at night, the countdown and the fireworks. */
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
  sceneOption: unknown
  title: string
  stage: Stage
  isNightScene: boolean
  base: Uint32Array
  /** 1 where the sky shows (above the buildings): fireworks and stars go here. */
  sky: Uint8Array
  /** 1 on a title or countdown pixel, so fireworks don't paint over the lettering. */
  letter: Uint8Array
  horizon: number
  /** The top of the skyline: rockets launch from here, so they rise out of the rooftops. */
  launch: number
  windows: Win[]
  /** Aircraft-warning lights on the tallest towers' antennas, blinking red. */
  beacons: { x: number; y: number }[]
  /** The welcome card greeting's box, so fireworks keep clear of it. */
  titleBox: { x0: number; y0: number; x1: number; y1: number } | undefined
  fx: HolidayFx
  /** What falls past: rain, snow, sleet, hail and the rest. */
  fall: Fall | undefined
  /** Clouds, wind, a distant thunderhead or a tornado, and the open sky they show in. */
  skyWx: SkyWeather | undefined
  open: Uint8Array
  flash: number
  hasTitle: boolean
  tick: number
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The card's title, the clock the countdown follows, and a stage to pin. */
export type SceneOptions = { title?: string; now?: () => number; scene?: unknown }

/** The New Year skyline at a size, for the season and conditions, at the night's stage by the clock or the one pinned. */
export const makeScene = (kind: Kind, columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'night' }, opts: SceneOptions = {}, S = SCALE): Scene => {
  const w = columns * S
  const h = rows * 2 * S
  const now = opts.now ?? Date.now
  const stage = resolveStage(opts.scene, new Date(now()))
  const isNightScene = stage.kind !== 'before' || cond.phase === 'night' || cond.phase === 'dusk'
  const r: Scene = {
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
    isNightScene,
    base: new Uint32Array(w * h),
    sky: new Uint8Array(w * h),
    letter: new Uint8Array(w * h),
    horizon: 0,
    launch: 0,
    windows: [],
    beacons: [],
    titleBox: undefined,
    fx: makeHolidayFx('new-year', w, h, 0, S, isNightScene, rng(3 + w)),
    fall: undefined,
    skyWx: undefined,
    open: new Uint8Array(0),
    flash: 0,
    hasTitle: false,
    tick: 0,
  }
  build(r)
  return r
}

/** Draws a line of big pixel text centered on `cx`, its top at `topY`, each dot `f` across. */
const drawText = (r: Scene, text: string, cx: number, topY: number, f: number, color: number, shadow?: number) => {
  const chars = text.toUpperCase().split('')
  const width = chars.reduce((s, ch) => s + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
  const base = r.base
  const put = (x: number, y: number, c: number, mark: boolean) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x < 0 || x >= r.w || y < 0 || y >= r.h) return
    base[y * r.w + x] = c
    if (mark) r.letter[y * r.w + x] = 1
  }
  let x = Math.round(cx - width / 2)
  for (const ch of chars) {
    const g = glyph(ch)
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++)
          for (let xx = 0; xx < f; xx++) {
            if (shadow !== undefined) put(x + gx * f + xx + 1, topY + gy * f + yy + 1, shadow, false)
            put(x + gx * f + xx, topY + gy * f + yy, color, true)
          }
      }
    x += g[0]!.length * f + f
  }
  return width
}

/** The largest dot size whose text fits within `maxW` wide and `maxH` tall. */
const fitText = (text: string, maxW: number, maxH: number, S: number) => {
  const cols = text.toUpperCase().split('').reduce((s, ch) => s + glyph(ch)[0]!.length, 0) + Math.max(0, text.length - 1)
  let f = 0
  for (let k = 1; k <= 7 * S; k++) if (7 * k <= maxH && cols * k <= maxW) f = k
  return f
}

/** Draws everything that holds still. */
const build = (r: Scene) => {
  const { w, h, S, kind, season, cond } = r
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = r.base
  base.fill(0)
  r.sky.fill(0)
  r.letter.fill(0)
  r.windows = []
  const night = r.isNightScene
  const phase = night ? 'night' : cond.phase
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h

  // The sky, a gradient with a warm glow low over the city on a clear night.
  const skies: Record<string, readonly [number, number]> = {
    day: [0x6aa0d8, 0xcfe2f0],
    dawn: [0x4a5a98, 0xffb089],
    dusk: [0x2a2e62, 0xc06a7a],
    night: [0x05081c, 0x241a3a],
  }
  const [top, low] = skies[phase] ?? skies.night!
  const overcast = cond.cloud === 'overcast' ? 0.55 : 0
  const gray = night ? 0x1a1c24 : 0xaab0ba
  const street = Math.round(h * (isCard ? 0.9 : 0.94))
  r.horizon = street
  // The skyline sits in the lower part of the frame, leaving the sky above it for the fireworks.
  const skylineTop = Math.round(h * (isCard ? 0.44 : 0.5))
  r.launch = skylineTop
  for (let y = 0; y < street; y++) {
    const t = y / street
    const c = mixColor(mix(top, low, t), gray, overcast)
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      r.sky[at(x, y)] = 1
    }
  }
  // Stars on a clear night.
  if (night && cond.cloud !== 'overcast' && cond.haze === 'none') {
    const rand = rng(11 + w)
    for (let k = 0; k < (w * street) / (90 * S); k++) {
      const x = Math.floor(rand() * w)
      const y = Math.floor(rand() * street * 0.7)
      base[at(x, y)] = mix(base[at(x, y)]!, 0xdfe6ff, 0.4 + rand() * 0.5)
    }
  }

  const beforeLand = base.slice()

  // The street at the bottom.
  for (let y = street; y < h; y++) for (let x = 0; x < w; x++) base[at(x, y)] = night ? (y === street ? 0x2a2634 : 0x14121c) : y === street ? 0x8a8e98 : 0x5a5e68

  // Far towers, a flat darker band behind the near city.
  const rand = rng(7 + w)
  const farTop = Math.round(skylineTop + (street - skylineTop) * 0.28)
  {
    let x = -Math.floor(rand() * 10)
    while (x < w) {
      const bw = Math.max(U(4), Math.round((6 + rand() * 10) * u))
      const bh = Math.round((street - farTop) * (0.5 + rand() * 0.5))
      const bc = night ? mix(0x0e1022, 0x1c2036, rand()) : mix(0x6a7a94, 0x8a98ac, rand())
      for (let yy = street - bh; yy < street; yy++) for (let xx = x; xx < x + bw; xx++) if (xx >= 0 && xx < w) base[at(xx, yy)] = bc
      x += bw + Math.round(rand() * 3 * u)
    }
  }

  // The near skyline: towers of varied width and rooftop, lit windows twinkling across them.
  r.beacons = []
  const towerColors = night ? [0x161826, 0x1c1e30, 0x12141f, 0x191b2e] : [0x3e4a5e, 0x4a566a, 0x44506a, 0x3a4458]
  const mastColor = night ? 0x3a3a4e : 0x5a5a6e
  const winOn = night
  const block = (x0: number, x1: number, y0: number, y1: number, c: number) => {
    const rx0 = Math.round(x0)
    const rx1 = Math.round(x1)
    for (let yy = Math.round(y0); yy < Math.round(y1); yy++)
      for (let xx = rx0; xx < rx1; xx++) {
        if (xx < 0 || xx >= w || yy < 0 || yy >= h) continue
        const edge = xx === rx0 || xx === rx1 - 1
        base[at(xx, yy)] = edge ? mix(c, 0x000000, 0.4) : c
        r.sky[at(xx, yy)] = 0
      }
  }
  const mast = (mx: number, fromY: number, mh: number) => {
    for (let yy = fromY - mh; yy < fromY; yy++) if (isIn(mx, yy)) { base[at(mx, yy)] = mastColor; r.sky[at(mx, yy)] = 0 }
    r.beacons.push({ x: mx, y: fromY - mh })
  }
  let x = -Math.floor(rand() * 6)
  while (x < w) {
    const bw = Math.max(U(6), Math.round((8 + rand() * 22) * u))
    const bh = Math.round((street - skylineTop) * (0.48 + rand() * 0.52))
    const topY = street - bh
    const body = towerColors[Math.floor(rand() * towerColors.length)]!
    block(x, x + bw, topY, street, body)

    // A rooftop, so the skyline isn't a row of flat boxes.
    const style = Math.floor(rand() * 10)
    if (style < 3 && bw > U(9)) {
      // Setback tiers rising to a narrow top, sometimes a mast on the crown.
      let sx = x + Math.round(bw * (0.12 + rand() * 0.18))
      let sw = Math.round(bw * (0.52 + rand() * 0.22))
      let sy = topY
      const tiers = 1 + Math.floor(rand() * 2)
      for (let t = 0; t < tiers; t++) {
        const sh = Math.round(bh * (0.16 + rand() * 0.16))
        block(sx, sx + sw, sy - sh, sy, body)
        sy -= sh
        const nsw = Math.round(sw * (0.56 + rand() * 0.18))
        sx += Math.round((sw - nsw) / 2)
        sw = nsw
        if (sw < U(3)) break
      }
      if (rand() < 0.6) mast(sx + Math.round(sw / 2), sy, Math.round(bh * (0.12 + rand() * 0.14)))
    } else if (style < 5) {
      // An antenna mast with a blinking beacon, braced with a crossbar.
      const mx = x + Math.round(bw / 2)
      const mh = Math.round((street - skylineTop) * (0.16 + rand() * 0.2))
      mast(mx, topY, mh)
      block(mx - U(1), mx + U(1) + 1, topY - Math.round(mh * 0.5), topY - Math.round(mh * 0.5) + 1, mastColor)
    } else if (style < 7) {
      // A water tank on short legs.
      const tw = Math.max(U(3), Math.round(bw * 0.3))
      const tx = x + Math.round(bw / 2 - tw / 2)
      const legs = U(2)
      block(tx + U(1), tx + U(1) + 1, topY - legs, topY, body)
      block(tx + tw - U(1), tx + tw, topY - legs, topY, body)
      block(tx - U(1), tx + tw + U(1), topY - legs - Math.round(tw * 0.8), topY - legs, night ? 0x2a2436 : 0x6a5a4a)
    } else if (style < 8) {
      // A stepped crown: two little merlons.
      const cw = Math.max(U(2), Math.round(bw * 0.16))
      block(x + Math.round(bw * 0.18), x + Math.round(bw * 0.18) + cw, topY - U(2), topY, body)
      block(x + bw - Math.round(bw * 0.18) - cw, x + bw - Math.round(bw * 0.18), topY - U(2), topY, body)
    }

    // A window grid inset from the edges. Each window is a 2x2 block snapped to even dots, so it
    // lands on a whole terminal cell and reads as a clean lit square. Some towers blaze, some are dim.
    const gx = Math.max(4, 2 * Math.round(1.4 * u))
    const gy = Math.max(4, 2 * Math.round(1.6 * u))
    const blaze = hash(x, topY) < 0.3
    for (let wy = topY + gy; wy < street - gy; wy += gy)
      for (let wx = x + gx; wx < x + bw - gx; wx += gx) {
        const ox = wx - (wx & 1)
        const oy = wy - (wy & 1)
        const lit = winOn && hash(ox, oy) < (blaze ? 0.85 : 0.5)
        const warm = hash(oy, ox) < 0.78
        const color = lit ? (warm ? mix(0xffd27a, 0xffb04a, hash(ox + 1, oy)) : 0x9ad0ff) : night ? 0x0a0c16 : 0x2a3346
        for (let yy = oy; yy < oy + 2; yy++) for (let xx = ox; xx < ox + 2; xx++) if (isIn(xx, yy)) base[at(xx, yy)] = color
        if (lit && hash(ox + 3, oy + 3) < 0.2) r.windows.push({ x: ox, y: oy, w: 2, h: 2, color, seed: Math.floor(hash(ox, oy) * 1e5) })
      }
    x += bw + Math.round((1 + rand() * 2) * u)
  }

  // Strings of New Year's lights swagged along the rooftops of the near city (on the card).
  // Kept simple here; the fireworks carry the view.

  // Night dims nothing further; the sky is already dark. By day it's a plain skyline.

  // The welcome card's greeting across the sky, in gold.
  r.titleBox = undefined
  if (isCard && r.title) {
    const f = fitText(r.title, w * 0.74, h * 0.2, S)
    if (f > 0) {
      const tw = drawText(r, r.title, w / 2, U(3), f, mix(0xfff0b0, 0xe8a830, 0.5), 0x3a1430)
      r.titleBox = { x0: Math.round(w / 2 - tw / 2), y0: U(3), x1: Math.round(w / 2 + tw / 2), y1: U(3) + 7 * f }
      r.hasTitle = true
    }
  }

  // The sky's weather, in whatever sky the towers leave open.
  r.open = openAir(base, beforeLand)
  for (let i = 0; i < r.open.length; i++) if (!r.sky[i]) r.open[i] = 0
  r.skyWx = makeSkyWeather(cond, base, r.open, w, 0, w, 0, street, S, r.isNightScene, rng(41 + w))

  // Falling weather over the whole scene.
  const frand = rng(23 + w)
  r.fall = makeFall(season, cond, 0, 0, w, street, S, r.isNightScene, frand)
}

/** Moves the scene on a frame: the countdown, the fireworks after midnight, and the weather. */
export const stepScene = (r: Scene, rand: () => number = Math.random) => {
  r.tick++
  // Every few seconds, has the night moved on?
  if (r.tick % 25 === 0) {
    const next = resolveStage(r.sceneOption, new Date(r.now()))
    const was = r.stage.kind
    r.stage = next
    if (next.kind !== was) {
      r.isNightScene = next.kind !== 'before' || r.cond.phase === 'night' || r.cond.phase === 'dusk'
      r.fx.isNight = r.isNightScene
      build(r)
    }
  }

  // Fireworks: dense at midnight, thinning to nothing by twenty-five minutes.
  if (r.stage.kind === 'fireworks') {
    const t = Math.max(0, 1 - r.stage.mins / 20)
    r.fx.rate = 0.05 + 0.33 * t * t
  } else r.fx.rate = 0
  r.fx.horizon = r.launch
  if (r.stage.kind === 'fireworks') stepHolidayFx(r.fx, rand)

  if (r.skyWx) stepSkyWeather(r.skyWx)
  if (r.fall) stepFall(r.fall, r.tick, windPush(r.cond.wind), rand)
  if (r.flash > 0) r.flash--
  else if (r.cond.lightning !== 'none' && rand() < (r.cond.lightning === 'near' ? 0.02 : 0.008)) r.flash = r.cond.lightning === 'near' ? 4 : 2
}

/** The width in dots of `text` drawn at dot size `f`. */
const textWidth = (text: string, f: number) => text.toUpperCase().split('').reduce((s, ch) => s + glyph(ch)[0]!.length * f, 0) + Math.max(0, text.length - 1) * f

/** Paints the skyline's pixels for this frame over its base layer. */
export const paintScene = (r: Scene): Uint32Array => {
  const { w, h } = r
  const px = r.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  if (r.skyWx) paintSkyWeather(px, w, r.skyWx, r.open, r.tick, r.isNightScene)

  // Twinkling windows.
  for (const win of r.windows) {
    const on = (Math.imul(win.seed + 1, 2654435761) + (r.tick >> 3)) % 5 !== 0
    const c = on ? win.color : 0x0a0c16
    for (let yy = win.y; yy < win.y + win.h; yy++) for (let xx = win.x; xx < win.x + win.w; xx++) if (isIn(xx, yy)) px[yy * w + xx] = c
  }

  // Aircraft-warning beacons on the antennas, blinking red out of step with one another.
  if (r.isNightScene)
    for (const b of r.beacons) {
      const on = Math.floor(r.tick / 7 + b.x) % 3 !== 0
      const c = on ? 0xff4040 : 0x601818
      if (isIn(b.x, b.y)) px[b.y * w + b.x] = c
      if (on) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) if (isIn(b.x + dx, b.y + dy)) px[(b.y + dy) * w + b.x + dx] = mix(px[(b.y + dy) * w + b.x + dx]!, 0xff6060, 0.35)
    }

  // Work out the live lettering (strip only) and its box, so the fireworks can steer clear of it.
  let text: { s: string; f: number; topY: number; x0: number; y0: number; x1: number; y1: number } | undefined
  if (r.kind === 'view') {
    const band = r.launch
    const pick = (s: string, wf: number, hf: number) => {
      const f = fitText(s, w * wf, band * hf, r.S)
      if (f <= 0) return
      const width = textWidth(s, f)
      const topY = Math.max(1, Math.round((band - 7 * f) / 2))
      text = { s, f, topY, x0: Math.round(w / 2 - width / 2), y0: topY, x1: Math.round(w / 2 + width / 2), y1: topY + 7 * f }
    }
    if (r.stage.kind === 'countdown') pick(String(r.stage.secs), 0.4, 0.95)
    else if (r.stage.kind === 'fireworks') pick(String(new Date(r.now()).getFullYear()), 0.42, 0.85)
    else if (r.stage.kind === 'before' && r.stage.toMidnight > 0 && r.stage.toMidnight < 12 * 3600_000) {
      const s = Math.floor(r.stage.toMidnight / 1000)
      pick(`${String(Math.floor(s / 3600)).padStart(2, '0')}-${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}-${String(s % 60).padStart(2, '0')}`, 0.7, 0.8)
    }
  }
  const pad = Math.max(2, r.S)
  const inBox = (i: number, box: { x0: number; y0: number; x1: number; y1: number } | undefined) => {
    if (!box) return false
    const y = (i / w) | 0
    const x = i - y * w
    return x >= box.x0 - pad && x < box.x1 + pad && y >= box.y0 - pad && y < box.y1 + pad
  }

  // Fireworks over the sky, clear of the buildings, the card title and the live lettering's box.
  if (r.stage.kind === 'fireworks') paintHolidayFx(px, r.fx, i => r.sky[i] === 1 && r.letter[i] === 0 && !inBox(i, text) && !inBox(i, r.titleBox))

  // Falling weather.
  // Freezing rain glazes everything it lands on.
  if (r.cond.precip === 'freezing') paintGlaze(px, r.tick, i => !r.open[i] && !r.letter[i], r.isNightScene)
  if (r.fall) paintFall(px, w, r.fall, r.cond, windPush(r.cond.wind), isIn)

  // A fog or haze veil.
  if (r.cond.haze !== 'none' || r.cond.precip === 'drizzle') {
    const veil = r.isNightScene ? 0x20242e : 0xc8ccd4
    const amt = r.cond.haze === 'fog' ? 0.5 : r.cond.haze === 'mist' ? 0.28 : 0.22
    for (let i = 0; i < px.length; i++) if (r.sky[i]) px[i] = mix(px[i]!, veil, amt)
  }

  // The live lettering, on a dimmed plate so it reads cleanly, outlined, over everything.
  if (text) {
    for (let y = text.y0 - pad; y < text.y1 + pad; y++)
      for (let x = text.x0 - pad; x < text.x1 + pad; x++) if (isIn(x, y) && r.sky[y * w + x]) px[y * w + x] = mix(px[y * w + x]!, 0x05060f, 0.55)
    drawCount(r, px, text.s, w / 2, text.topY, text.f)
  }

  // A flash of lightning.
  if (r.flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, r.sky[i] ? (r.flash >= 3 ? 0.4 : 0.18) : r.flash >= 3 ? 0.12 : 0.05)

  return px
}

/** Paints big pixel text, with a dark outline, in New Year's colors. */
const OUTLINE = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const
const drawCount = (r: Scene, px: Uint32Array, text: string, cx: number, topY: number, f: number) => {
  const chars = text.toUpperCase().split('')
  const width = textWidth(text, f)
  const colors = LIGHTS['new-year']
  const put = (x: number, y: number, c: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (x >= 0 && x < r.w && y >= 0 && y < r.h) px[y * r.w + x] = c
  }
  // Pass 1: a dark outline around every lit dot, so the letters hold up over the fireworks.
  let x = Math.round(cx - width / 2)
  for (const ch of chars) {
    const g = glyph(ch)
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) for (const [dx, dy] of OUTLINE) put(x + gx * f + xx + dx, topY + gy * f + yy + dy, 0x08091a)
      }
    x += g[0]!.length * f + f
  }
  // Pass 2: the bright glyphs on top.
  x = Math.round(cx - width / 2)
  let ci = 0
  for (const ch of chars) {
    const g = glyph(ch)
    const color = ch === '-' ? 0xfff0b0 : colors[ci++ % colors.length]!
    for (let gy = 0; gy < 7; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) put(x + gx * f + xx, topY + gy * f + yy, mix(0xffffff, color, 0.5))
      }
    x += g[0]!.length * f + f
  }
}

/** The skyline's pixels as the terminal's cells. */
export const sceneCells = (r: Scene, px: Uint32Array) => toCellsFine(r.columns, r.rows, px)
