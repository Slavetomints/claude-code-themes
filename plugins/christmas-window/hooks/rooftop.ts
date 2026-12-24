// The midnight visit: while Santa's about, the view leaves the living room for the roof. Santa
// stands in the chimney waving, the sleigh and the reindeer wait on the snowy roof, Rudolph's
// nose blinks, lights run along the roofline under a big moon, and the weather falls on it all.

import { mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { glyph } from './shared/font'
import { LIGHTS, paintLights } from './shared/holidays'
import { mix, rng } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { isSnowy, makeSkyWeather, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'

/** A sprite placed on the roof: its art, top-left corner, and how far each column drops with the slope. */
type Placed = { art: readonly string[]; x: number; y: number; k: number; drop: number[] }

/** The roof on Christmas Eve at midnight: Santa in the chimney, the sleigh and reindeer waiting, the town below. */
export type Rooftop = {
  w: number
  h: number
  S: number
  cond: Conditions
  base: Uint32Array
  /** 1 on open sky: clouds and lightning go here. */
  sky: Uint8Array
  /** Santa's place: the chimney's rim and the middle of it, and his pixel size. */
  santa: { x: number; rim: number; k: number }
  /** Rudolph's nose, which blinks. */
  nose: { x: number; y: number; k: number }
  /** The strings of lights along the roofline. */
  strings: { x0: number; y0: number; x1: number; y1: number }[]
  fall: Fall | undefined
  skyWx: SkyWeather
  /** How much the night darkens the figures: they stay readable but not lit like day. */
  dark: number
  isNight: boolean
}

// Santa from the chest up, out of the chimney: red hat with a white band and pompom, a face,
// a full white beard, the red coat. `.` is clear; his waving arm is drawn each frame.
const SANTA = [
  '...rrrrw..',
  '..rrrrr...',
  '.wwwwwww..',
  '.fefffef..',
  '.wfffffw..',
  '.wwwwwww..',
  '..wwwww...',
  'rrrrrrrrr.',
  'rrrrbrrrr.',
]

// A reindeer standing, facing up the roof (left): antlers, head, body, tail, legs. `n` is the nose.
const REINDEER = [
  '.a.a.....',
  '..a......',
  '.hh......',
  'nhhbbbbb.',
  '..bbbbbbt',
  '..l.l.l.l',
]

// The sleigh, parked facing up the roof: a sack of presents in the back, a red body, gold runners
// curling up at the front.
const SLEIGH = [
  '.........ss',
  '...pqpp.sss',
  '..ppppqpsss',
  'ssssssssss.',
  '.sssssssss.',
  'g.g.....g..',
  '.ggggggggg.',
]

const INK: Record<string, number> = {
  r: 0xd82a2a,
  w: 0xf8f4ec,
  f: 0xf4c4a4,
  e: 0x2a1a14,
  b: 0x2a1a14,
  a: 0xd8c8a8,
  h: 0xa8805a,
  n: 0x2a1a14,
  t: 0xf8f4ec,
  l: 0x6a4a30,
  s: 0xc8282a,
  p: 0x8a5a32,
  q: 0x2a9a4a,
  g: 0xe0b84a,
}

/** The rooftop at a pixel size, for the view or the card, in the season and conditions. */
export const makeRooftop = (kind: 'view' | 'card', w: number, h: number, S: number, season: Season, cond: Conditions, title: string): Rooftop => {
  const isCard = kind === 'card'
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const phase = cond.phase
  const isNight = phase === 'night'
  const dark = isNight ? 0.25 : phase === 'day' ? 0 : 0.15
  const shade = (c: number, t = dark) => mixColor(c, 0x0c1028, t)
  const put = (x: number, y: number, c: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (!isIn(x, y)) return
    base[at(x, y)] = c
    sky[at(x, y)] = 0
  }

  // The sky, overcast or clear, and stars on a clear night.
  const skies: Record<string, readonly [number, number]> = { day: [0x7aa8d8, 0xd8e6f2], dawn: [0x5a6aa8, 0xffb89a], dusk: [0x3a3a7a, 0xff9a6a], night: [0x060a1a, 0x24305a] }
  const [top, low] = skies[phase]!
  const gray = isNight ? 0x16181e : 0xa8aeb8
  const overcast = cond.cloud === 'overcast' ? (cond.lightning === 'near' ? 0.8 : 0.6) : 0
  for (let y = 0; y < h; y++) {
    const c = mixColor(mix(top, low, y / h), gray, overcast)
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      sky[at(x, y)] = 1
    }
  }
  const rand = rng(29 + w)
  if (isNight && cond.cloud !== 'overcast' && cond.haze === 'none')
    for (let k = 0; k < (w * h) / (60 * S); k++) {
      const x = Math.floor(rand() * w)
      const y = Math.floor(rand() * h * 0.6)
      base[at(x, y)] = mix(base[at(x, y)]!, 0xe8ecff, 0.4 + rand() * 0.5)
    }

  // A big moon behind it all, when the sky is clear enough to see it.
  if (cond.cloud !== 'overcast' && cond.haze !== 'fog') {
    const mx = Math.round(w * 0.86)
    const my = isCard ? U(12) : U(10)
    const mr = U(isCard ? 6 : 6.5)
    const moon = isNight ? 0xf4eed0 : 0xf8f8f0
    for (let y = my - mr * 2; y <= my + mr * 2; y++)
      for (let x = mx - mr * 2; x <= mx + mr * 2; x++) {
        if (!isIn(x, y)) continue
        const d = Math.hypot(x - mx, y - my)
        if (d <= mr) base[at(x, y)] = d > mr - 1 ? mix(moon, top, 0.25) : (x * 3 + y * 5) % 11 === 0 ? mix(moon, 0xc8c0a0, 0.5) : moon
        else if (isNight && d < mr * 1.9) base[at(x, y)] = mix(base[at(x, y)]!, 0x3a4a78, 0.35 * (1 - (d - mr) / (mr * 0.9)))
      }
  }

  // The roof: a gable seen side on, its ridge right of middle, snowy in winter and when it's
  // snowed, the shingles showing at its edge.
  const ridgeX = Math.round(w * 0.58)
  const ridgeY = Math.round(h * (isCard ? 0.6 : 0.44))
  const leftY = Math.round(h * (isCard ? 1.02 : 0.98))
  const rightY = Math.round(h * (isCard ? 0.92 : 0.84))
  const roofY = (x: number) => Math.round(x <= ridgeX ? leftY + ((ridgeY - leftY) * x) / ridgeX : ridgeY + ((rightY - ridgeY) * (x - ridgeX)) / (w - ridgeX))
  const snowy = season === 'winter' || isSnowy(cond)
  const snow = isNight ? 0xc8d4ec : 0xf4f8fc
  const snowShade = isNight ? 0x9aa8c8 : 0xd4dcea
  const depth = snowy ? U(3) : 0
  for (let x = 0; x < w; x++) {
    const y0 = roofY(x)
    for (let y = y0; y < h; y++) {
      const d = y - y0
      let c: number
      if (d < depth) c = d === depth - 1 ? snowShade : snow
      else {
        // Shingles: courses of dark red tiles, offset each course.
        const course = Math.floor((d - depth) / U(1.5))
        const seam = (x + course * U(2)) % U(4) === 0 || (d - depth) % U(1.5) === 0
        c = seam ? 0x3a1a18 : course % 2 ? 0x6a2a24 : 0x7a3228
        c = shade(c, Math.min(0.85, dark + 0.2))
      }
      put(x, y, c)
    }
  }

  // The chimney on the near slope, brick with a snowy rim; Santa stands in it.
  const k = isCard ? 2 : 1
  const cw = (SANTA[0]!.length + 2) * k
  const cx = Math.round(w * (isCard ? 0.24 : 0.3))
  const rim = Math.round(ridgeY - U(isCard ? 2 : 3))
  for (let x = cx - Math.floor(cw / 2); x < cx + Math.ceil(cw / 2); x++) {
    for (let y = rim; y <= roofY(x); y++) {
      const row = Math.floor((y - rim) / U(1.5))
      const mortar = (y - rim) % U(1.5) === 0 || (x + (row % 2) * U(2)) % U(4) === 0
      put(x, y, shade(mortar ? 0x6a5a50 : 0xa84a34))
    }
  }
  for (let x = cx - Math.floor(cw / 2) - k; x < cx + Math.ceil(cw / 2) + k; x++)
    for (let y = rim - k; y < rim + (snowy ? 0 : k); y++) put(x, y, snowy ? snow : shade(0x5a4a44))
  if (snowy) for (let x = cx - Math.floor(cw / 2) - k; x < cx + Math.ceil(cw / 2) + k; x++) put(x, rim, snowShade)

  // The sleigh and the team, parked on the far slope, each standing on the roof where it is.
  const placeOn = (art: readonly string[], x: number, sk: number): Placed => {
    const width = art[0]!.length * sk
    const drop = Array.from({ length: width }, (_, dx) => roofY(x + dx))
    const foot = Math.min(...drop)
    return { art, x, y: foot - art.length * sk, k: sk, drop: drop.map(d => d - foot) }
  }
  const draw = (p: Placed, ink: (ch: string) => number) => {
    p.art.forEach((row, ry) => {
      for (let col = 0; col < row.length; col++) {
        const ch = row[col]!
        if (ch === '.') continue
        for (let yy = 0; yy < p.k; yy++)
          for (let xx = 0; xx < p.k; xx++) {
            const dx = col * p.k + xx
            put(p.x + dx, p.y + ry * p.k + yy + p.drop[dx]!, ink(ch))
          }
      }
    })
  }
  const figure = (ch: string) => shade(INK[ch]!, dark * 0.6)
  // The team is drawn big enough to read even in the short strip: three reindeer up the slope
  // toward the ridge, Rudolph in the lead; reins run back to the sleigh.
  const tk = 2
  const deerW = REINDEER[0]!.length * tk
  const sleighX = Math.round(w * 0.9)
  draw(placeOn(SLEIGH, sleighX, tk), figure)
  let nose = { x: 0, y: 0, k: tk }
  const team = 3
  const gap = deerW + 2 * tk
  let lead = sleighX
  for (let n = 0; n < team; n++) {
    const x = sleighX - (n + 1) * gap
    lead = x
    const p = placeOn(REINDEER, x, tk)
    draw(p, figure)
    if (n === team - 1) nose = { x: p.x, y: p.y + 3 * tk + p.drop[0]!, k: tk }
  }
  for (let x = lead + 4 * tk; x < sleighX; x += 2) put(x, roofY(x) - 3 * tk - 1, figure('g'))

  // Lights along the roofline, a little below the snow.
  const strings = [
    { x0: 0, y0: leftY + depth, x1: ridgeX, y1: ridgeY + depth },
    { x0: ridgeX, y0: ridgeY + depth, x1: w - 1, y1: rightY + depth },
  ]

  // The card's title across the sky, in gold.
  if (isCard && title) {
    const chars = title.toUpperCase().split('')
    const widthAt = (f: number) => chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length * f, 0) + Math.max(0, chars.length - 1) * f
    let f = 0
    for (let s = 1; s <= 6 * S; s++) if (7 * s <= h * 0.2 && widthAt(s) <= w * 0.6) f = s
    if (f > 0) {
      let x = Math.round(w * 0.46 - widthAt(f) / 2)
      const y0 = U(4)
      for (const ch of chars) {
        const g = glyph(ch)
        for (let gy = 0; gy < 7; gy++)
          for (let gx = 0; gx < g[0]!.length; gx++) {
            if (g[gy]![gx] !== '#') continue
            for (let yy = 0; yy < f; yy++)
              for (let xx = 0; xx < f; xx++) {
                put(x + gx * f + xx + 1, y0 + gy * f + yy + 1, 0x2a1408)
                put(x + gx * f + xx, y0 + gy * f + yy, mix(0xfff0b0, 0xe8a830, (gy * f + yy) / (7 * f)))
              }
          }
        x += g[0]!.length * f + f
      }
    }
  }

  const skyWx = makeSkyWeather(cond, base, sky, w, 0, w, 0, ridgeY, S, isNight, rng(41 + w))
  return {
    w,
    h,
    S,
    cond,
    base,
    sky,
    santa: { x: cx, rim, k },
    nose,
    strings,
    fall: cond.precip !== 'none' || cond.isBlowing ? makeFall(season, cond, 0, 0, w, h, S, isNight, rng(37 + w)) : undefined,
    skyWx,
    dark,
    isNight,
  }
}

