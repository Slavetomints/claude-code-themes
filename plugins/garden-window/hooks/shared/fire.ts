// A fire: flames that rise and flicker from a bed of coals, sparks drifting up, and smoke.
// Wind leans it all downwind. Rain or snow makes it sputter and hiss steam; a downpour, a
// thunderstorm or a blizzard beats it down to smoldering coals. Used by the campfire and the
// Christmas fireplace.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { Conditions } from './conditions'
import { mix } from './pixels'

/** How a fire burns in the weather: roaring when it's dry, sputtering in rain or snow, smoldering in a downpour, hail or a storm. */
export type Mood = 'roaring' | 'sputtering' | 'smoldering'

/** The fire's mood for the conditions. */
export const moodOf = (c: Conditions): Mood => {
  const isDownpour = c.precip !== 'none' && c.intensity === 'heavy'
  if (isDownpour || c.lightning === 'near' || c.precip === 'hail' || (c.precip === 'snow' && c.wind === 'windy')) return 'smoldering'
  if (c.precip !== 'none') return 'sputtering'
  return 'roaring'
}

type Mote = { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number }

/** A campfire's state: its heat field, mood, lean, sparks, smoke and steam. */
export type Fire = {
  /** Its box, in pixels: flames rise from the bottom row. */
  w: number
  h: number
  heat: Uint8Array
  mood: Mood
  /** Downwind, -1 to 1. */
  lean: number
  /** How bright it burns this frame, about 0.6 to 1.2: the glow around it follows. */
  glow: number
  sparks: Mote[]
  smoke: Mote[]
  steam: Mote[]
  /** A sputter: the flames sag for a few frames. */
  sag: number
  isDay: boolean
  tick: number
}

const MAX = 36

/** A fire in a w by h pixel box, leaning with the wind, in the mood the weather puts it in. */
export const makeFire = (w: number, h: number, c: Conditions, isDay: boolean): Fire => {
  const wind = c.wind === 'windy' ? 0.8 : c.wind === 'breezy' ? 0.4 : 0.08
  return { w, h, heat: new Uint8Array(w * h), mood: moodOf(c), lean: wind, glow: 1, sparks: [], smoke: [], steam: [], sag: 0, isDay, tick: 0 }
}

/** Moves the fire on a frame: its heat rises and flickers, and its sparks, smoke and steam drift. */
export const stepFire = (f: Fire, rand: () => number = Math.random) => {
  f.tick++
  const { w, h, heat } = f
  if (f.sag > 0) f.sag--
  else if (f.mood === 'sputtering' && rand() < 0.04) f.sag = 3 + Math.floor(rand() * 5)
  const fuel = f.mood === 'roaring' ? MAX : f.mood === 'sputtering' ? (f.sag > 0 ? 17 : 27) : 12
  // The coal bed: hottest in the middle.
  for (let x = 0; x < w; x++) {
    const edge = Math.abs(x - (w - 1) / 2) / (w / 2)
    const v = fuel * (1 - edge * edge * 0.6) * (0.9 + rand() * 0.14)
    heat[(h - 1) * w + x] = Math.max(0, Math.min(MAX, Math.round(v)))
  }
  // Each pixel rises from the one below it, cooling as it goes (faster toward the edges, so
  // the flames come to points) and wandering a little; the wind leans it.
  const cool = MAX / Math.max(3, h * 0.82)
  for (let y = 0; y < h - 1; y++) heat.fill(0, y * w, (y + 1) * w)
  for (let y = h - 1; y > 0; y--) {
    for (let x = 0; x < w; x++) {
      const v = heat[y * w + x]!
      if (v === 0) continue
      const r = rand()
      let to = x + (r < 0.22 ? -1 : r > 0.78 ? 1 : 0)
      if (rand() < Math.abs(f.lean) * 0.55) to += Math.sign(f.lean)
      if (to < 0 || to >= w) continue
      const edge = Math.abs(to - (w - 1) / 2) / (w / 2)
      const next = v - Math.floor(cool * (1 + edge * 1.1) + rand())
      if (next > heat[(y - 1) * w + to]!) heat[(y - 1) * w + to] = Math.max(0, next)
    }
  }
  let sum = 0
  for (let i = 0; i < heat.length; i++) sum += heat[i]!
  const typical = (w * h * MAX) / 4.5
  f.glow = Math.max(0.35, Math.min(1.25, (sum / typical) * (f.mood === 'roaring' ? 1 : f.mood === 'sputtering' ? 0.85 : 0.6)))

  // Sparks fly up out of a good fire and wink out.
  const sparkChance = f.mood === 'roaring' ? 0.45 : f.mood === 'sputtering' ? 0.12 : 0.02
  if (rand() < sparkChance)
    f.sparks.push({ x: w / 2 + (rand() - 0.5) * w * 0.5, y: h * 0.35, vx: (rand() - 0.5) * 0.35 + f.lean * 0.5, vy: -(0.35 + rand() * 0.55), age: 0, life: 12 + Math.floor(rand() * 26), r: 0 })
  for (const s of f.sparks) {
    s.x += s.vx + Math.sin((f.tick + s.life) * 0.4) * 0.15
    s.y += s.vy
    s.vy *= 0.985
    s.age++
  }
  f.sparks = f.sparks.filter(s => s.age < s.life)

  // Smoke: thin from a roaring fire, thick and white from a wet one.
  const smokeChance = f.mood === 'roaring' ? (f.isDay ? 0.35 : 0.2) : f.mood === 'sputtering' ? 0.5 : 0.7
  if (rand() < smokeChance)
    f.smoke.push({ x: w / 2 + (rand() - 0.5) * w * 0.3, y: f.mood === 'smoldering' ? h * 0.75 : h * 0.3, vx: f.lean * 0.3, vy: -0.2 - rand() * 0.1, age: 0, life: 45 + Math.floor(rand() * 40), r: 1.5 })
  for (const s of f.smoke) {
    s.x += s.vx + (rand() - 0.5) * 0.15
    s.y += s.vy
    s.vx += f.lean * 0.01
    s.r += 0.06
    s.age++
  }
  f.smoke = f.smoke.filter(s => s.age < s.life)

  // Rain on hot coals: a hiss of steam now and then.
  if (f.mood !== 'roaring' && rand() < (f.mood === 'smoldering' ? 0.25 : 0.12))
    f.steam.push({ x: rand() * w, y: h * 0.7, vx: f.lean * 0.2, vy: -0.4 - rand() * 0.3, age: 0, life: 8 + Math.floor(rand() * 8), r: 0.8 })
  for (const s of f.steam) {
    s.x += s.vx
    s.y += s.vy
    s.r += 0.12
    s.age++
  }
  f.steam = f.steam.filter(s => s.age < s.life)
}

