import { expect, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import { CHICAGO } from '../hooks/cities/chicago'
import { NEW_YORK } from '../hooks/cities/newyork'
import { LONDON } from '../hooks/cities/london'
import { TOKYO } from '../hooks/cities/tokyo'
import { PARIS } from '../hooks/cities/paris'
import { TORONTO } from '../hooks/cities/toronto'
import { HONG_KONG } from '../hooks/cities/hongkong'
import { LOS_ANGELES } from '../hooks/cities/losangeles'
import { SAN_FRANCISCO } from '../hooks/cities/sanfrancisco'
import { SEATTLE } from '../hooks/cities/seattle'
import { SYDNEY } from '../hooks/cities/sydney'
import { CITIES, cityNamed } from '../hooks/cities'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { zoneOffset } from '../hooks/shared/info'
import { makeSkyline, paintSkyline, stepSkyline } from '../hooks/shared/skyline'

const band = (bodyColumns: number, maxRows = 20) =>
  ({
    component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows, bodyColumns, scroll: { offset: 0, bodyRows: maxRows }, view: {} },
  }) as const

// Stands in for the engine beneath the mod.
const engine = (on: On) => {
  on('settings.read', () => ({ value: { theme: 'dark' } }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>row from below</Text>
  })
  on('ui.blit', () => ({ value: {} }))
}

test('draws the skyline window above the prompt', { options: { city: 'chicago' } }, async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ plugin: 'city-window', surface: 'terminal', ...band(100) })
  const view = await ui.find({ type: 'Raster' })
  expect(view?.props).toMatchObject({ key: 'view', columns: 100, rows: 10 })
  expect(atob(String(view?.props.cells)).length).toBe(100 * 10 * 12)
})

test('every landmark and every weather draws without trouble', { timeoutMs: 20000 }, async () => {
  for (const name of Object.keys(PRESETS)) {
    for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
      const s = makeSkyline(CHICAGO, 80, 10, 'winter', { ...CLEAR, ...PRESETS[name], phase })
      for (let i = 0; i < 5; i++) stepSkyline(s)
      expect(paintSkyline(s).length).toBe(s.w * s.h)
    }
  }
})

test('the welcome card carries the city name across its sky', async () => {
  const s = makeSkyline(CHICAGO, 120, 17, 'summer', { ...CLEAR, phase: 'night' }, { title: 'CHICAGO' })
  expect(s.hasTitle).toBe(true)
})

test('a storm shows only when one is reported', async () => {
  const clear = makeSkyline(CHICAGO, 80, 10, 'summer', { ...CLEAR, phase: 'day' })
  const storm = makeSkyline(CHICAGO, 80, 10, 'summer', { ...CLEAR, ...PRESETS['thunderstorm'], phase: 'day' })
  expect(clear.cond.lightning).toBe('none')
  expect(clear.drops.length).toBe(0)
  expect(storm.drops.length).toBeGreaterThan(0)
})

test('New York draws every landmark and weather, and keeps its own clock', { timeoutMs: 20000 }, async () => {
  expect(cityNamed('new-york').name).toBe('New York')
  expect(NEW_YORK.home?.timeZone).toBe('America/New_York')
  for (const name of Object.keys(PRESETS)) {
    for (const phase of ['day', 'night'] as const) {
      const s = makeSkyline(NEW_YORK, 80, 10, 'autumn', { ...CLEAR, ...PRESETS[name], phase })
      for (let i = 0; i < 5; i++) stepSkyline(s)
      expect(paintSkyline(s).length).toBe(s.w * s.h)
    }
  }
})

