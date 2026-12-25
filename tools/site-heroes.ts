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
import { makeMarquee, marqueeCells, paintMarquee, stepMarquee } from './.heroes/wrigleyville-window/marquee.ts'
import { deskCells, makeDesk, paintDesk, stepDesk } from './.heroes/workstation-window/workstation.ts'
import { dinerCells, makeDiner, paintDiner, stepDiner } from './.heroes/diner-window/diner.ts'

/** The day the cards are drawn on, for anything that reads the date. */
const FIXED_DAY = Date.parse('2026-10-14T21:00:00')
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
// Each card gets its own random source from the same seed, so one card's steps can't shift
// the next card's, and nothing reads the real clock: the same pixels on any day (#285).
let rand = rng(4)

const cabin = makeCard(COLS, ROWS, 'CABIN', 3, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' })
for (let i = 0; i < 60; i++) stepCard(cabin, rand)
const cabinPaint = rng(5)
save('cabin-window', () => cardCells(cabin, paintCard(cabin, cabinPaint)), () => stepCard(cabin, rand))

rand = rng(4)
const city = makeSkyline(CHICAGO, COLS, ROWS, 'autumn', { ...CLEAR, phase: 'night' }, { title: 'CHICAGO', now: () => FIXED_DAY })
for (let i = 0; i < 60; i++) stepSkyline(city, rand)
save('city-window', () => skylineCells(city, paintSkyline(city)), () => stepSkyline(city, rand))

// The ISS at sunrise over the Atlantic.
const at = Date.parse('2026-12-14T08:40:00Z')
takeFix({ lat: 19.5, lon: -41.2, at: at - 15_000 })
takeFix({ lat: 20, lon: -40, at })
rand = rng(4)
const space = makeCupola(COLS, ROWS, { ...CLEAR, phase: 'day' }, undefined, { title: 'ORBIT', now: () => at })
for (let i = 0; i < 9; i++) stepCupola(space, rand)
save('space-window', () => cupolaCells(space, paintCupola(space)), () => stepCupola(space, rand))

rand = rng(4)
const neon = makePanorama(HALCYON, COLS, ROWS, 'HALCYON', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase: 'night' })
for (let i = 0; i < 40; i++) stepPanorama(neon, rand)
save('neon-window', () => panoramaCells(neon, paintPanorama(neon)), () => stepPanorama(neon, rand))

rand = rng(4)
const train = makeViaduct(COLS, ROWS, 'ALL ABOARD', 'autumn', { ...CLEAR, phase: 'dusk' })
for (let i = 0; i < 80; i++) stepViaduct(train, rand)
train.trainX = train.w * 0.72
save('train-window', () => viaductCells(train, paintViaduct(train)), () => stepViaduct(train, rand))

// A summer night in Montana, the Milky Way rising over the mountains.
const night = Date.parse('2026-08-12T05:30:00Z')
rand = rng(4)
const camp = makeCamp('card', COLS, ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: 'STARLIT CAMP', where: { lat: 45.68, lon: -111.04 }, now: () => night })
for (let i = 0; i < 40; i++) stepCamp(camp, rand)
save('campfire-window', () => campCells(camp, paintCamp(camp)), () => stepCamp(camp, rand))

// Christmas morning: Santa's been, a fire going, snow at the window.
const morning = Date.parse('2026-12-25T08:30:00')
rand = rng(4)
const room = makeRoom('card', COLS, ROWS, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'dawn' }, { title: 'MERRY CHRISTMAS', now: () => morning, scene: 'morning' })
for (let i = 0; i < 40; i++) stepRoom(room, rand)
save('christmas-window', () => roomCells(room, paintRoom(room)), () => stepRoom(room, rand))

// Midnight on New Year's: fireworks over the city, and the greeting across the sky.
const midnight = Date.parse('2027-01-01T00:00:20')
rand = rng(4)
const nye = makeScene('card', COLS, ROWS, 'winter', { ...CLEAR, phase: 'night' }, { title: 'HAPPY NEW YEAR', now: () => midnight, scene: 'midnight' })
for (let i = 0; i < 60; i++) stepScene(nye, rand)
save('newyear-window', () => sceneCells(nye, paintScene(nye)), () => stepScene(nye, rand))

// The lighthouse at night, the beam sweeping the sky over the sea.
rand = rng(4)
const light = makeLighthouse('card', COLS, ROWS, 'summer', { ...CLEAR, phase: 'night' }, { title: 'LIGHTHOUSE' })
for (let i = 0; i < 55; i++) stepLighthouse(light, rand)
save('lighthouse-window', () => lighthouseCells(light, paintLighthouse(light)), () => stepLighthouse(light, rand))

// The garden in spring: cherry blossom over the koi pond.
rand = rng(4)
const garden = makeGarden('card', COLS, ROWS, 'spring', { ...CLEAR, phase: 'day' }, { title: 'GARDEN' })
for (let i = 0; i < 40; i++) stepGarden(garden, rand)
save('garden-window', () => gardenCells(garden, paintGarden(garden)), () => stepGarden(garden, rand))

