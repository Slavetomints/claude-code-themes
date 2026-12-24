// Holidays: the calendar, and the pieces the holiday themes share: fireworks, bats, Santa's
// sleigh, drifting hearts, strings of lights, jack-o'-lanterns, Christmas trees and Easter eggs.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.


import { mix } from './pixels'

/** The holidays a scene can dress up for. */
export type Holiday = 'new-year' | 'valentines' | 'st-patricks' | 'easter' | 'independence-day' | 'halloween' | 'christmas' | 'christmas-eve'

/** Every holiday, in calendar order. */
export const HOLIDAYS: readonly Holiday[] = ['new-year', 'valentines', 'st-patricks', 'easter', 'independence-day', 'halloween', 'christmas', 'christmas-eve']

/** Easter Sunday in a year (the Gregorian computus): its month (0 is January) and day. */
export const easterOf = (y: number) => {
  const a = y % 19
  const b = Math.floor(y / 100)
  const c = y % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return { month: Math.floor(n / 31) - 1, day: (n % 31) + 1 }
}

/**
 * The holiday on the calendar at `ms`, on a clock `offset` minutes east of UTC. New Year's
 * runs from noon on the 31st to noon on the 1st, Halloween the week up to the 31st, Christmas
 * all of December up to Boxing Day. The Fourth of July only where `country` is the US.
 */
export const holidayAt = (ms: number, offset: number, country?: string): Holiday | undefined => {
  const d = new Date(ms + offset * 60_000)
  const m = d.getUTCMonth()
  const day = d.getUTCDate()
  const hour = d.getUTCHours()
  if ((m === 11 && day === 31 && hour >= 12) || (m === 0 && day === 1 && hour < 12)) return 'new-year'
  if (m === 1 && day === 14) return 'valentines'
  if (m === 2 && day === 17) return 'st-patricks'
  const easter = easterOf(d.getUTCFullYear())
  if (m === easter.month && day === easter.day) return 'easter'
  if (m === 6 && day === 4 && country === 'US') return 'independence-day'
  if (m === 9 && day >= 25) return 'halloween'
  if (m === 11 && day === 24) return 'christmas-eve'
  if (m === 11 && day <= 26) return 'christmas'
  return undefined
}

/** For the `holiday` option: `off`, a holiday by name to preview it, or the calendar's. */
export const resolveHoliday = (option: unknown, ms: number, offset: number, country?: string): Holiday | undefined => {
  if (option === 'off') return undefined
  if (typeof option === 'string' && (HOLIDAYS as readonly string[]).includes(option)) return option as Holiday
  return holidayAt(ms, offset, country)
}

/** Whether the holiday is Christmas Eve or Christmas Day. */
export const isChristmas = (h: Holiday | undefined) => h === 'christmas' || h === 'christmas-eve'

/** Each holiday's colors, for its lights and its fireworks. */
export const LIGHTS: Record<Holiday, readonly number[]> = {
  'new-year': [0xffd86a, 0xf4f4ff, 0xff9ad8, 0x8ad8ff],
  valentines: [0xff3a5a, 0xff8ab0, 0xfff0f4],
  'st-patricks': [0x3ad86a, 0x9af08a, 0xffd86a],
  easter: [0xffb8d8, 0xb8e0ff, 0xfff0a0, 0xc8f0b8],
  'independence-day': [0xff3a3a, 0xf8f8ff, 0x4a7aff],
  halloween: [0xff8a1a, 0xa04aff],
  christmas: [0xff3a3a, 0x3ad86a, 0xffd86a, 0x4a8aff],
  'christmas-eve': [0xff3a3a, 0x3ad86a, 0xffd86a, 0x4a8aff],
}

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: number; isRocket: boolean; burstAt: number }
type Bat = { x: number; y: number; phase: number; speed: number }
type Heart = { x: number; y: number; vy: number; phase: number }

