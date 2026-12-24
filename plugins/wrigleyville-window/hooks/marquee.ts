// The welcome card: the red marquee over Wrigley Field's main entrance at Clark and Addison.
// WRIGLEY FIELD across its top board, HOME OF CHICAGO CUBS on the band below, and your title
// on the message board underneath, glowing at night. Behind it the park's brick and green
// steel front with its gates and light towers, fans on the sidewalk in season, the real sky
// and weather over it all.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { glyph } from './shared/font'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { isSnowy, makeSkyWeather, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'
import { isGameSeason } from './box'

// Small 3x5 capitals, for the band under the big letters when the card is narrow.
const MINI: Record<string, string[]> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  L: ['#..', '#..', '#..', '#..', '###'], M: ['#.#', '###', '###', '#.#', '#.#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  W: ['#.#', '#.#', '###', '###', '#.#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
  P: ['##.', '#.#', '##.', '#..', '#..'], Q: ['.#.', '#.#', '#.#', '##.', '.##'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Z: ['###', '..#', '.#.', '#..', '###'],
}

/** Wrigleyville's welcome card: the red marquee at Clark and Addison. */
export type Marquee = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  cond: Conditions
  base: Uint32Array
  sky: Uint8Array
  /** Lit at night: the marquee, its letters, the light towers. */
  glowing: Uint8Array
  /** The gate level under the awning's banner: its first and last pixel rows. */
  gates: { top: number; bottom: number }
  /** The message board's lights, which shimmer. */
  led: number[]
  fans: { x: number; y: number; c: number; phase: number }[]
  fall: Fall | undefined
  skyWx: SkyWeather
  isNight: boolean
  hasTitle: boolean
  flash: number
  tick: number
}

/** Lays out a line of text: each lit dot's offset from the line's left top, and its width. */
const layout = (text: string, f: number, mini: boolean) => {
  const dots: [number, number][] = []
  let x = 0
  for (const ch of text.toUpperCase()) {
    const g = mini ? MINI[ch] : glyph(ch)
    const gw = mini ? 3 : g ? g[0]!.length : 5
    if (g) g.forEach((row, gy) => { for (let gx = 0; gx < row.length; gx++) if (row[gx] === '#') for (let yy = 0; yy < f; yy++) for (let xx = 0; xx < f; xx++) dots.push([x + gx * f + xx, gy * f + yy]) })
    x += (gw + 1) * f
  }
  return { dots, width: Math.max(0, x - f), height: (mini ? 5 : 7) * f }
}

