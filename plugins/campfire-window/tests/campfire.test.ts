import { expect, test } from 'claude-code/testing'

import { makeCamp, paintCamp, stepCamp, whereInSky } from '../hooks/camp'
import { moodOf } from '../hooks/shared/fire'
import { moonAt, showerAt, siderealAt, toEquator, toHorizon } from '../hooks/heavens'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'

const BOZEMAN = { lat: 45.68, lon: -111.04 }
const near = (a: number, b: number, by: number) => Math.abs(a - b) < by

test('Polaris stands at your latitude, due north, all night long', async () => {
  for (const hour of [0, 6, 12, 18]) {
    const lst = siderealAt(Date.parse('2026-12-15T00:00:00Z') + hour * 3_600_000, BOZEMAN.lon)
    const polaris = toHorizon(37.95, 89.26, BOZEMAN.lat, lst)
    expect(near(polaris.alt, BOZEMAN.lat, 1.2)).toBe(true)
    expect(polaris.az < 2 || polaris.az > 358).toBe(true)
  }
})

test('a point in the sky survives the trip to the horizon and back', async () => {
  const lst = siderealAt(Date.parse('2026-08-12T05:00:00Z'), BOZEMAN.lon)
  for (const [alt, az] of [[10, 30], [45, 200], [80, 300]] as const) {
    const eq = toEquator(alt, az, BOZEMAN.lat, lst)
    const back = toHorizon(eq.ra, eq.dec, BOZEMAN.lat, lst)
    expect(near(back.alt, alt, 0.01) && near(back.az, az, 0.01)).toBe(true)
  }
})

test('the Moon is full when it should be and new when it should be', async () => {
  // 24 December 2026 is a full moon; 9 December 2026 a new one.
  expect(moonAt(Date.parse('2026-12-24T01:00:00Z')).lit > 0.97).toBe(true)
  expect(moonAt(Date.parse('2026-12-09T00:00:00Z')).lit < 0.04).toBe(true)
  expect(moonAt(Date.parse('2026-12-15T00:00:00Z')).isWaxing).toBe(true)
})

test('the Geminids light up mid-December, and an ordinary night has none', async () => {
  expect(showerAt(Date.parse('2026-12-14T06:00:00Z'))?.name).toBe('Geminids')
  expect(showerAt(Date.parse('2026-03-01T06:00:00Z'))).toBe(undefined)
})

test('the Quadrantids run on January 3, with a radiant, and not in July', async () => {
  const q = showerAt(Date.parse('2027-01-03T06:00:00Z'))
  expect(q?.name).toBe('Quadrantids')
  expect(typeof q?.ra === 'number' && typeof q?.dec === 'number').toBe(true)
  expect(showerAt(Date.parse('2027-07-15T06:00:00Z'))?.name === 'Quadrantids').toBe(false)
})

test('shower meteors streak outward from the radiant', async () => {
  // The night of the Quadrantid peak, over Bozeman.
  const c = makeCamp('view', 120, 10, 'winter', { ...CLEAR, phase: 'night' }, { where: BOZEMAN, now: () => Date.parse('2027-01-04T09:00:00Z') })
  expect(c.radiant !== undefined).toBe(true)
  expect(c.showerShare > 0.5).toBe(true)
  c.showerShare = 1 // every meteor belongs to the shower, to check the geometry
  c.meteorChance = 0.5 // spawn freely so the test sees plenty
  let seen = 0
  for (let i = 0; i < 300; i++) {
    stepCamp(c)
    // Each live meteor streaks away from the radiant: velocity points along (position - radiant).
    for (const m of c.meteors) {
      seen++
      expect((m.x - c.radiant!.x) * m.vx + (m.y - c.radiant!.y) * m.vy >= 0).toBe(true)
    }
  }
  expect(seen > 0).toBe(true)
})

test('no meteors by day or under overcast', async () => {
  const peak = () => Date.parse('2027-01-04T09:00:00Z')
  const day = makeCamp('view', 120, 10, 'winter', { ...CLEAR, phase: 'day' }, { where: BOZEMAN, now: peak })
  for (let i = 0; i < 400; i++) stepCamp(day)
  expect(day.meteors.length).toBe(0)
  const overcast = makeCamp('view', 120, 10, 'winter', { ...CLEAR, ...PRESETS['overcast'], phase: 'night' }, { where: BOZEMAN, now: peak })
  for (let i = 0; i < 400; i++) stepCamp(overcast)
  expect(overcast.meteors.length).toBe(0)
})

test('the card faces the equator and the strip shows the whole horizon', async () => {
  const card = makeCamp('card', 120, 18, 'winter', { ...CLEAR, phase: 'night' }, { where: BOZEMAN, now: () => 0 })
  expect(near(whereInSky(card, 10, 180).x, card.w / 2, 1)).toBe(true)
  const south = makeCamp('card', 120, 18, 'winter', { ...CLEAR, phase: 'night' }, { where: { lat: -33.9, lon: 151.2 }, now: () => 0 })
  expect(near(whereInSky(south, 10, 0).x, south.w / 2, 1)).toBe(true)
  const strip = makeCamp('view', 120, 10, 'winter', { ...CLEAR, phase: 'night' }, { where: BOZEMAN, now: () => 0 })
  expect(near(whereInSky(strip, 10, 0).x, 0, 1) || near(whereInSky(strip, 10, 0).x, strip.w, 1)).toBe(true)
})

test('rain makes the fire sputter and a downpour beats it down', async () => {
  expect(moodOf({ ...CLEAR, phase: 'night' })).toBe('roaring')
  expect(moodOf({ ...CLEAR, ...PRESETS['drizzle'], phase: 'night' })).toBe('sputtering')
  expect(moodOf({ ...CLEAR, ...PRESETS['thunderstorm'], phase: 'night' })).toBe('smoldering')
})

const AT = Date.parse('2026-12-15T05:30:00Z')

// One test per season, so each stays well inside the test runner's time limit.
for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) {
  test(`every weather paints in ${season}, on the strip`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      const c = makeCamp('view', 80, 10, season, { ...CLEAR, ...PRESETS[name], phase: 'night' }, { where: BOZEMAN, now: () => AT })
      stepCamp(c)
      expect(paintCamp(c).length).toBe(c.w * c.h)
    }
  })
}

test('the card paints by day, at dusk and at night', async () => {
  const at = AT
  for (const phase of ['day', 'dusk', 'night'] as const) {
    const card = makeCamp('card', 120, 17, 'autumn', { ...CLEAR, ...PRESETS['rain'], phase }, { title: 'STARLIT CAMP', where: BOZEMAN, now: () => at })
    for (let i = 0; i < 5; i++) stepCamp(card)
    expect(card.hasTitle).toBe(true)
    expect(paintCamp(card).length).toBe(card.w * card.h)
  }
})
