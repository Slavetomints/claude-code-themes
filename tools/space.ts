// Renders the space station theme's preview images into assets/space-window/, at chosen
// moments: the station is pinned over a place at a time, so each shows a known scene.
// Run through tools/preview.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { cupolaCells, makeCupola, paintCupola, stepCupola } from './.build/cupola.ts'
import { takeFix, takeKp } from './.build/orbit.ts'
import { CLEAR, PRESETS } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'

const OUT = join(import.meta.dirname, '..', 'assets', 'space-window')
const TMP = join(import.meta.dirname, '.build', 'frames')
const CW = 8
const CH = 16
const covers = (cp: number, x: number, y: number) => {
  const L = x < CW / 2
  const T = y < CH / 2
  switch (cp) {
    case 0x2580: return T
    case 0x2582: return y >= (CH * 3) / 4
    case 0x2586: return y >= CH / 4
    case 0x258c: return L
    case 0x2598: return L && T
    case 0x259d: return !L && T
    case 0x2596: return L && !T
    case 0x2597: return !L && !T
    case 0x259a: return L === T
    case 0x259e: return L !== T
  }
  return false
}
let n = 0
const frame = (columns: number, rows: number, cells: string) => {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = columns * CW
  const H = rows * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    const i = (r * columns + c) * 3
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
      const o = ((r * CH + y) * W + c * CW + x) * 3
      body[o] = (color >> 16) & 0xff
      body[o + 1] = (color >> 8) & 0xff
      body[o + 2] = color & 0xff
    }
  }
  const path = join(TMP, `f${n++}.ppm`)
  writeFileSync(path, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
  return path
}

/** The view with the station over (lat, lon) at `iso`, heading north-east as it rises. */
const at = (iso: string, lat: number, lon: number, weather = 'clear', opts: { kp?: number; where?: { lat: number; lon: number }; title?: string; columns?: number; rows?: number } = {}) => {
  const ms = Date.parse(iso)
  takeFix({ lat: lat - 0.5, lon: lon - 1.2, at: ms - 15_000 })
  takeFix({ lat, lon, at: ms })
  if (opts.kp !== undefined) takeKp(JSON.stringify([{ Kp: opts.kp }]))
  const columns = opts.columns ?? 100
  const rows = opts.rows ?? 10
  const c = makeCupola(columns, rows, { ...CLEAR, ...PRESETS[weather], phase: 'day' }, opts.where, { now: () => ms, title: opts.title })
  const rand = rng(3)
  for (let i = 0; i < 9; i++) stepCupola(c, rand)
  return frame(columns, rows, cupolaCells(c, paintCupola(c)))
}
const stack = (name: string, frames: string[]) =>
  execFileSync('magick', [...frames, '-background', '#0d1117', '-splice', '0x8', '-append', '-sample', '50%', '-depth', '8', join(OUT, `${name}.png`)])

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(OUT, { recursive: true })
stack('views', [
  // Daylight over the Pacific.
  at('2026-12-14T22:00:00Z', 10, -150),
  // Sunrise: the terminator over Africa in the early morning.
  at('2026-12-14T05:30:00Z', 8, 12),
  // Night over the eastern US, cities lit.
  at('2026-12-15T04:00:00Z', 36, -88),
  // Aurora over Canada in a geomagnetic storm.
  at('2026-12-15T06:00:00Z', 50.5, -100, 'clear', { kp: 7 }),
  // Passing over a thunderstorm at your place, at night.
  at('2026-12-15T03:00:00Z', 43, -93, 'thunderstorm', { where: { lat: 44.9, lon: -91.9 }, kp: 2 }),
])
stack('card', [at('2026-12-14T19:00:00Z', 20, -40, 'clear', { title: 'ORBIT', columns: 120, rows: 17 })])
rmSync(TMP, { recursive: true, force: true })
console.log(`wrote ${OUT}/{views,card}.png`)
