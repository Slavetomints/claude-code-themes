// Consecutive frames of the train window, drawn as the terminal would, at full size.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { carriageCells, makeCarriage, paintCarriage, stepCarriage } from './.build/carriage.ts'
import { STRETCH, stretchAt } from './.build/route.ts'
import { CLEAR } from './.build/shared/conditions.ts'
import { rng } from './.build/shared/pixels.ts'

const OUT = process.argv[2]!
const kind = process.argv[3] ?? 'fields'
const season = (process.argv[4] ?? 'winter') as 'winter'
const phase = (process.argv[5] ?? 'day') as 'day'
const CW = 8, CH = 16
const covers = (cp: number, x: number, y: number) => {
  const L = x < CW / 2, T = y < CH / 2
  switch (cp) { case 0x2580: return T; case 0x2582: return y >= (CH * 3) / 4; case 0x2586: return y >= CH / 4; case 0x258c: return L
    case 0x2598: return L && T; case 0x259d: return !L && T; case 0x2596: return L && !T; case 0x2597: return !L && !T; case 0x259a: return L === T; case 0x259e: return L !== T }
  return false
}
mkdirSync(OUT, { recursive: true })
let k = 20
while (stretchAt(k) !== kind) k++
const c = makeCarriage(80, 10, season, { ...CLEAR, phase }, { start: k * STRETCH + 60 })
const rand = rng(1)
for (let i = 0; i < 30; i++) stepCarriage(c, rand)
const files: string[] = []
for (let f = 0; f < 6; f++) {
  stepCarriage(c, rand)
  const words = new Uint32Array(Uint8Array.from(atob(carriageCells(c, paintCarriage(c))), ch => ch.charCodeAt(0)).buffer)
  const W = 80 * CW, H = 10 * CH, body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < 10; r++) for (let col = 0; col < 80; col++) {
    const i = (r * 80 + col) * 3
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
      const o = ((r * CH + y) * W + col * CW + x) * 3
      body[o] = color >> 16 & 255; body[o + 1] = color >> 8 & 255; body[o + 2] = color & 255
    }
  }
  const p = join(OUT, `f${f}.ppm`); writeFileSync(p, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body])); files.push(p)
}
execFileSync('magick', [...files, '-background', '#ff00ff', '-splice', '0x4', '-append', join(OUT, `${kind}-${season}-${phase}.png`)])