/** The marquee at a size, for the season and conditions; its sign reads by the clock's month. */
export const makeMarquee = (columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'day' }, opts: { title?: string; now?: () => number } = {}, S = SCALE): Marquee => {
  const w = columns * S
  const h = rows * 2 * S
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const glowing = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const phase = cond.phase
  const isNight = phase === 'night'
  const month = new Date((opts.now ?? Date.now)()).getMonth()
  const isGame = isGameSeason(season, month)
  const dark = isNight ? 0.55 : phase === 'day' ? 0 : 0.22
  const shade = (c: number) => mixColor(c, 0x0a0e22, dark)
  const put = (x: number, y: number, c: number, lit = false) => {
    x = Math.round(x)
    y = Math.round(y)
    if (!isIn(x, y)) return
    base[at(x, y)] = lit && isNight ? c : lit ? c : shade(c)
    sky[at(x, y)] = 0
    if (lit) glowing[at(x, y)] = 1
  }

  // The sky.
  const skies: Record<string, readonly [number, number]> = { day: [0x6a9ed8, 0xcfe0f0], dawn: [0x5a6aa8, 0xffb89a], dusk: [0x3a3a7a, 0xff9a6a], night: [0x060a1a, 0x24305a] }
  const [top, low] = skies[phase]!
  const overcast = cond.cloud === 'overcast' ? 0.6 : 0
  for (let y = 0; y < h; y++) {
    const c = mixColor(mix(top, low, y / h), isNight ? 0x16181e : 0xa8aeb8, overcast)
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      sky[at(x, y)] = 1
    }
  }
  const rand = rng(53 + w)
  if (isNight && cond.cloud !== 'overcast') for (let k = 0; k < (w * h) / 300; k++) base[at(Math.floor(rand() * w), Math.floor(rand() * h * 0.5))] = mix(top, 0xe8ecff, 0.4 + rand() * 0.5)

  // The park's front, as it stands at Clark and Addison: green steel framing cream panels,
  // a railing along the top with blue flags on poles, green-framed windows below, and a red
  // tile awning over the gates with WELCOME TO THE FRIENDLY CONFINES on its green banner.
  const roof = Math.round(h * 0.12)
  const street = h - U(4)
  // Under the awning and its banner, the gate level: tall enough to read as doors.
  const awning = Math.min(Math.round(h * 0.77), street - U(4) - 7 - Math.max(4, U(5)))
  const snow = season === 'winter' || isSnowy(cond)
  const green = 0x2a5a3a
  const greenDark = 0x1e4230
  const cream = 0xe6dcc4
  for (let y = roof; y < awning; y++)
    for (let x = 0; x < w; x++) {
      const beam = x % U(12) < U(1) || (y - roof) % U(10) < U(1)
      const window = !beam && y > roof + U(14) && (x % U(12)) > U(3) && (x % U(12)) < U(9) && ((y - roof) % U(10)) > U(3)
      put(x, y, beam ? (x % U(12) === 0 ? mix(green, 0xffffff, 0.12) : green) : window ? (isNight ? 0x3a3420 : 0x2a3a3a) : cream)
    }
  for (let x = 0; x < w; x++) {
    put(x, roof, greenDark)
    put(x, roof - U(1), x % 2 === 0 ? greenDark : 0x9aa0a6)
    if (snow) put(x, roof - U(1) - 1, 0xf0f4f8)
  }
  for (let fx = U(5); fx < w; fx += U(16)) {
    for (let y = roof - U(8); y < roof - U(1); y++) put(fx, y, 0xb8bcc4)
    for (let dy = 0; dy < U(3); dy++) for (let dx = 1; dx <= U(3); dx++) put(fx + dx, roof - U(8) + dy, dx === U(3) && dy === 1 ? 0xf4f4f0 : 0x2a5ac8)
  }
  // The awning: red tile, the green banner along its front, the gates under it.
  for (let y = awning; y < awning + U(4); y++) for (let x = 0; x < w; x++) put(x, y, (x + Math.floor((y - awning) / U(1)) * U(1)) % U(2) === 0 ? 0x8a3a24 : 0xb04a2c)
  if (snow) for (let x = 0; x < w; x++) put(x, awning, 0xf0f4f8)
  const banner = layout('WELCOME TO THE FRIENDLY CONFINES', 1, true)
  for (let y = awning + U(4); y < awning + U(4) + 7; y++) for (let x = 0; x < w; x++) put(x, y, y === awning + U(4) ? greenDark : green)
  banner.dots.forEach(([dx, dy]) => put(Math.round(w * 0.5) - Math.floor(banner.width / 2) + dx, awning + U(4) + 1 + dy, 0xf0f0ea, true))
  // The gates: green steel posts with a door between each pair. In season they stand open on
  // the lit concourse (warm at night); the rest of the year, roll-up shutters are down.
  const gateTop = awning + U(4) + 7
  const bay = U(9)
  for (let y = gateTop; y < street; y++)
    for (let x = 0; x < w; x++) {
      const inBay = x % bay
      if (inBay < U(1)) { put(x, y, green); continue }
      if (y === gateTop) { put(x, y, greenDark); continue }
      // Each bay is a pair of doors: framed at its sides and split down the middle.
      const edge = inBay === U(1) || inBay === bay - 1 || inBay === Math.floor((U(1) + bay) / 2)
      if (edge) { put(x, y, mix(green, 0x000000, 0.25)); continue }
      if (isGame) {
        const lit = isNight || phase === 'dusk'
        put(x, y, lit ? mix(0xffd890, 0x8a6a3a, (y - gateTop) / Math.max(1, street - gateTop)) : mix(0x3a3428, 0x5a5040, (y - gateTop) / Math.max(1, street - gateTop)), lit)
      } else put(x, y, (y - gateTop) % 2 === 0 ? 0x4a6a52 : 0x3a5a44)
    }

  // The marquee: red, an arched crown with scrolls at its shoulders and a cream line inset
  // round its edge. WRIGLEY FIELD rides the arch, HOME OF small beneath it, CHICAGO CUBS big;
  // then the black message board with the title in cream, and a red panel at the bottom.
  const red = 0xd8282a
  const redDark = 0x9a1418
  const inkC = 0xf6eedc
  const cx = Math.round(w * 0.5)
  const pad = Math.max(1, Math.round(u * 0.8))
  const room = awning - U(1) - Math.round(h * 0.04)
  // The largest letters that fit down the card (and across it), then a sign just wide enough
  // for them, as the real one is: about twice as wide as it is tall, not a banner.
  const widest = (f: number) => Math.max(layout('WRIGLEY FIELD', f, false).width, layout('CHICAGO CUBS', f, false).width)
  let f1 = 1
  for (let f = 4 * S; f >= 1; f--) {
    const homeH = 7 * Math.max(1, f - 1)
    if (widest(f) + 8 * pad <= w - U(10) && 7 * f * 3 + homeH + 7 * pad + U(3) <= room) { f1 = f; break }
  }
  const mw = Math.min(w - U(10), widest(f1) + 8 * pad + 2 * f1)
  const x0 = cx - Math.floor(mw / 2)
  const x1 = x0 + mw
  const wf = layout('WRIGLEY FIELD', f1, false)
  // HOME OF in the same letters, smaller when there's room: the tiny font turns to mush in cells.
  const homeOf = layout('HOME OF', Math.max(1, f1 - 1), false)
  const cubs = layout('CHICAGO CUBS', f1, false)
  const arc = Math.max(U(2), f1 * 3)
  const shoulder = Math.round(h * 0.04) + arc
  const crownAt = (x: number) => shoulder - Math.round(arc * (1 - ((x - cx) / (mw / 2)) ** 2))
  // Clear of the cream line inset under the crown.
  const textTop = shoulder + 2 * pad + 1
  const cubsTop = textTop + wf.height + homeOf.height + 2 * pad
  const boardTop = cubsTop + cubs.height + 2 * pad
  const title = (opts.title ?? '').toUpperCase()
  let tf = 0
  // The title no bigger than CHICAGO CUBS above it.
  for (let f = f1; f >= 1; f--) if (title && layout(title, f, false).width <= mw - 6 * pad) { tf = f; break }
  const msg = tf > 0 ? layout(title, tf, false) : undefined
  const boardLow = boardTop + (msg ? msg.height : U(4)) + 2 * pad
  const panelLow = Math.min(awning - 1, boardLow + U(3))
  // The board's body, framed darker, a cream line inset round it.
  for (let x = x0; x <= x1; x++)
    for (let y = crownAt(x); y < panelLow; y++) {
      const edge = x === x0 || x === x1 || y === crownAt(x) || y === panelLow - 1
      const inset = !edge && (x === x0 + pad || x === x1 - pad || y === crownAt(x) + pad) && y < boardTop
      put(x, y, edge ? redDark : inset ? inkC : red, true)
    }
  // Scrolls at the shoulders.
  for (const [sx, dir] of [[x0, -1], [x1, 1]] as const) {
    const r = Math.max(2, Math.round(arc * 0.6))
    for (let a = 0; a < 18; a++) {
      const t = (a / 18) * Math.PI * 1.6
      const rr = r * (1 - a / 30)
      put(sx + dir * Math.round(Math.cos(t) * rr), shoulder + r - Math.round(Math.sin(t) * rr), inkC, true)
    }
  }
  wf.dots.forEach(([dx, dy]) => {
    const x = cx - Math.floor(wf.width / 2) + dx
    put(x, textTop + dy - (shoulder - crownAt(x)), inkC, true)
  })
  homeOf.dots.forEach(([dx, dy]) => put(cx - Math.floor(homeOf.width / 2) + dx, textTop + wf.height + pad + dy, inkC, true))
  cubs.dots.forEach(([dx, dy]) => put(cx - Math.floor(cubs.width / 2) + dx, cubsTop + dy, inkC, true))
  const led: number[] = []
  for (let y = boardTop; y < boardLow; y++) for (let x = x0 + pad; x <= x1 - pad; x++) put(x, y, 0x121212, true)
  if (msg)
    msg.dots.forEach(([dx, dy]) => {
      const x = cx - Math.floor(msg.width / 2) + dx
      const y = boardTop + pad + dy
      put(x, y, 0xf0e8d6, true)
      if (isIn(x, y)) led.push(at(x, y))
    })
  for (let x = x0 + pad; x <= x1 - pad; x++) put(x, boardLow + 1, inkC, true)
  if (snow) for (let x = x0; x <= x1; x++) put(x, crownAt(x) - 1, 0xf0f4f8)
  // Flags flying from poles either side of the marquee.
  for (const [px, dir, flag] of [[x0 - U(2), -1, 0x2a5ac8], [x1 + U(2), 1, 0xf4f4f0]] as const)
    for (let k = 0; k < U(12); k++) {
      const x = px + dir * Math.round(k * 0.55)
      const y = Math.round(h * 0.62) - k
      put(x, y, 0xb8bcc4)
      if (k > U(6)) for (let d = 1; d <= U(3); d++) put(x, y + d, flag)
    }

  // The sidewalk and Clark Street.
  for (let y = street; y < h; y++) for (let x = 0; x < w; x++) put(x, y, snow && y === street ? 0xe8eef4 : y < street + U(2) ? 0x8a8e94 : 0x3a3a40)

  // Fans on the sidewalk in season, a few passersby out of it.
  const fanColors = [0x1e4aa8, 0xc8282a, 0xf4f4f0, 0x1e4aa8, 0x2a2a2e]
  const fans: Marquee['fans'] = []
  const count = isGame ? Math.round(w / U(5)) : Math.round(w / U(30))
  for (let k = 0; k < count; k++) fans.push({ x: rand() * w, y: street + U(1), c: fanColors[Math.floor(rand() * fanColors.length)]!, phase: rand() * 6 })

  const skyWx = makeSkyWeather(cond, base, sky, w, 0, w, 0, roof - U(1), S, isNight, rng(41 + w))
  return {
    columns,
    rows,
    S,
    w,
    h,
    cond,
    base,
    sky,
    glowing,
    gates: { top: gateTop, bottom: street - 1 },
    led,
    fans,
    fall: cond.precip !== 'none' || cond.isBlowing ? makeFall(season, cond, 0, 0, w, h, S, isNight, rng(37 + w)) : undefined,
    skyWx,
    isNight,
    hasTitle: msg !== undefined,
    flash: 0,
    tick: 0,
  }
}