/** What a holiday puts in the sky: fireworks, bats, the sleigh, hearts. */
export type HolidayFx = {
  holiday: Holiday | undefined
  w: number
  h: number
  /** The lowest sky row fireworks burst above. */
  horizon: number
  S: number
  isNight: boolean
  /** How often a new rocket launches each step, 0 to 1. A scene lowers it to thin fireworks out. */
  rate: number
  sparks: Spark[]
  bats: Bat[]
  hearts: Heart[]
  /** Santa's sleigh: where it is across the sky, or undefined between crossings. */
  sleighX: number | undefined
  sleighY: number
  tick: number
}

/** What the holiday puts in the sky above the horizon row: fireworks, bats, the sleigh or hearts. Undefined holiday, nothing. */
export const makeHolidayFx = (holiday: Holiday | undefined, w: number, h: number, horizon: number, S: number, isNight: boolean, rand: () => number = Math.random): HolidayFx => ({
  holiday,
  w,
  h,
  horizon,
  S,
  isNight,
  rate: 0.07,
  sparks: [],
  bats:
    holiday === 'halloween'
      ? Array.from({ length: Math.max(3, Math.round(w / (40 * S))) }, () => ({ x: rand() * w, y: 2 * S + rand() * horizon * 0.6, phase: rand() * 6, speed: (0.25 + rand() * 0.25) * S }))
      : [],
  hearts: holiday === 'valentines' ? Array.from({ length: Math.max(4, Math.round(w / (24 * S))) }, () => ({ x: rand() * w, y: rand() * h, vy: (0.08 + rand() * 0.1) * S, phase: rand() * 6 })) : [],
  sleighX: undefined,
  sleighY: horizon * 0.3,
  tick: 0,
})

/** Moves the holiday's sky on a frame: launches and bursts rockets, flies the bats and the sleigh. */
export const stepHolidayFx = (fx: HolidayFx, rand: () => number = Math.random) => {
  fx.tick++
  const { S } = fx
  if (fx.isNight && (fx.holiday === 'new-year' || fx.holiday === 'independence-day')) {
    // A rocket climbs from the horizon and bursts into a ring of sparks that fall and fade.
    if (rand() < fx.rate) {
      const colors = LIGHTS[fx.holiday]
      fx.sparks.push({ x: fx.w * (0.05 + rand() * 0.9), y: fx.horizon, vx: (rand() - 0.5) * 0.2, vy: -(0.9 + rand() * 0.5) * S, age: 0, life: 60, color: colors[Math.floor(rand() * colors.length)]!, isRocket: true, burstAt: fx.horizon * (0.15 + rand() * 0.45) })
    }
    const born: Spark[] = []
    for (const s of fx.sparks) {
      s.x += s.vx
      s.y += s.vy
      s.age++
      if (s.isRocket) {
        if (s.y <= s.burstAt) {
          s.age = s.life
          const n = 20 + Math.floor(rand() * 14)
          const speed = (0.6 + rand() * 0.5) * S
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2
            born.push({ x: s.x, y: s.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, age: 0, life: 14 + Math.floor(rand() * 8), color: rand() < 0.15 ? 0xfff8e0 : s.color, isRocket: false, burstAt: 0 })
          }
        }
      } else {
        s.vx *= 0.92
        s.vy = s.vy * 0.92 + 0.03 * S
      }
    }
    fx.sparks = fx.sparks.filter(s => s.age < s.life).concat(born)
  }
  for (const b of fx.bats) {
    b.x += b.speed
    b.y += Math.sin(fx.tick * 0.15 + b.phase) * 0.3
    if (b.x > fx.w + 4 * S) b.x = -4 * S
  }
  for (const heart of fx.hearts) {
    heart.y -= heart.vy
    heart.x += Math.sin(fx.tick * 0.05 + heart.phase) * 0.2
    if (heart.y < -3 * S) {
      heart.y = fx.h + 2
      heart.x = rand() * fx.w
    }
  }
  if (fx.holiday === 'christmas-eve' && fx.isNight) {
    if (fx.sleighX === undefined) {
      if (rand() < 0.01) {
        fx.sleighX = -30 * S
        fx.sleighY = fx.horizon * (0.15 + rand() * 0.35)
      }
    } else {
      fx.sleighX += 0.6 * S
      if (fx.sleighX > fx.w + 10 * S) fx.sleighX = undefined
    }
  }
}