// Wrigleyville: the marquee at Clark and Addison on a summer game day.
const gameDay = () => Date.parse('2026-07-14T20:00:00Z')
rand = rng(4)
const wrigley = makeMarquee(COLS, ROWS, 'summer', { ...CLEAR, phase: 'day' }, { title: 'WRIGLEYVILLE', now: gameDay })
for (let i = 0; i < 20; i++) stepMarquee(wrigley, rand)
save('wrigleyville-window', () => marqueeCells(wrigley, paintMarquee(wrigley)), () => stepMarquee(wrigley, rand))

// The workstation at night: the CRT glowing green over the keyboard, rain on the window.
const june = () => Date.parse('2026-06-10T23:00:00')
const desk = makeDesk('card', COLS, ROWS, 'summer', { ...CLEAR, ...PRESETS['rain'], phase: 'night' }, { title: 'WORKSTATION', now: june })
for (let i = 0; i < 40; i++) stepDesk(desk, rand)
save('workstation-window', () => deskCells(desk, paintDesk(desk)), () => stepDesk(desk, rand))

// The diner at night in the rain: the sign backwards in the window, its pink on the wet road.
const diner = makeDiner('card', COLS, ROWS, 'summer', { ...CLEAR, ...PRESETS['rain'], phase: 'night' }, { title: 'DINER' })
for (let i = 0; i < 50; i++) stepDiner(diner, rand)
save('diner-window', () => dinerCells(diner, paintDiner(diner)), () => stepDiner(diner, rand))