/** Moves the card on a frame: the fans walking past, the weather and any lightning. */
export const stepMarquee = (m: Marquee, rand: () => number = Math.random) => {
  m.tick++
  stepSkyWeather(m.skyWx)
  if (m.fall) stepFall(m.fall, m.tick, windPush(m.cond.wind), rand)
  for (const f of m.fans) f.x = (f.x + 0.15 * m.S * (f.phase > 3 ? 1 : -1) + m.w) % m.w
  if (m.flash > 0) m.flash--
  else if (m.cond.lightning !== 'none' && rand() < (m.cond.lightning === 'near' ? 0.02 : 0.008)) m.flash = m.cond.lightning === 'near' ? 4 : 2
}

/** Paints the marquee's pixels for this frame over its base layer. */
export const paintMarquee = (m: Marquee): Uint32Array => {
  const { w, h } = m
  const px = m.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  paintSkyWeather(px, w, m.skyWx, m.sky, m.tick, m.isNight)
  // The message board shimmers, a few of its lights dimming in turn.
  for (const i of m.led) if ((Math.imul(i + 1, 2654435761) + (m.tick >> 2)) % 13 === 0) px[i] = 0xc8842a
  // Fans: a head over a shirt, walking.
  const k = Math.max(1, Math.round(h / 40))
  for (const f of m.fans) {
    const x = Math.round(f.x)
    const y = Math.round(f.y)
    for (let d = 0; d < k; d++) {
      if (isIn(x + d, y - 3 * k)) px[(y - 3 * k) * w + x + d] = mixColor(0xe8b890, 0x0a0e22, m.isNight ? 0.5 : 0)
      for (let yy = 1; yy <= 2 * k; yy++) if (isIn(x + d, y - 3 * k + yy)) px[(y - 3 * k + yy) * w + x + d] = mixColor(f.c, 0x0a0e22, m.isNight ? 0.5 : 0)
    }
  }
  if (m.cond.precip === 'freezing') paintGlaze(px, m.tick, i => !m.sky[i] && !m.glowing[i], m.isNight)
  if (m.fall) paintFall(px, w, m.fall, m.cond, windPush(m.cond.wind), isIn)
  if (m.flash > 0) for (let i = 0; i < px.length; i++) px[i] = mix(px[i]!, 0xe8ecff, m.sky[i] ? (m.flash >= 3 ? 0.4 : 0.18) : 0.06)
  return px
}

/** The marquee's pixels as the terminal's cells. */
export const marqueeCells = (m: Marquee, px: Uint32Array) => toCellsFine(m.columns, m.rows, px)
