// Renders the site's rotating hero: every theme's welcome card at the same size (140 by 20
// cells), drawn as a terminal draws it, into site/assets/img/rotate-<plugin>.png.
// Run through tools/site-heroes.sh.

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { cardCells, makeCard, paintCard, stepCard } from './.heroes/cabin-window/card.ts'
import { CHICAGO } from './.heroes/city-window/cities/chicago.ts'
import { makeSkyline, paintSkyline, skylineCells, stepSkyline } from './.heroes/city-window/shared/skyline.ts'
import { CLEAR, PRESETS } from './.heroes/cabin-window/shared/conditions.ts'
import { rng } from './.heroes/cabin-window/shared/pixels.ts'
import { cupolaCells, makeCupola, paintCupola, stepCupola } from './.heroes/space-window/cupola.ts'
import { takeFix } from './.heroes/space-window/orbit.ts'
import { HALCYON } from './.heroes/neon-window/cities/halcyon.ts'
import { makePanorama, panoramaCells, paintPanorama, stepPanorama } from './.heroes/neon-window/panorama.ts'
import { makeViaduct, paintViaduct, stepViaduct, viaductCells } from './.heroes/train-window/viaduct.ts'
import { campCells, makeCamp, paintCamp, stepCamp } from './.heroes/campfire-window/camp.ts'

const OUT = join(import.meta.dirname, '..', 'site', 'assets', 'img')
const TMP = join(import.meta.dirname, '.heroes', 'frames')
const COLS = 140
const ROWS = 20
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
const save = (name: string, cells: string) => {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = COLS * CW
  const H = ROWS * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = (r * COLS + c) * 3
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
      const o = ((r * CH + y) * W + c * CW + x) * 3
      body[o] = (color >> 16) & 0xff
      body[o + 1] = (color >> 8) & 0xff
      body[o + 2] = color & 0xff
    }
  }
  const ppm = join(TMP, `${name}.ppm`)
  writeFileSync(ppm, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
  execFileSync('magick', [ppm, '-sample', '50%', '-depth', '8', join(OUT, `rotate-${name}.png`)])
}

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
const rand = rng(4)

const cabin = makeCard(COLS, ROWS, 'CABIN', 3, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' })
for (let i = 0; i < 60; i++) stepCard(cabin, rand)
save('cabin-window', cardCells(cabin, paintCard(cabin)))

const city = makeSkyline(CHICAGO, COLS, ROWS, 'autumn', { ...CLEAR, phase: 'night' }, { title: 'CHICAGO' })
for (let i = 0; i < 60; i++) stepSkyline(city, rand)
save('city-window', skylineCells(city, paintSkyline(city)))

// The ISS at sunrise over the Atlantic.
const at = Date.parse('2026-12-14T08:40:00Z')
takeFix({ lat: 19.5, lon: -41.2, at: at - 15_000 })
takeFix({ lat: 20, lon: -40, at })
const space = makeCupola(COLS, ROWS, { ...CLEAR, phase: 'day' }, undefined, { title: 'ORBIT', now: () => at })
for (let i = 0; i < 9; i++) stepCupola(space, rand)
save('space-window', cupolaCells(space, paintCupola(space)))

const neon = makePanorama(HALCYON, COLS, ROWS, 'HALCYON', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase: 'night' })
for (let i = 0; i < 40; i++) stepPanorama(neon, rand)
save('neon-window', panoramaCells(neon, paintPanorama(neon)))

const train = makeViaduct(COLS, ROWS, 'ALL ABOARD', 'autumn', { ...CLEAR, phase: 'dusk' })
for (let i = 0; i < 80; i++) stepViaduct(train, rand)
train.trainX = train.w * 0.8
save('train-window', viaductCells(train, paintViaduct(train)))

// A summer night in Montana, the Milky Way rising over the mountains.
const night = Date.parse('2026-08-12T05:30:00Z')
const camp = makeCamp('card', COLS, ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: 'CAMPFIRE', where: { lat: 45.68, lon: -111.04 }, now: () => night })
for (let i = 0; i < 40; i++) stepCamp(camp, rand)
save('campfire-window', campCells(camp, paintCamp(camp)))

rmSync(join(import.meta.dirname, '.heroes'), { recursive: true, force: true })
console.log(`wrote ${OUT}/rotate-*.png`)