/** Santa, his sleigh and three pairs of reindeer, facing right, as rows of pixels. */
export const SLEIGH = [
  '..............................r',
  '.....a....a.....a....a.....a.aa',
  '....aaaaa.aaaaa.aaaaa.aaaaa.aaa',
  '....a.a...a.a...a.a...a.a......',
  'ss......................',
  'sss.....................',
  '.sssss..................',
  'gggggg..................',
]

/**
 * Paints the holiday's sky: fireworks, bats, hearts and the sleigh, onto pixels `isOpen`
 * allows (sky, not the window frame or the title).
 */
export const paintHolidayFx = (px: Uint32Array, fx: HolidayFx, isOpen: (i: number) => boolean) => {
  const { w, S } = fx
  const h = px.length / w
  const put = (x: number, y: number, c: number, t: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (xi < 0 || xi >= w || yi < 0 || yi >= h) return
    const i = yi * w + xi
    if (isOpen(i)) px[i] = mix(px[i]!, c, t)
  }
  for (const s of fx.sparks) {
    if (s.isRocket) {
      for (let k = 0; k < 3; k++) put(s.x, s.y + k * S * 0.6, 0xffe8b0, 0.8 - k * 0.25)
      continue
    }
    const fade = 1 - s.age / s.life
    // A soft glow around the spark, then the spark itself, then its trailing streak.
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) put(s.x + dx, s.y + dy, s.color, fade * 0.4)
    put(s.x, s.y, mix(s.color, 0xffffff, fade * 0.5), Math.min(1, fade * 1.5))
    put(s.x - s.vx, s.y - s.vy, s.color, fade * 0.5)
    put(s.x - s.vx * 2, s.y - s.vy * 2, s.color, fade * 0.25)
  }
  for (const b of fx.bats) {
    const up = Math.floor(fx.tick / 3 + b.phase) % 2 === 0
    const c = fx.isNight ? 0x2a1a3a : 0x1a1020
    put(b.x, b.y, c, 1)
    put(b.x + 1, b.y, c, 1)
    for (const side of [-1, 1]) {
      const wx = side < 0 ? b.x - 1 : b.x + 2
      put(wx, b.y + (up ? -1 : 0), c, 1)
      put(wx + side, b.y + (up ? -2 : 1), c, 1)
    }
  }
  for (const heart of fx.hearts) {
    const c = Math.floor(heart.phase * 10) % 2 === 0 ? 0xff5a7a : 0xff9ab8
    for (const [dx, dy] of [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]] as const) put(heart.x + dx, heart.y + dy, c, 0.85)
  }
  if (fx.sleighX !== undefined) {
    const x0 = fx.sleighX
    const y0 = fx.sleighY
    const bob = Math.round(Math.sin(fx.tick * 0.3))
    SLEIGH.forEach((row, r) => {
      for (let k = 0; k < row.length; k++) {
        const ch = row[k]!
        if (ch === '.') continue
        // The reindeer pull from the front; the sleigh rides behind them.
        const isTeam = r < 4
        const x = isTeam ? x0 + k + 6 : x0 + k
        const y = y0 + r + (isTeam ? bob : 0)
        const c = ch === 'r' ? (Math.floor(fx.tick / 4) % 2 ? 0xff3030 : 0xff8080) : ch === 's' ? 0xc8282a : ch === 'g' ? 0xd8b04a : 0x2a2030
        put(x, y, c, 1)
      }
    })
    // A trail of gold glitter behind.
    for (let k = 1; k < 10; k++) if ((fx.tick + k) % 3 === 0) put(x0 - k * 2, y0 + 6 + Math.sin(k + fx.tick * 0.2), 0xffe8a0, 0.8 - k * 0.07)
  }
}

/**
 * A string of lights from (x0, y0) to (x1, y1), sagging `sag` pixels in the middle, a bulb
 * every `gap` pixels. Lit and twinkling at night, plain colored bulbs by day.
 */
