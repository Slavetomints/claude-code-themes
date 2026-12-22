// Renders every theme's welcome card at the same size (140 by 20 cells), drawn as a terminal
// draws it: a still of each for the site's rotating hero (site/assets/img/rotate-<plugin>.png)
// and the README's gallery (assets/showcase/<plugin>.png), and assets/showcase/showcase.gif,
// each card animating for a couple of seconds in turn. Run through tools/site-heroes.sh.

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
import { makeRoom, paintRoom, roomCells, stepRoom } from './.heroes/christmas-window/room.ts'
import { makeScene, paintScene, sceneCells, stepScene } from './.heroes/newyear-window/skyline.ts'
import { makeScene as makeLighthouse, paintScene as paintLighthouse, sceneCells as lighthouseCells, stepScene as stepLighthouse } from './.heroes/lighthouse-window/lighthouse.ts'
import { makeScene as makeGarden, paintScene as paintGarden, sceneCells as gardenCells, stepScene as stepGarden } from './.heroes/garden-window/garden.ts'

const OUT = join(import.meta.dirname, '..', 'site', 'assets', 'img')
const SHOWCASE = join(import.meta.dirname, '..', 'assets', 'showcase')
/** Frames each card animates for in the showcase, at the themes' own 120 ms a frame. */
const FRAMES = 20
const film: string[] = []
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
const writePpm = (cells: string, path: string, cols = COLS, rows = ROWS) => {
  const words = new Uint32Array(Uint8Array.from(atob(cells), ch => ch.charCodeAt(0)).buffer)
  const W = cols * CW
  const H = rows * CH
  const body = Buffer.alloc(W * H * 3)
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const i = (r * cols + c) * 3
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const color = covers(words[i]!, x, y) ? words[i + 1]! : words[i + 2]!
      const o = ((r * CH + y) * W + c * CW + x) * 3
      body[o] = (color >> 16) & 0xff
      body[o + 1] = (color >> 8) & 0xff
      body[o + 2] = color & 0xff
    }
  }
  writeFileSync(path, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), body]))
}
/** Saves the still, then films `FRAMES` more steps for the showcase. */
const save = (name: string, cells: () => string, step: () => void) => {
  const still = join(TMP, `${name}.ppm`)
  writePpm(cells(), still)
  execFileSync('magick', [still, '-sample', '50%', '-depth', '8', join(OUT, `rotate-${name}.png`)])
  execFileSync('magick', [still, '-sample', '50%', '-depth', '8', join(SHOWCASE, `${name}.png`)])
  for (let k = 0; k < FRAMES; k++) {
    const path = join(TMP, `${name}-${String(k).padStart(2, '0')}.ppm`)
    writePpm(cells(), path)
    film.push(path)
    step()
  }
}

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
mkdirSync(SHOWCASE, { recursive: true })
const rand = rng(4)

const cabin = makeCard(COLS, ROWS, 'CABIN', 3, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' })
for (let i = 0; i < 60; i++) stepCard(cabin, rand)
save('cabin-window', () => cardCells(cabin, paintCard(cabin)), () => stepCard(cabin, rand))

const city = makeSkyline(CHICAGO, COLS, ROWS, 'autumn', { ...CLEAR, phase: 'night' }, { title: 'CHICAGO' })
for (let i = 0; i < 60; i++) stepSkyline(city, rand)
save('city-window', () => skylineCells(city, paintSkyline(city)), () => stepSkyline(city, rand))

// The ISS at sunrise over the Atlantic.
const at = Date.parse('2026-12-14T08:40:00Z')
takeFix({ lat: 19.5, lon: -41.2, at: at - 15_000 })
takeFix({ lat: 20, lon: -40, at })
const space = makeCupola(COLS, ROWS, { ...CLEAR, phase: 'day' }, undefined, { title: 'ORBIT', now: () => at })
for (let i = 0; i < 9; i++) stepCupola(space, rand)
save('space-window', () => cupolaCells(space, paintCupola(space)), () => stepCupola(space, rand))

const neon = makePanorama(HALCYON, COLS, ROWS, 'HALCYON', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase: 'night' })
for (let i = 0; i < 40; i++) stepPanorama(neon, rand)
save('neon-window', () => panoramaCells(neon, paintPanorama(neon)), () => stepPanorama(neon, rand))

const train = makeViaduct(COLS, ROWS, 'ALL ABOARD', 'autumn', { ...CLEAR, phase: 'dusk' })
for (let i = 0; i < 80; i++) stepViaduct(train, rand)
train.trainX = train.w * 0.72
save('train-window', () => viaductCells(train, paintViaduct(train)), () => stepViaduct(train, rand))

// A summer night in Montana, the Milky Way rising over the mountains.
const night = Date.parse('2026-08-12T05:30:00Z')
const camp = makeCamp('card', COLS, ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: 'CAMPFIRE', where: { lat: 45.68, lon: -111.04 }, now: () => night })
for (let i = 0; i < 40; i++) stepCamp(camp, rand)
save('campfire-window', () => campCells(camp, paintCamp(camp)), () => stepCamp(camp, rand))

// Christmas morning: Santa's been, a fire going, snow at the window.
const morning = Date.parse('2026-12-25T08:30:00')
const room = makeRoom('card', COLS, ROWS, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'dawn' }, { title: 'MERRY CHRISTMAS', now: () => morning, scene: 'morning' })
for (let i = 0; i < 40; i++) stepRoom(room, rand)
save('christmas-window', () => roomCells(room, paintRoom(room)), () => stepRoom(room, rand))