const FLAME = [0x5a1004, 0x8a1a08, 0xc8380e, 0xf06a14, 0xff9a24, 0xffc848, 0xffe8a0, 0xfff8e0]

/** The flame color at a heat, or -1 for nothing. */
const flameAt = (v: number) => {
  const t = v / MAX
  if (t < 0.16) return -1
  return FLAME[Math.min(FLAME.length - 1, Math.floor(((t - 0.16) / 0.84) * FLAME.length))]!
}

/**
 * Paints the fire with its box's bottom-left corner at (x0, y0 - h + 1): smoke behind, then
 * flames, then sparks. `smokeColor` is the smoke's color in this light; `isOpen` says where
 * smoke may drift (not over the title).
 */
export const paintFire = (px: Uint32Array, pw: number, f: Fire, x0: number, bottom: number, smokeColor: number) => {
  const ph = px.length / pw
  const top = bottom - f.h + 1
  const put = (x: number, y: number, c: number, t: number) => {
    const xi = Math.round(x)
    const yi = Math.round(y)
    if (xi >= 0 && xi < pw && yi >= 0 && yi < ph) px[yi * pw + xi] = mix(px[yi * pw + xi]!, c, t)
  }
  for (const s of f.smoke) {
    const fade = (1 - s.age / s.life) * (f.mood === 'roaring' ? (f.isDay ? 0.3 : 0.14) : f.isDay ? 0.5 : 0.3) * Math.min(1, s.age / 6)
    const r = Math.max(0.5, s.r)
    for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++)
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        const d = Math.hypot(dx, dy) / (r + 0.5)
        if (d <= 1) put(x0 + s.x + dx, top + s.y + dy, smokeColor, fade * (1 - d * d))
      }
  }
  for (const s of f.steam) {
    const fade = (1 - s.age / s.life) * 0.55
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (Math.abs(dx) + Math.abs(dy) <= Math.ceil(s.r)) put(x0 + s.x + dx, top + s.y + dy, 0xf0f4f8, fade)
  }
  // A hot haze behind the flames, so they read as one fire rather than separate tongues.
  const ax = f.w / 2
  const ay = f.h * 0.72
  for (let y = 0; y < f.h; y++)
    for (let x = -2; x < f.w + 2; x++) {
      const d = Math.hypot((x + 0.5 - ax) / (f.w * 0.55), (y + 0.5 - ay) / (f.h * 0.42))
      if (d < 1) put(x0 + x, top + y, 0xff7a24, (1 - d) * 0.45 * Math.min(1, f.glow))
    }
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < f.w; x++) {
      const c = flameAt(f.heat[y * f.w + x]!)
      if (c >= 0) put(x0 + x, top + y, c, y === f.h - 1 ? 1 : 0.95)
    }
  for (const s of f.sparks) {
    const t = 1 - s.age / s.life
    put(x0 + s.x, top + s.y, t > 0.6 ? 0xfff0b0 : t > 0.3 ? 0xffa040 : 0xc84a1a, 0.6 + t * 0.4)
  }
}

/**
 * A warm pool of light around the fire: the weight at each pixel, 0 to 1, an ellipse wider
 * than tall since it's mostly the ground it lights.
 */
export const makeGlow = (w: number, h: number, cx: number, cy: number, rx: number, ry: number) => {
  const out = new Float32Array(w * h)
  for (let y = Math.max(0, Math.floor(cy - ry)); y < Math.min(h, Math.ceil(cy + ry)); y++)
    for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(w, Math.ceil(cx + rx)); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry)
      if (d < 1) out[y * w + x] = (1 - d) * (1 - d)
    }
  return out
}
