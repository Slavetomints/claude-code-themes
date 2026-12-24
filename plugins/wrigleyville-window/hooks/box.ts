// The view from a box at Wrigley Field: through the suite's wide window, over a counter with
// a hot dog, a scorecard and a drink, the field below. The diamond and the players, the
// outfield grass, the ivy on the outfield wall turning with the seasons, the bleachers and the
// old green scoreboard over center field, and the rooftop bleachers across Waveland beyond.
// From April to September a game is on (a full house, lights on at night, a tarp in a rain
// delay); the rest of the year the park is empty, under snow in winter.

import { CLEAR, mixColor, windPush } from './shared/conditions'
import type { Conditions } from './shared/conditions'
import { mix, rng, SCALE, toCellsFine } from './shared/pixels'
import { makeFall, paintFall, stepFall } from './shared/season'
import type { Fall, Season } from './shared/season'
import { isSnowy, makeSkyWeather, paintGlaze, paintSkyWeather, stepSkyWeather } from './shared/weather-fx'
import type { SkyWeather } from './shared/weather-fx'

/** Baseball season: April to September, by the park's own calendar. */
export const isGameSeason = (season: Season, month: number) =>
  season === 'summer' || (season === 'spring' && month >= 3 && month <= 5) || (season === 'autumn' && month === 8)

type Player = { x: number; y: number; jersey: number; cap: number; isBatter?: boolean }

/** The box at Wrigley Field: the field, the ivy, the scoreboard, the bleachers and the rooftops, and a game on in season. */
export type Box = {
  columns: number
  rows: number
  S: number
  w: number
  h: number
  cond: Conditions
  base: Uint32Array
  /** 1 on open sky: clouds and lightning go here. */
  sky: Uint8Array
  /** 1 on everything outside the glass. */
  outside: Uint8Array
  isGame: boolean
  isDelay: boolean
  isNight: boolean
  players: Player[]
  /** The pitcher's mound and home plate, for the pitch. */
  mound: { x: number; y: number }
  plate: { x: number; y: number }
  /** Fans in the stands and on the rooftops: they stand and sit. */
  fans: { i: number; c: number }[]
  /** The light banks, lit for a night game. */
  lights: number[]
  fall: Fall | undefined
  skyWx: SkyWeather
  flash: number
  tick: number
}

const hash = (a: number, b: number) => (Math.imul(a * 73856093 ^ b * 19349663, 2654435761) >>> 0) / 4294967296