// Each plugin's icon: a focused crop of its welcome card, so one thing you'd recognize fills
// the square instead of the whole wide scene squeezed in. Each card is drawn wide (four
// columns a row), at a height chosen so its subject fits a 256-pixel square; that square,
// centered on the subject (as shares of the width and height), is doubled pixel for pixel
// into plugins/<plugin>/.claude-plugin/icon.png at 512 by 512.
const ICON_CROP = 256
// A spec may set its own `cols` (a narrower card) and `crop` (a bigger square, scaled less).
type IconSpec = { rows: number; cols?: number; crop?: number; x: number; y: number; cells: (cols: number, rows: number) => string }
const ICONS: Record<string, IconSpec> = {
  // The cabin in the snow, its windows lit.
  'cabin-window': { rows: 30, x: 0.25, y: 0.6, cells: (c, r) => { const k = makeCard(c, r, '', 3, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' }); const g = rng(11); for (let i = 0; i < 60; i++) stepCard(k, g); return cardCells(k, paintCard(k, rng(12))) } },
  // Willis Tower's masts and its neighbors against the night.
  'city-window': { rows: 26, x: 0.33, y: 0.6, cells: (c, r) => { const k = makeSkyline(CHICAGO, c, r, 'autumn', { ...CLEAR, phase: 'night' }, { title: '', now: () => FIXED_DAY }); const g = rng(11); for (let i = 0; i < 60; i++) stepSkyline(k, g); return skylineCells(k, paintSkyline(k)) } },
  // The station over the Earth's limb.
  'space-window': { rows: 30, x: 0.63, y: 0.34, cells: (c, r) => { const k = makeCupola(c, r, { ...CLEAR, phase: 'day' }, undefined, { title: '', now: () => at }); const g = rng(11); for (let i = 0; i < 9; i++) stepCupola(k, g); return cupolaCells(k, paintCupola(k)) } },
  // Halcyon's tallest neon tower and the jellyfish hologram, in the rain.
  'neon-window': { rows: 20, x: 0.8, y: 0.4, cells: (c, r) => { const k = makePanorama(HALCYON, c, r, '', 'autumn', { ...CLEAR, ...PRESETS['rain'], phase: 'night' }); const g = rng(11); for (let i = 0; i < 40; i++) stepPanorama(k, g); return panoramaCells(k, paintPanorama(k)) } },
  // The locomotive steaming across the viaduct.
  'train-window': { rows: 30, x: 0.78, y: 0.55, cells: (c, r) => { const k = makeViaduct(c, r, '', 'autumn', { ...CLEAR, phase: 'dusk' }); const g = rng(11); for (let i = 0; i < 80; i++) stepViaduct(k, g); k.trainX = k.w * 0.85; return viaductCells(k, paintViaduct(k)) } },
  // The fire and the tent.
  'campfire-window': { rows: 25, x: 0.54, y: 0.78, cells: (c, r) => { const k = makeCamp('card', c, r, 'summer', { ...CLEAR, phase: 'night' }, { title: '', where: { lat: 45.68, lon: -111.04 }, now: () => night }); const g = rng(11); for (let i = 0; i < 40; i++) stepCamp(k, g); return campCells(k, paintCamp(k)) } },
  // The tree, lit, with the presents under it.
  'christmas-window': { rows: 20, x: 0.7, y: 0.55, cells: (c, r) => { const k = makeRoom('card', c, r, 'winter', { ...CLEAR, ...PRESETS['snow'], phase: 'night' }, { title: '', now: () => morning, scene: 'morning' }); const g = rng(11); for (let i = 0; i < 40; i++) stepRoom(k, g); return roomCells(k, paintRoom(k)) } },
  // Fireworks bursting over the lit towers at midnight (a moment when several are open).
  'newyear-window': { rows: 22, x: 0.3, y: 0.36, cells: (c, r) => { const k = makeScene('card', c, r, 'winter', { ...CLEAR, phase: 'night' }, { title: '', now: () => midnight, scene: 'midnight' }); const g = rng(11); for (let i = 0; i < 160; i++) stepScene(k, g); return sceneCells(k, paintScene(k)) } },
  // The banded tower, its beam out over the sea.
  'lighthouse-window': { rows: 22, x: 0.72, y: 0.42, cells: (c, r) => { const k = makeLighthouse('card', c, r, 'summer', { ...CLEAR, phase: 'night' }, { title: '' }); const g = rng(11); for (let i = 0; i < 55; i++) stepLighthouse(k, g); return lighthouseCells(k, paintLighthouse(k)) } },
  // The marquee's red crown: WRIGLEY FIELD, HOME OF CHICAGO CUBS.
  'wrigleyville-window': { rows: 40, cols: 140, crop: 640, x: 0.5, y: 0.5, cells: (c, r) => { const k = makeMarquee(c, r, 'summer', { ...CLEAR, phase: 'day' }, { title: 'WRIGLEYVILLE', now: gameDay }); const g = rng(11); for (let i = 0; i < 20; i++) stepMarquee(k, g); return marqueeCells(k, paintMarquee(k)) } },
  // The CRT glowing green text at night.
  'workstation-window': { rows: 20, x: 0.57, y: 0.45, cells: (c, r) => { const k = makeDesk('card', c, r, 'summer', { ...CLEAR, phase: 'night' }, { title: '', now: june }); const g = rng(11); for (let i = 0; i < 40; i++) stepDesk(k, g); return deskCells(k, paintDesk(k)) } },
  // The pink sign backwards in the window, the coffee and the pie under it.
  'diner-window': { rows: 20, x: 0.3, y: 0.4, cells: (c, r) => { const k = makeDiner('card', c, r, 'summer', { ...CLEAR, phase: 'night' }, { title: '' }); const g = rng(11); for (let i = 0; i < 40; i++) stepDiner(k, g); return dinerCells(k, paintDiner(k)) } },
  // The cherry tree in blossom over the bridge.
  'garden-window': { rows: 20, x: 0.25, y: 0.32, cells: (c, r) => { const k = makeGarden('card', c, r, 'spring', { ...CLEAR, phase: 'day' }, { title: '' }); const g = rng(11); for (let i = 0; i < 40; i++) stepGarden(k, g); return gardenCells(k, paintGarden(k)) } },
}
const iconFor = (name: string, out: string) => {
  const spec = ICONS[name]!
  const cols = spec.cols ?? spec.rows * 4
  const crop = spec.crop ?? ICON_CROP
  const ppm = join(TMP, `icon-${name}.ppm`)
  writePpm(spec.cells(cols, spec.rows), ppm, cols, spec.rows)
  const W = cols * CW
  const H = spec.rows * CH
  const x = Math.max(0, Math.min(W - crop, Math.round(spec.x * W - crop / 2)))
  const y = Math.max(0, Math.min(H - crop, Math.round(spec.y * H - crop / 2)))
  // Doubled pixel for pixel; a bigger crop is shrunk smoothly instead.
  execFileSync('magick', [ppm, '-crop', `${crop}x${crop}+${x}+${y}`, '+repage', '-filter', crop > 512 ? 'box' : 'point', '-resize', '512x512', '-depth', '8', out])
}
// ICON_OUT=<dir> writes the icons there instead, for trying crops, and stops before the showcase.
for (const name of Object.keys(ICONS)) iconFor(name, process.env.ICON_OUT ? join(process.env.ICON_OUT, `${name}.png`) : join(import.meta.dirname, '..', 'plugins', name, '.claude-plugin', 'icon.png'))
if (process.env.ICON_OUT) process.exit(0)

// The showcase: every card in turn, cutting to the next. Twelve centiseconds a frame,
// the themes' own pace, and a shared palette to keep it small.
const gif = join(SHOWCASE, 'showcase.gif')
execFileSync('magick', ['-delay', '12', '-loop', '0', ...film, '-fuzz', '1.5%', '+dither', '-colors', '192', '-layers', 'Optimize', gif])
rmSync(join(import.meta.dirname, '.heroes'), { recursive: true, force: true })
console.log(`wrote ${OUT}/rotate-*.png and ${SHOWCASE}`)