export const paintLights = (px: Uint32Array, w: number, x0: number, y0: number, x1: number, y1: number, sag: number, gap: number, colors: readonly number[], tick: number, isNight: boolean) => {
  const h = px.length / w
  const n = Math.max(1, Math.round(Math.abs(x1 - x0)))
  const at = (t: number) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) })
  const set = (x: number, y: number, c: number, t: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (xi >= 0 && xi < w && yi >= 0 && yi < h) px[yi * w + xi] = mix(px[yi * w + xi]!, c, t)
  }
  for (let k = 0; k <= n; k++) {
    const p = at(k / n)
    set(p.x, p.y, 0x1a1a18, 0.7)
  }
  let bulb = 0
  for (let k = Math.floor(gap / 2); k <= n; k += gap) {
    const p = at(k / n)
    const c = colors[bulb % colors.length]!
    const isDim = isNight && (bulb * 7 + Math.floor(tick / 5)) % 9 === 0
    set(p.x, p.y + 1, c, isDim ? 0.5 : 1)
    if (isNight && !isDim) for (const [dx, dy] of [[-1, 1], [1, 1], [0, 2], [0, 0]] as const) set(p.x + dx, p.y + dy, c, 0.3)
    bulb++
  }
}

type Put = (x: number, y: number, c: number) => void

/** A pumpkin, `size` 1 (small) or 2 (big), its bottom at `bottom`: a jack-o'-lantern glowing after dark. */
export const paintPumpkin = (put: Put, cx: number, bottom: number, size: 1 | 2, isNight: boolean, tick: number) => {
  const body = size === 1 ? ['.ooo.', 'oOoOo', 'oOoOo', '.ooo.'] : ['..ooooo..', '.oOooOoo.', 'oOfoOofOo', 'oOooOooOo', 'oOfffffOo', '.oOooOoo.', '..ooooo..']
  const glow = isNight ? (Math.floor(tick / 3) % 4 === 0 ? 0xffe070 : 0xffb030) : 0x3a1a08
  const top = bottom - body.length + 1
  body.forEach((row, r) =>
    [...row].forEach((ch, k) => {
      if (ch === '.') return
      const x = cx - Math.floor(row.length / 2) + k
      put(x, top + r, ch === 'f' ? glow : ch === 'O' ? 0xd8661a : 0xf08a2a)
    }),
  )
  put(cx, top - 1, 0x4a6a2a)
  if (size === 2) put(cx + 1, top - 2, 0x4a6a2a)
}

/** A little Christmas tree: a pine with ornaments, lights and a star on top. */
export const paintXmasTree = (put: Put, cx: number, bottom: number, height: number, isNight: boolean, tick: number) => {
  for (let r = 0; r < height; r++) {
    const half = Math.floor((r / height) * height * 0.38) + (r > 0 ? 1 : 0)
    for (let dx = -half; dx <= half; dx++) {
      let c = dx > 0 ? 0x1e5a2e : 0x2a7a3a
      const k = (dx * 3 + r * 5) % 7
      if (k === 0 && r > 1) c = LIGHTS.christmas[(dx + r + (isNight ? Math.floor(tick / 6) : 0)) & 3]!
      put(cx + dx, bottom - height + 1 + r, c)
    }
  }
  put(cx, bottom + 1, 0x5a3a1a)
  put(cx, bottom - height, isNight && Math.floor(tick / 8) % 2 ? 0xfff8c0 : 0xffd84a)
}

/** An Easter egg, three wide and four tall, with a band of a second color. */
export const paintEgg = (put: Put, cx: number, bottom: number, color: number, band: number) => {
  for (const [dx, dy] of [[0, -3], [-1, -2], [0, -2], [1, -2], [-1, -1], [0, -1], [1, -1], [0, 0]] as const) put(cx + dx, bottom + dy, dy === -1 ? band : color)
}
/** The pastels Easter eggs are painted in. */
export const EGG_COLORS = [0xffb8d8, 0xb8e0ff, 0xfff0a0, 0xc8f0b8, 0xe0c0ff]