/** The view from the box at a size, for the season and conditions, on the clock's date. */
export const makeBox = (columns: number, rows: number, season: Season, cond: Conditions = { ...CLEAR, phase: 'day' }, opts: { now?: () => number } = {}, S = SCALE): Box => {
  const w = columns * S
  const h = rows * 2 * S
  const u = h / 40
  const U = (n: number) => Math.max(1, Math.round(n * u))
  const base = new Uint32Array(w * h)
  const sky = new Uint8Array(w * h)
  const outside = new Uint8Array(w * h)
  const at = (x: number, y: number) => y * w + x
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  const month = new Date((opts.now ?? Date.now)()).getMonth()
  const phase = cond.phase
  const isNight = phase === 'night'
  const isGame = isGameSeason(season, month)
  // Anything falling stops play, rain or ice or snow, and so does a storm overhead.
  const isDelay = isGame && (cond.precip !== 'none' || cond.lightning === 'near')
  // Night darkens everything outside, less so under the lights of a night game.
  const dark = isNight ? (isGame ? 0.3 : 0.55) : phase === 'day' ? 0 : 0.2
  const shade = (c: number, t = dark) => mixColor(c, 0x0a0e22, t)
  const put = (x: number, y: number, c: number) => {
    x = Math.round(x)
    y = Math.round(y)
    if (!isIn(x, y)) return
    base[at(x, y)] = c
    sky[at(x, y)] = 0
    outside[at(x, y)] = 1
  }

  // The sky, down to the bleachers.
  const skies: Record<string, readonly [number, number]> = { day: [0x6a9ed8, 0xd8e6f2], dawn: [0x5a6aa8, 0xffb89a], dusk: [0x3a3a7a, 0xff9a6a], night: [0x060a1a, 0x1e2a50] }
  const [top, low] = skies[phase]!
  const overcast = cond.cloud === 'overcast' ? 0.6 : 0
  const gray = isNight ? 0x16181e : 0xa8aeb8
  const skyLow = U(13)
  for (let y = 0; y < skyLow; y++) {
    const c = mixColor(mix(top, low, y / skyLow), gray, overcast)
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = c
      sky[at(x, y)] = 1
      outside[at(x, y)] = 1
    }
  }
  const rand = rng(31 + w)
  if (isNight && cond.cloud !== 'overcast') for (let k = 0; k < w / 8; k++) base[at(Math.floor(rand() * w), Math.floor(rand() * U(4)))] = mix(top, 0xe8ecff, 0.6)
  const cx = Math.round(w / 2)

  // Lakeview's high-rises beyond the neighborhood, hazy with distance, windows lit at night.
  const haze = (c: number) => shade(mix(c, low, 0.35))
  for (const [fx, fw, ft] of [[0.12, 5, 4], [0.19, 4, 6], [0.4, 4, 3], [0.46, 6, 2], [0.53, 4, 5], [0.79, 5, 1], [0.86, 6, 3], [0.93, 4, 5]] as const) {
    const x0 = Math.round(w * fx)
    const tw = U(fw)
    const tc = rand() < 0.5 ? 0xb8b0a0 : 0x8a8e96
    for (let y = U(ft); y < skyLow; y++) for (let x = x0; x < x0 + tw; x++) put(x, y, (x - x0) % 2 === 1 && (y - U(ft)) % 2 === 1 ? (isNight && hash(x, y) < 0.4 ? 0xe8d8a0 : haze(mix(tc, 0x000000, 0.15))) : haze(tc))
  }

  const fans: Box['fans'] = []
  // A Cubs crowd: mostly blue, a lot of white, some red.
  const fanColors = [0x1e4aa8, 0x2a5ac8, 0xe8e8e4, 0x1e4aa8, 0xc8282a, 0xd8d8d0, 0x1a3a88, 0xc89a7a]
  const seat = (x: number, y: number, c: number) => {
    if (isGame && hash(x, y) < 0.8) {
      const fc = shade(fanColors[Math.floor(hash(y, x) * fanColors.length)]!, dark * 0.7)
      put(x, y, fc)
      fans.push({ i: at(x, y), c: fc })
    } else put(x, y, shade(c))
  }

  // Across Waveland and Sheffield: brick three-flats, stands stepped up on their roofs, a red
  // sign on one.
  const brick = [0x8a4a32, 0x9a5a3a, 0x6a3a2a, 0xb89878, 0x7a5a48]
  const bleachTop = (x: number) => U(11) - Math.round(U(1.5) * (1 - ((x - cx) / (w / 2)) ** 2))
  for (let x = 0; x < w; ) {
    const bw = U(9 + Math.floor(rand() * 7))
    const bTop = U(7) + Math.round(rand() * U(2))
    const c = brick[Math.floor(rand() * brick.length)]!
    for (let y = bTop; y < U(12); y++) for (let xx = x; xx < x + bw; xx++) put(xx, y, shade((xx + y) % 3 === 0 && y > bTop + 1 ? mix(c, isNight ? 0xe8d8a0 : 0x2a2a2e, isNight ? 0.6 : 0.35) : c))
    if (rand() < 0.7) for (let step = 0; step < 3; step++) for (let xx = x + U(1) + step; xx < x + bw - U(1); xx++) seat(xx, bTop - 1 - step, 0x5a6e60)
    if (rand() < 0.15) for (let y = bTop - U(3); y < bTop - U(1); y++) for (let xx = x + U(2); xx < x + bw - U(2); xx++) put(xx, y, shade(y === bTop - U(3) || (xx + y) % 3 ? 0xc8282a : 0xf4f4f0))
    if (snowyNow(season, cond)) for (let xx = x; xx < x + bw; xx++) put(xx, bTop, shade(0xf4f8fc, dark * 0.6))
    x += bw
  }

  // The bleachers round the outfield, the dark green batter's eye in center, and the old
  // scoreboard on top: dark green, rows of white numbers, a clock, pennants flying above.
  // The wall's top, snapped to whole terminal cells (each 2S tall, in two S-tall halves) so the
  // ribbon board, the ivy and the warning track each get cells of their own instead of being
  // mashed together in one.
  const cellH = 2 * S
  const wallY = (x: number) => Math.round((U(16) - U(2.5) * (1 - ((x - cx) / (w / 2)) ** 2)) / cellH) * cellH
  const ivyH = Math.max(1, Math.round(U(4) / cellH)) * cellH
  /** Where the grass starts below the wall: under the ivy and a half-cell of warning track. */
  const fieldTop = (x: number) => wallY(x) + ivyH + S
  const sw = Math.max(U(12), Math.round(w * 0.085))
  for (let x = 0; x < w; x++)
    for (let y = bleachTop(x); y < wallY(x); y++) {
      if (Math.abs(x - cx) <= Math.round(sw * 0.8)) put(x, y, shade(0x1e3a2a))
      else seat(x, y, (y % 2) ? 0x2e5a3e : 0x3a6a48)
    }
  // The scoreboard on its green stilts: NATIONAL on the left, the umpires and the batter in
  // the middle, AMERICAN on the right, white numbers on dark green, the clock on top, and the
  // flag pole with its yardarm of pennants above.
  const sTop = U(3)
  const sLow = bleachTop(cx) - U(1)
  for (let x = cx - Math.round(sw * 0.7); x <= cx + Math.round(sw * 0.7); x += Math.round(sw * 0.7)) for (let y = sLow; y < bleachTop(cx) + U(1); y++) put(x, y, shade(0x1e3a2a))
  for (let y = sTop; y < sLow; y++)
    for (let x = cx - sw; x <= cx + sw; x++) {
      const lx = x - (cx - sw)
      const edge = x === cx - sw || x === cx + sw || y === sTop || y === sLow - 1
      const divider = Math.abs(x - (cx - Math.round(sw / 3))) < 1 || Math.abs(x - (cx + Math.round(sw / 3))) < 1
      const header = y === sTop + 1
      const tile = !edge && !divider && (header ? lx % 2 === 0 : lx % 3 === 1 && (y - sTop) % 2 === 1)
      put(x, y, tile ? (isNight ? 0xe8e8e0 : shade(0xe8e8e0)) : shade(edge || divider ? 0x2a5a3a : 0x1e4a32))
    }
  const clockR = Math.max(1, U(1.2))
  for (let y = -clockR; y <= clockR; y++) for (let x = -clockR; x <= clockR; x++) if (x * x + y * y <= clockR * clockR) put(cx + x, sTop - clockR + y, shade(x * x + y * y >= (clockR - 0.5) ** 2 ? 0x1e4a32 : 0xf4f4f0))
  for (let y = 0; y < sTop - 2 * clockR; y++) put(cx, y, shade(0xb8bcc4))
  for (let x = cx - Math.round(sw * 0.35); x <= cx + Math.round(sw * 0.35); x++) put(x, U(1), shade(0xb8bcc4))
  const pennants = [0x1e4aa8, 0xc8282a, 0xe8b830, 0x1a1a3a, 0xf4f4f0, 0x8a1a2a]
  for (const side of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const fx = cx + side * Math.round(sw * (0.18 + k * 0.08))
      for (let r = 0; r < Math.max(2, U(2.5)); r++) put(fx, U(1) + 1 + r, shade(pennants[(k * 2 + r + (side > 0 ? 3 : 0)) % pennants.length]!))
    }
  put(cx + 1, 0, shade(0xc8282a))
  put(cx + 2, 0, shade(0x1e4aa8))

  // The video boards over the left- and right-field bleachers, lit with the game at night.
  for (const [fx, bw] of [[0.13, 0.07], [0.87, 0.045]] as const) {
    const vx = Math.round(w * fx)
    const vw = Math.max(U(6), Math.round(w * bw))
    const vTop = U(3)
    const vLow = bleachTop(vx) - U(0.5)
    for (let y = vTop; y < vLow; y++)
      for (let x = vx - vw; x <= vx + vw; x++) {
        const frame = x === vx - vw || x === vx + vw || y === vTop || y === vLow - 1
        const picture = (Math.floor((x - vx) / U(2)) + Math.floor(y / U(1.5))) % 3
        const c = frame ? 0x1e3a2a : !isGame ? 0x14161a : picture === 0 ? 0x1e4aa8 : picture === 1 ? 0x2a6ad8 : 0xe8e8e4
        put(x, y, frame || !isNight ? shade(c) : c)
      }
    for (let y = vLow; y < bleachTop(vx) + U(1); y++) put(vx, y, shade(0x1e3a2a))
  }

  // The outfield wall and its ivy, curving out to center: light green in spring, deep green in
  // summer, red in autumn, bare brown vines over the brick in winter. A dirt warning track.
  // Leaves in shadow, leaves, leaves catching the light, and a little of the brick showing.
  const IVY: Record<Season, readonly number[]> = {
    spring: [0x3a6a2a, 0x5a9a42, 0x9ad06a, 0x7a4a32],
    summer: [0x143416, 0x2e6a2a, 0x6ab04a, 0x1e4a1e],
    autumn: [0x6a1e14, 0xa8402a, 0xe07a3a, 0x7a2a1a],
    winter: [0x5a3a2a, 0x8a4a32, 0x9a7a5a, 0x6a5040],
  }
  const snow = snowyNow(season, cond)
  const counterTop = h - U(4)
  // The ribbon along the front of the bleachers: dark green, white lettering, a white panel in
  // center; then the ivy below it.
  for (let x = 0; x < w; x++) {
    const y0 = wallY(x)
    const center = Math.abs(x - cx) < Math.round(sw * 0.7)
    // The ribbon board fills the cell above the wall: dark green, a row of white lettering.
    for (let y = y0 - cellH; y < y0; y++) put(x, y, shade(y >= y0 - S && (center || (x % U(9) < U(5) && x % 2 === 0)) ? 0xe8ece4 : 0x0e2418))
    // The ivy: its own cells, two greens only (leaves in shade, leaves in the light), so the
    // terminal draws it as leaves rather than a smear.
    for (let y = y0; y < y0 + ivyH; y++) put(x, y, shade(IVY[season][hash(x * 3 + (y >> 1), y * 7) < 0.55 ? 1 : 2]!))
    // The warning track: the top half of the next cell, all tan.
    for (let y = y0 + ivyH; y < y0 + ivyH + S; y++) put(x, y, shade(snow ? 0xe4eaf2 : 0xc8925a))
  }
  for (const fx of [Math.round(w * 0.04), Math.round(w * 0.96)]) for (let y = bleachTop(fx) - U(4); y < wallY(fx) + ivyH; y++) put(fx, y, shade(0xf0c830))

  // The field: grass mown in a diagonal check, or snow; out of season, dormant and pale.
  const grassA = snow ? 0xf0f4f8 : isGame ? 0x48a83e : 0x8a9a5a
  const grassB = snow ? 0xe4eaf2 : isGame ? 0x5cba4a : 0x7a8a50
  for (let x = 0; x < w; x++)
    for (let y = fieldTop(x); y < counterTop; y++) {
      const check = Math.floor((x + 3 * y) / U(8)) % 2 === 0
      put(x, y, shade(check ? grassA : grassB))
    }

  // The infield, in field coordinates: `a` across (first base at 1, third at -1) and `b` out
  // from the plate (second base at 1), squashed by the angle we look down at it from.
  const plate = { x: cx, y: counterTop - U(3) }
  const second = { x: cx, y: U(23) }
  const halfW = Math.min(Math.round(w * 0.19), U(32))
  const side = Math.round((plate.y + second.y) / 2)
  const mound = { x: cx, y: side }
  const dirt = 0xc0885a
  const toField = (x: number, y: number) => ({ a: (x - cx) / halfW, b: (plate.y - y) / Math.max(1, plate.y - second.y) })
  if (!snow) {
    for (let y = second.y - U(4); y < counterTop; y++)
      for (let x = 0; x < w; x++) {
        const { a, b } = toField(x, y)
        // The skin: a broad arc of dirt behind the bases, from first round past second to third.
        const skin = (a / 1.22) ** 2 + ((b - 0.52) / 0.68) ** 2 <= 1 && b > 0.3
        const grass = Math.abs(a) + 2 * Math.abs(b - 0.5) <= 0.84
        const moundHere = a * a + ((b - 0.5) * 3) ** 2 <= 0.012
        const home = a * a + (b * 3.2) ** 2 <= 0.05
        if (moundHere || home || (skin && !grass)) put(x, y, shade(dirt))
      }
    // Dirt lanes along the lines from the plate to first and to third.
    for (let x = cx - halfW; x <= cx + halfW; x++) {
      const y = Math.round(plate.y - (Math.abs(x - cx) / (2 * halfW)) * (plate.y - second.y))
      for (let d = 0; d <= U(1); d++) put(x, y - d, shade(dirt))
    }
    // The foul lines out from the plate through first and third, the bases, the plate.
    for (let x = 0; x < w; x++) {
      const y = Math.round(plate.y - (Math.abs(x - cx) / (2 * halfW)) * (plate.y - second.y))
      if (y >= fieldTop(x) + S) put(x, y, shade(0xf4f4f0, dark * 0.6))
    }
    for (const [bx, by] of [[cx + halfW, side], [cx, second.y], [cx - halfW, side]] as const)
      for (let d = 0; d < U(1.5); d++) put(bx + d - 1, by, 0xf4f4f0)
    for (let d = -U(1); d <= U(1); d++) put(plate.x + d, plate.y, 0xf4f4f0)
  }

  // The crowd down the lines, in the stands either side of us.
  const standTop = U(22)
  for (let y = standTop; y < counterTop; y++) {
    const reach = Math.round(((y - standTop) / Math.max(1, counterTop - standTop)) * w * 0.11)
    for (let x = 0; x < reach; x++) seat(x, y, 0x2e5a3e)
    for (let x = w - reach; x < w; x++) seat(x, y, 0x2e5a3e)
    put(reach, y, shade(0x1e4a32))
    put(w - 1 - reach, y, shade(0x1e4a32))
  }

  // A tarp over the infield in a rain delay.
  if (isDelay)
    for (let y = second.y - U(4); y < counterTop; y++)
      for (let x = 0; x < w; x++) {
        const { a, b } = toField(x, y)
        if ((a / 1.3) ** 2 + ((b - 0.55) / 0.75) ** 2 <= 1 && b > 0.05) put(x, y, shade((x + y) % 7 === 0 ? 0x7a8aa8 : 0x9aaac4))
      }

  // The players, for a game: the Cubs in the field in home whites and blue caps, a batter in
  // road grays at the plate, the catcher and the umpire behind it.
  const players: Player[] = []
  const onField = (a: number, b: number) => ({ x: Math.round(cx + a * halfW), y: Math.round(plate.y - b * (plate.y - second.y)) })
  if (isGame && !isDelay) {
    const white = 0xf4f4f0
    const blue = 0x1e4aa8
    const spots: [number, number][] = [[0, 0.55], [0.9, 0.62], [0.42, 1.02], [-0.42, 1.02], [-0.9, 0.62], [-1.5, 1.7], [0, 2.05], [1.5, 1.7]]
    for (const [a, b] of spots) {
      const p = onField(a, b)
      if (p.y > fieldTop(p.x) + U(2)) players.push({ ...p, jersey: white, cap: blue })
    }
    players.push({ x: plate.x - U(2), y: plate.y, jersey: 0x9a9ea6, cap: 0xc8282a, isBatter: true })
    players.push({ x: plate.x, y: plate.y + U(1), jersey: white, cap: blue })
    players.push({ x: plate.x + U(1), y: plate.y + U(1.5), jersey: 0x1a1a1e, cap: 0x1a1a1e })
  }

  // The light banks on the roof, out at the edges of the view, lit for a night game.
  const lights: number[] = []
  for (const lx of [Math.round(w * 0.06), Math.round(w * 0.94)]) {
    for (let y = 0; y < U(3); y++) for (let x = lx - U(4); x <= lx + U(4); x++) {
      const bulb = (x + y) % 2 === 0
      put(x, y, shade(bulb ? 0xd8dce2 : 0x5a5e66))
      if (bulb && isIn(x, y)) lights.push(at(x, y))
    }
  }

  // The box itself: a wide window, posts between its panes, a wood counter along the bottom
  // with a hot dog, a scorecard and a drink on it.
  const glassTop = 0
  // The underside of the deck above us, a beam across the top, and the green steel columns
  // that hold it up.
  const steel = isNight ? 0x10201a : 0x1e3a2a
  for (let y = glassTop; y < glassTop + U(1.5); y++) for (let x = 0; x < w; x++) if (isIn(x, y)) { base[at(x, y)] = y === glassTop + U(1.5) - 1 ? mix(steel, 0x000000, 0.3) : 0x16181c; outside[at(x, y)] = 0; sky[at(x, y)] = 0 }
  for (const x of [Math.round(w * 0.24), Math.round(w * 0.76)])
    for (let y = glassTop; y < counterTop; y++) for (let k = 0; k < S + 1; k++) if (isIn(x + k, y)) { base[at(x + k, y)] = k === 0 ? mix(steel, 0xffffff, 0.12) : steel; outside[at(x + k, y)] = 0; sky[at(x + k, y)] = 0 }
  const wood = isNight ? 0x4a3020 : 0x7a5032
  for (let y = counterTop; y < h; y++)
    for (let x = 0; x < w; x++) {
      base[at(x, y)] = y === counterTop ? mix(wood, 0xffffff, 0.2) : (x + y * 3) % 17 === 0 ? mix(wood, 0x000000, 0.2) : wood
      outside[at(x, y)] = 0
      sky[at(x, y)] = 0
    }
  const set = (x: number, y: number, c: number) => {
    if (isIn(x, y)) {
      base[at(x, y)] = c
      outside[at(x, y)] = 0
    }
  }
  const lamp = isNight ? 0.25 : 0
  const item = (c: number) => mixColor(c, 0x1a1020, lamp)
  // Up close on the counter, big in the foreground. A Chicago dog: a poppy-seed bun, the
  // sausage, a zigzag of yellow mustard, bright green relish, tomato and a pickle spear.
  const hx = Math.round(w * 0.16)
  const dogW = U(24)
  const bunH = U(3)
  for (let x = 0; x < dogW; x++) {
    const t = x / (dogW - 1)
    const round = t < 0.06 || t > 0.94
    for (let y = 1; y <= bunH; y++) {
      if (round && y === bunH) continue
      const seed = (x * 7 + y * 13) % 11 === 0
      set(hx + x, counterTop - y, item(seed ? 0x4a3a2a : y === 1 ? 0xb8803e : 0xdca866))
    }
    if (round) continue
    const top = counterTop - bunH
    set(hx + x, top - 1, item(0xa04428))
    set(hx + x, top - 2, item(0xb8502e))
    // Toppings along the top.
    const k = x % 6
    if (k === 0 || k === 3) set(hx + x, top - 2, item(0xf0c830))
    if (k === 1 || k === 2) set(hx + x, top - 3, item(0xf0c830))
    if (x % 5 === 2) set(hx + x, top - 3, item(0x3ad04a))
    if (x % 9 === 4) { set(hx + x, top - 3, item(0xd83a2a)); set(hx + x + 1, top - 3, item(0xd83a2a)) }
  }
  for (let x = U(3); x < dogW - U(3); x++) set(hx + x, counterTop - bunH - U(3) - 1, item(x === U(3) || x === dogW - U(3) - 1 ? 0x3a6a2a : 0x5a9a3a))

  // The scorecard, filled in: a blue header, a ruled grid with marks in it, a pencil across.
  const sx = Math.round(w * 0.6)
  const cardW = U(20)
  const cardH = U(6)
  for (let x = 0; x < cardW; x++)
    for (let y = 1; y <= cardH; y++) {
      const header = y >= cardH - U(1)
      const rule = x % U(3) === 0 || y % U(2) === 0
      const mark = !header && !rule && (x * 5 + y * 3) % 7 === 0
      set(sx + x, counterTop - y, item(header ? 0x1e4aa8 : mark ? 0x2a2a2a : rule ? 0x9aa0b4 : 0xf6f2e6))
    }
  for (let x = 0; x < U(14); x++) {
    const y = counterTop - cardH - 1 + Math.round(x / U(7))
    set(sx + U(4) + x, y, item(x === 0 ? 0x2a2a2a : x < U(1.5) ? 0xd8b890 : x >= U(14) - U(1.5) ? 0xe89a9a : 0xe8c040))
  }

  // A drink: a tall cup in Cubs blue and red stripes, a white lid and a straw.
  const dx = Math.round(w * 0.82)
  const cupW = U(8)
  const cupH = U(13)
  for (let y = 1; y <= cupH; y++) {
    const inset = Math.round((y / cupH) * U(1))
    for (let x = inset; x < cupW - inset; x++) {
      const lid = y > cupH - U(1.5)
      const band = Math.floor(y / U(2.5)) % 3
      const edge = x === inset || x === cupW - inset - 1
      set(dx + x, counterTop - y, item(lid ? (y === cupH ? 0xd8d8d0 : 0xf4f4f0) : edge ? 0x14306a : band === 0 ? 0x1e4aa8 : band === 1 ? 0xf4f4f0 : 0xc8282a))
    }
  }
  for (let y = cupH + 1; y <= cupH + U(4); y++) set(dx + cupW - U(2.5) + Math.round((y - cupH) / U(2)), counterTop - y, item(0xf4f4f0))

  // Only fans still in view: the scoreboard, the video boards and the columns cover some.
  const seen = fans.filter(f => base[f.i] === f.c)

  return {
    columns,
    rows,
    S,
    w,
    h,
    cond,
    base,
    sky,
    outside,
    isGame,
    isDelay,
    isNight,
    players,
    mound,
    plate,
    fans: seen,
    lights,
    fall: cond.precip !== 'none' || cond.isBlowing ? makeFall(season, cond, 0, 0, w, counterTop, S, isNight, rng(37 + w)) : undefined,
    // The sky's weather over the open stretch between the video boards, so a distant storm's
    // thunderhead stands clear of them.
    skyWx: makeSkyWeather(cond, base, sky, w, Math.round(w * 0.2), Math.round(w * 0.87), 0, skyLow, S, isNight, rng(41 + w)),
    flash: 0,
    tick: 0,
  }
}