test('London draws every landmark and weather, turns the Eye, and keeps its own clock', { timeoutMs: 20000 }, async () => {
  expect(cityNamed('london').name).toBe('London')
  expect(LONDON.home?.timeZone).toBe('Europe/London')
  expect(LONDON.movers.some(m => m.kind === 'wheel')).toBe(true)
  for (const name of Object.keys(PRESETS)) {
    for (const phase of ['day', 'night'] as const) {
      const s = makeSkyline(LONDON, 80, 10, 'spring', { ...CLEAR, ...PRESETS[name], phase })
      for (let i = 0; i < 5; i++) stepSkyline(s)
      expect(paintSkyline(s).length).toBe(s.w * s.h)
    }
  }
})

test('Tokyo and Paris draw every landmark and weather, each on its own clock', { timeoutMs: 20000 }, async () => {
  expect(cityNamed('tokyo').name).toBe('Tokyo')
  expect(cityNamed('paris').name).toBe('Paris')
  expect(TOKYO.home?.timeZone).toBe('Asia/Tokyo')
  expect(PARIS.home?.timeZone).toBe('Europe/Paris')
  for (const city of [TOKYO, PARIS]) {
    for (const name of Object.keys(PRESETS)) {
      for (const phase of ['day', 'night'] as const) {
        const s = makeSkyline(city, 80, 10, 'summer', { ...CLEAR, ...PRESETS[name], phase })
        for (let i = 0; i < 5; i++) stepSkyline(s)
        expect(paintSkyline(s).length).toBe(s.w * s.h)
      }
    }
  }
})

test('Toronto and Hong Kong draw every landmark and weather, each on its own clock', { timeoutMs: 20000 }, async () => {
  expect(cityNamed('toronto').name).toBe('Toronto')
  expect(cityNamed('hong-kong').name).toBe('Hong Kong')
  expect(TORONTO.home?.timeZone).toBe('America/Toronto')
  expect(HONG_KONG.home?.timeZone).toBe('Asia/Hong_Kong')
  for (const city of [TORONTO, HONG_KONG]) {
    for (const name of Object.keys(PRESETS)) {
      for (const phase of ['day', 'night'] as const) {
        const s = makeSkyline(city, 80, 10, 'autumn', { ...CLEAR, ...PRESETS[name], phase })
        for (let i = 0; i < 5; i++) stepSkyline(s)
        expect(paintSkyline(s).length).toBe(s.w * s.h)
      }
    }
  }
})

test('every city draws every landmark and weather, and keeps its own clock', { timeoutMs: 20000 }, async () => {
  expect(LOS_ANGELES.home?.timeZone).toBe('America/Los_Angeles')
  expect(SAN_FRANCISCO.home?.timeZone).toBe('America/Los_Angeles')
  expect(SEATTLE.home?.timeZone).toBe('America/Los_Angeles')
  expect(SYDNEY.home?.timeZone).toBe('Australia/Sydney')
  // All eleven cities resolve by name and draw cleanly in every weather.
  expect(Object.keys(CITIES).length).toBe(11)
  for (const city of [LOS_ANGELES, SAN_FRANCISCO, SEATTLE, SYDNEY]) {
    expect(cityNamed(Object.keys(CITIES).find(k => CITIES[k] === city)).name).toBe(city.name)
    for (const name of Object.keys(PRESETS)) {
      for (const phase of ['day', 'night'] as const) {
        const s = makeSkyline(city, 80, 10, 'winter', { ...CLEAR, ...PRESETS[name], phase })
        for (let i = 0; i < 5; i++) stepSkyline(s)
        expect(paintSkyline(s).length).toBe(s.w * s.h)
      }
    }
  }
})

test('a real city keeps its own clock, daylight saving and all', async () => {
  expect(CHICAGO.home?.timeZone).toBe('America/Chicago')
  expect(zoneOffset('America/Chicago', Date.parse('2026-01-15T12:00:00Z'))).toBe(-360)
  expect(zoneOffset('America/Chicago', Date.parse('2026-07-15T12:00:00Z'))).toBe(-300)
  expect(zoneOffset('Asia/Tokyo', Date.parse('2026-07-15T12:00:00Z'))).toBe(540)
})
