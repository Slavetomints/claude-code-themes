import { expect, test } from 'claude-code/testing'

import { makeDiner, paintDiner, stepDiner } from '../hooks/diner'
import type { Diner } from '../hooks/diner'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions, Phase } from '../hooks/shared/conditions'
import { glyph } from '../hooks/shared/font'
import { rng } from '../hooks/shared/pixels'
import type { Season } from '../hooks/shared/season'
import { SEASONS } from '../hooks/shared/season'
import { sharedOption } from '../hooks/shared/theme'
import { FILLINGS, INKS, LARGE, SMALL } from '../hooks/sprites'

const lum = (c: number) => ((c >> 16) & 0xff) * 0.3 + ((c >> 8) & 0xff) * 0.59 + (c & 0xff) * 0.11
/** How much redder than green a color is: the sign's pink against the street. */
const pink = (c: number) => ((c >> 16) & 0xff) - ((c >> 8) & 0xff)
const at = (phase: Phase, weather = 'clear'): Conditions => ({ ...CLEAR, ...PRESETS[weather], phase })
const view = (phase: Phase, weather = 'clear', season: Season = 'summer', columns = 130) => makeDiner('view', columns, 10, season, at(phase, weather))
const average = (px: Uint32Array, of: Iterable<number>, measure = lum) => {
  let sum = 0
  let n = 0
  for (const i of of) {
    sum += measure(px[i]!)
    n++
  }
  return sum / n
}
/** The room's pixels: everything that isn't the window's glass. */
const room = (d: Diner) => Array.from(d.glass.keys()).filter(i => !d.glass[i])