/** Snow on the ground: in winter, or when it has snowed. */
const snowyNow = (season: Season, cond: Conditions) => season === 'winter' || isSnowy(cond)

/** Moves the box on a frame: the sky's weather, what falls and any lightning. */
export const stepBox = (b: Box, rand: () => number = Math.random) => {
  b.tick++
  stepSkyWeather(b.skyWx)
  if (b.fall) stepFall(b.fall, b.tick, windPush(b.cond.wind), rand)
  if (b.flash > 0) b.flash--
  else if (b.cond.lightning !== 'none' && rand() < (b.cond.lightning === 'near' ? 0.02 : 0.008)) b.flash = b.cond.lightning === 'near' ? 4 : 2
}

/** Paints the box's pixels for this frame over its base layer. */
export const paintBox = (b: Box): Uint32Array => {
  const { w, h } = b
  const px = b.base.slice()
  const isIn = (x: number, y: number) => x >= 0 && x < w && y >= 0 && y < h
  paintSkyWeather(px, w, b.skyWx, b.sky, b.tick, b.isNight)

  // The crowd stands and sits: some fans flicker to their feet now and then.
  for (const f of b.fans) {
    const up = (Math.imul(f.i + 1, 2654435761) + (b.tick >> 3)) % 9 === 0
    px[f.i] = up ? mix(f.c, 0xffffff, 0.25) : f.c
  }
  // A night game: the banks blaze.
  if (b.isNight && b.isGame) for (const i of b.lights) px[i] = 0xfff8e0

  // The players: a cap over a jersey, and a pitch now and then: the ball from the mound to
  // the plate, the batter's swing.
  const u = h / 40
  const k = Math.max(1, Math.round(u))
  for (const p of b.players) {
    for (let d = 0; d < k + 1; d++) {
      if (isIn(p.x + d, p.y - 2 * k)) px[(p.y - 2 * k) * w + p.x + d] = p.cap
      for (let y = 1; y <= k; y++) if (isIn(p.x + d, p.y - 2 * k + y)) px[(p.y - 2 * k + y) * w + p.x + d] = p.jersey
    }
  }
  if (b.players.length) {
    const cycle = b.tick % 48
    if (cycle < 8) {
      const t = cycle / 8
      const x = Math.round(b.mound.x + (b.plate.x - b.mound.x) * t)
      const y = Math.round(b.mound.y - 2 * k + (b.plate.y - b.mound.y) * t)
      if (isIn(x, y)) px[y * w + x] = 0xffffff
    }
    const batter = b.players.find(p => p.isBatter)
    if (batter && cycle >= 7 && cycle < 10) for (let d = 1; d <= 2 * k; d++) if (isIn(batter.x + d, batter.y - k - 1)) px[(batter.y - k - 1) * w + batter.x + d] = 0xc8a878
  }

  if (b.cond.precip === 'freezing') paintGlaze(px, b.tick, i => b.outside[i] === 1 && !b.sky[i], b.isNight)
  if (b.fall) paintFall(px, w, b.fall, b.cond, windPush(b.cond.wind), (x, y) => isIn(x, y) && b.outside[y * w + x] === 1)
  if (b.flash > 0) for (let i = 0; i < px.length; i++) if (b.outside[i]) px[i] = mix(px[i]!, 0xe8ecff, b.flash >= 3 ? 0.3 : 0.12)
  return px
}

/** The box's pixels as the terminal's cells. */
export const boxCells = (b: Box, px: Uint32Array) => toCellsFine(b.columns, b.rows, px)