/** Moves the rooftop's weather on a frame: the sky and what falls through it. */
export const stepRooftop = (t: Rooftop, tick: number, rand: () => number) => {
  stepSkyWeather(t.skyWx)
  if (t.fall) stepFall(t.fall, tick, windPush(t.cond.wind), rand)
}

/** Paints the rooftop's pixels for this frame, lit by a lightning flash if there is one. */
export const paintRooftop = (t: Rooftop, tick: number, flash: number): Uint32Array => {
  const { w, h } = t
  const px = t.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const put = (x: number, y: number, c: number) => {
    if (isIn(x, y)) px[y * w + x] = c
  }
  paintSkyWeather(px, w, t.skyWx, t.sky, tick, t.isNight)

  // Santa, standing in the chimney, waving one mittened hand.
  const { k } = t.santa
  const sw = SANTA[0]!.length * k
  const sx = t.santa.x - Math.floor(sw / 2) + k
  const sy = t.santa.rim - SANTA.length * k
  const ink = (ch: string) => mixColor(INK[ch]!, 0x0c1028, t.dark * 0.5)
  SANTA.forEach((row, ry) => {
    for (let col = 0; col < row.length; col++) {
      const ch = row[col]!
      if (ch === '.') continue
      for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) put(sx + col * k + xx, sy + ry * k + yy, ink(ch))
    }
  })
  const up = Math.sin(tick * 0.35) > 0
  const arm = up
    ? [[9, 6], [10, 5], [10, 4]]
    : [[9, 7], [10, 6], [11, 5]]
  arm.forEach(([ax, ay], n) => {
    const c = n === arm.length - 1 ? ink('e') : ink('r')
    for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) put(sx + ax! * k + xx, sy + ay! * k + yy, c)
  })

  // Rudolph's nose, blinking red.
  const on = Math.floor(tick / 4) % 2 === 0
  for (let yy = 0; yy < t.nose.k; yy++) for (let xx = 0; xx < t.nose.k; xx++) put(t.nose.x + xx, t.nose.y + yy, on ? 0xff3030 : 0x9a2020)
  if (on && t.isNight)
    for (const [dx, dy] of [[-1, 0], [0, -1], [0, t.nose.k], [-1, 1]] as const) {
      const x = t.nose.x + dx
      const y = t.nose.y + dy
      if (isIn(x, y)) px[y * w + x] = mix(px[y * w + x]!, 0xff4040, 0.35)
    }

  for (const s of t.strings) paintLights(px, w, s.x0, s.y0, s.x1, s.y1, 0, 5 * t.S, LIGHTS.christmas, tick, t.isNight)
  if (t.fall) paintFall(px, w, t.fall, t.cond, windPush(t.cond.wind), isIn)
  if (flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, t.sky[i] ? (flash >= 3 ? 0.4 : 0.18) : flash >= 3 ? 0.12 : 0.05)
  return px
}