// Midnight on New Year's: fireworks over the city, and the greeting across the sky.
const midnight = Date.parse('2027-01-01T00:00:20')
const nye = makeScene('card', COLS, ROWS, 'winter', { ...CLEAR, phase: 'night' }, { title: 'HAPPY NEW YEAR', now: () => midnight, scene: 'midnight' })
for (let i = 0; i < 60; i++) stepScene(nye, rand)
save('newyear-window', () => sceneCells(nye, paintScene(nye)), () => stepScene(nye, rand))

// The lighthouse at night, the beam sweeping the sky over the sea.
const light = makeLighthouse('card', COLS, ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: 'LIGHTHOUSE' })
for (let i = 0; i < 55; i++) stepLighthouse(light, rand)
save('lighthouse-window', () => lighthouseCells(light, paintLighthouse(light)), () => stepLighthouse(light, rand))

// The garden in spring: cherry blossom over the koi pond.
const garden = makeGarden('card', COLS, ROWS, 'spring', { ...CLEAR, phase: 'day' }, { title: 'GARDEN' })
for (let i = 0; i < 40; i++) stepGarden(garden, rand)
save('garden-window', () => gardenCells(garden, paintGarden(garden)), () => stepGarden(garden, rand))

// Each plugin's icon: its welcome card drawn square (64 by 32 cells) with no title, scaled up
// four times, pixel for pixel, into plugins/<plugin>/.claude-plugin/icon.png.
const ICON_COLS = 64
const ICON_ROWS = 32
const icon = (name: string, cells: string) => {
  const ppm = join(TMP, `icon-${name}.ppm`)
  writePpm(cells, ppm, ICON_COLS, ICON_ROWS)
  const out = join(import.meta.dirname, '..', 'plugins', name, '.claude-plugin', 'icon.png')
  execFileSync('magick', [ppm, '-filter', 'point', '-resize', '512x512!', '-depth', '8', out])
}
{
  const r = rng(11)
  const cabinIcon = makeCard(ICON_COLS, ICON_ROWS, '', 3, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' })
  for (let i = 0; i < 60; i++) stepCard(cabinIcon, r)
  icon('cabin-window', cardCells(cabinIcon, paintCard(cabinIcon)))
  const cityIcon = makeSkyline(CHICAGO, ICON_COLS, ICON_ROWS, 'autumn', { ...CLEAR, phase: 'night' }, { title: '' })
  for (let i = 0; i < 60; i++) stepSkyline(cityIcon, r)
  icon('city-window', skylineCells(cityIcon, paintSkyline(cityIcon)))
  const spaceIcon = makeCupola(ICON_COLS, ICON_ROWS, { ...CLEAR, phase: 'day' }, undefined, { title: '', now: () => at })
  for (let i = 0; i < 9; i++) stepCupola(spaceIcon, r)
  icon('space-window', cupolaCells(spaceIcon, paintCupola(spaceIcon)))
  const neonIcon = makePanorama(HALCYON, ICON_COLS, ICON_ROWS, '', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase: 'night' })
  for (let i = 0; i < 40; i++) stepPanorama(neonIcon, r)
  icon('neon-window', panoramaCells(neonIcon, paintPanorama(neonIcon)))
  const trainIcon = makeViaduct(ICON_COLS, ICON_ROWS, '', 'autumn', { ...CLEAR, phase: 'dusk' })
  for (let i = 0; i < 80; i++) stepViaduct(trainIcon, r)
  trainIcon.trainX = trainIcon.w * 0.85
  icon('train-window', viaductCells(trainIcon, paintViaduct(trainIcon)))
  const campIcon = makeCamp('card', ICON_COLS, ICON_ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: '', where: { lat: 45.68, lon: -111.04 }, now: () => night })
  for (let i = 0; i < 40; i++) stepCamp(campIcon, r)
  icon('campfire-window', campCells(campIcon, paintCamp(campIcon)))
  const roomIcon = makeRoom('card', ICON_COLS, ICON_ROWS, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' }, { title: '', now: () => morning, scene: 'morning' })
  for (let i = 0; i < 40; i++) stepRoom(roomIcon, r)
  icon('christmas-window', roomCells(roomIcon, paintRoom(roomIcon)))
  const nyeIcon = makeScene('card', ICON_COLS, ICON_ROWS, 'winter', { ...CLEAR, phase: 'night' }, { title: '', now: () => midnight, scene: 'midnight' })
  for (let i = 0; i < 60; i++) stepScene(nyeIcon, r)
  icon('newyear-window', sceneCells(nyeIcon, paintScene(nyeIcon)))
  const lightIcon = makeLighthouse('card', ICON_COLS, ICON_ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: '' })
  for (let i = 0; i < 55; i++) stepLighthouse(lightIcon, r)
  icon('lighthouse-window', lighthouseCells(lightIcon, paintLighthouse(lightIcon)))
  const gardenIcon = makeGarden('card', ICON_COLS, ICON_ROWS, 'spring', { ...CLEAR, phase: 'day' }, { title: '' })
  for (let i = 0; i < 40; i++) stepGarden(gardenIcon, r)
  icon('garden-window', gardenCells(gardenIcon, paintGarden(gardenIcon)))
}

// The showcase: every card in turn, cutting to the next. Twelve centiseconds a frame,
// the themes' own pace, and a shared palette to keep it small.
const gif = join(SHOWCASE, 'showcase.gif')
execFileSync('magick', ['-delay', '12', '-loop', '0', ...film, '-fuzz', '1.5%', '+dither', '-colors', '192', '-layers', 'Optimize', gif])
rmSync(join(import.meta.dirname, '.heroes'), { recursive: true, force: true })
console.log(`wrote ${OUT}/rotate-*.png and ${SHOWCASE}`)