const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, in the strip and on the card, in every season`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      const d = view(phase, name, 'summer', 80)
      stepDiner(d, rng(1))
      expect(paintDiner(d).length).toBe(d.w * d.h)
    }
    for (const season of SEASONS) {
      const card = makeDiner('card', 120, 17, season, at(phase), { title: 'DINER' })
      stepDiner(card, rng(1))
      expect(paintDiner(card).length).toBe(card.w * card.h)
    }
  })
}

test('it fits the narrowest strip, the shortest one and the widest', async () => {
  for (const [columns, rows] of [[24, 7], [40, 10], [80, 7], [512, 10]] as const) {
    const d = makeDiner('view', columns, rows, 'autumn', at('night', 'rain'))
    expect(d.win.x0 >= 0 && d.win.x1 < d.w && d.win.y0 >= 0 && d.win.y1 < d.h).toBe(true)
    expect(d.win.x1 > d.win.x0 && d.win.y1 > d.win.y0).toBe(true)
    for (let i = 0; i < 20; i++) stepDiner(d, rng(i))
    expect(paintDiner(d).length).toBe(d.w * d.h)
  }
})

test('the sign hangs backwards: each letter mirrored, the first one at the right', async () => {
  const d = view('night')
  const columnsOf = (letter: number) => d.tubes.filter(t => t.letter === letter).map(t => t.i % d.w)
  const middle = (letter: number) => (Math.min(...columnsOf(letter)) + Math.max(...columnsOf(letter))) / 2
  for (let n = 1; n < d.letters; n++) expect(middle(n)).toBeLessThan(middle(n - 1))
  // The D: its straight stem, the glyph's first column, is now its last.
  const xs = columnsOf(0)
  const count = (x: number) => xs.filter(v => v === x).length
  expect(glyph('D').every(line => line[0] === '#')).toBe(true)
  expect(count(Math.max(...xs))).toBeGreaterThan(count(Math.min(...xs)))
})

test('the sign is off on a clear day, and on at night and in a storm', async () => {
  expect(view('day').neon).toBe(0)
  expect(view('night').neon).toBeGreaterThan(0)
  expect(view('day', 'thunderstorm').neon).toBeGreaterThan(0)
  const lit = view('night')
  const off = view('day')
  const tubes = lit.tubes.map(t => t.i)
  expect(average(paintDiner(lit), tubes, pink)).toBeGreaterThan(average(paintDiner(off), tubes, pink) + 60)
})

test('a letter that buzzes out goes dark, and the room dims with it', async () => {
  const d = view('night')
  const letter = d.tubes.filter(t => t.letter === 2).map(t => t.i)
  const before = paintDiner(d)
  d.flicker[2] = 3
  const after = paintDiner(d)
  expect(average(after, letter)).toBeLessThan(average(before, letter) * 0.6)
  expect(average(after, d.signLit)).toBeLessThan(average(before, d.signLit))
  // It comes back on its own.
  for (let i = 0; i < 4; i++) stepDiner(d, () => 0.5)
  expect(d.flicker[2]).toBe(0)
})

test('at night the room goes dark, but the kitchen behind the pass stays bright', async () => {
  const day = view('day')
  const night = view('night')
  expect(average(paintDiner(night), room(night))).toBeLessThan(average(paintDiner(day), room(day)) * 0.55)
  const kitchen = (d: Diner) => {
    const k = d.kitchen!
    const out: number[] = []
    for (let y = k.y0; y <= k.y1; y++) for (let x = k.x0; x <= k.x1; x++) out.push(y * d.w + x)
    return out
  }
  expect(average(paintDiner(night), kitchen(night))).toBeGreaterThan(average(paintDiner(day), kitchen(day)) - 12)
})

test('the neon smears across a wet road, not a dry one', async () => {
  const road = (weather: string) => {
    const d = view('night', weather)
    d.cars = []
    d.drops = []
    d.fall = undefined
    const columns = new Set(d.tubes.map(t => t.i % d.w))
    const under = Array.from(d.glassAt).filter(i => columns.has(i % d.w) && Math.floor(i / d.w) >= d.street.road)
    return average(paintDiner(d), under, pink)
  }
  expect(road('rain')).toBeGreaterThan(road('clear') + 15)
})

test('the slice of pie is the season\'s own', async () => {
  const day = (season: Season) => {
    const d = view('day', 'clear', season)
    return new Set(paintDiner(d))
  }
  for (const season of SEASONS) {
    const colors = day(season)
    for (const other of SEASONS) expect(colors.has(FILLINGS[other].face)).toBe(other === season)
  }
})

test('the street is busy by day and quiet at night', async () => {
  const traffic = (phase: Phase) => {
    const d = view(phase)
    const rand = rng(5)
    let seen = 0
    for (let i = 0; i < 1500; i++) {
      stepDiner(d, rand)
      seen += d.cars.length + d.walkers.length
    }
    return seen
  }
  expect(traffic('day')).toBeGreaterThan(traffic('night') * 2)
})

test('the waitress and the cook keep to their own side', async () => {
  const d = view('night')
  const rand = rng(8)
  const places = new Set<number>()
  for (let i = 0; i < 3000; i++) {
    stepDiner(d, rand)
    places.add(Math.round(d.waitress.x))
    for (const p of [d.waitress, d.cook]) expect(p.x >= p.x0 && p.x <= p.x1).toBe(true)
  }
  expect(d.waitress.x0).toBeGreaterThan(d.win.x1)
  expect(places.size).toBeGreaterThan(20)
})

test('rain runs down the window, and snow piles up along its bottom', async () => {
  expect(view('day', 'rain').drops.length).toBeGreaterThan(0)
  expect(view('day').drops.length).toBe(0)
  const whiteAlongBottom = (weather: string) => {
    const d = view('day', weather)
    let n = 0
    for (let x = d.win.x0; x <= d.win.x1; x++) if (d.glass[d.win.y1 * d.w + x] && lum(d.outdoors[d.win.y1 * d.w + x]!) > 195) n++
    return n
  }
  expect(whiteAlongBottom('snow')).toBeGreaterThan(whiteAlongBottom('clear'))
})

test('every sprite is a full rectangle, in letters that have a color', async () => {
  for (const set of [SMALL, LARGE])
    for (const [name, sprite] of Object.entries(set))
      for (const line of sprite) {
        expect({ name, wide: line.length }).toEqual({ name, wide: sprite[0]!.length })
        for (const ch of line) expect(ch === '.' || ch === 'f' || ch === 'v' || INKS[ch] !== undefined).toBe(true)
      }
})

test('the card draws its title, a title set on another theme of the collection included', async () => {
  expect(makeDiner('card', 120, 18, 'summer', at('night'), { title: 'DINER' }).hasTitle).toBe(true)
  const s = { pluginConfigs: { 'campfire-window@slavetomints-themes': { options: { title: 'MINTS' } } } }
  expect(sharedOption(s, 'diner-window', 'title')).toBe('MINTS')
})
