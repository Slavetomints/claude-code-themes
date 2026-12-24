import { expect, test } from 'claude-code/testing'

import { makeCupola, paintCupola, stepCupola } from '../hooks/cupola'
import { isLand } from '../hooks/land'
import { belowUrl, distance, setBelow, station, takeBelow, takeFix, takeIss, takeKp, travel, weatherBelow } from '../hooks/orbit'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'

test('the land map knows land from sea', async () => {
  expect(isLand(41.9, -87.7)).toBe(true) // Chicago
  expect(isLand(-25, 134)).toBe(true) // the middle of Australia
  expect(isLand(30, -40)).toBe(false) // the mid-Atlantic
  expect(isLand(0, -150)).toBe(false) // the Pacific
})

test('the orbit stays inside the ISS inclination and moves at orbital speed', async () => {
  const t = Date.UTC(2026, 11, 14, 12)
  for (let k = 0; k < 60; k++) expect(Math.abs(station(t + k * 90_000).lat)).toBeLessThanOrEqual(51.7)
  const km = distance(station(t), station(t + 60_000))
  expect(km).toBeGreaterThan(380)
  expect(km).toBeLessThan(500)
})

test('a fix anchors the orbit to where the ISS really is', async () => {
  const at = Date.UTC(2026, 11, 14, 22)
  takeFix({ lat: -28.4, lon: -28.2, at })
  const here = station(at)
  expect(Math.abs(here.lat - -28.4)).toBeLessThan(0.01)
  expect(Math.abs(here.lon - -28.2)).toBeLessThan(0.01)
  takeIss(JSON.stringify({ latitude: 10, longitude: 20, altitude: 421, timestamp: at / 1000 + 60 }))
  expect(Math.abs(station(at + 60_000).lat - 10)).toBeLessThan(0.01)
  takeKp(JSON.stringify([{ time_tag: '2026-12-14T21:00:00', Kp: 5.33 }]))
  expect(Math.abs(station(at).kp - 5.33)).toBeLessThan(0.001)
})

test('travel and distance agree', async () => {
  const p = travel({ lat: 40, lon: -90 }, 45, 1000)
  expect(Math.abs(distance({ lat: 40, lon: -90 }, p) - 1000)).toBeLessThan(0.5)
})

test('every weather paints, on the view and the card', { timeoutMs: 20000 }, async () => {
  for (const name of Object.keys(PRESETS)) {
    const c = makeCupola(80, 10, { ...CLEAR, ...PRESETS[name], phase: 'day' }, { lat: 44.9, lon: -91.9 })
    stepCupola(c)
    expect(paintCupola(c).length).toBe(c.w * c.h)
  }
  const card = makeCupola(120, 17, { ...CLEAR, phase: 'day' }, undefined, { title: 'ORBIT' })
  expect(card.card?.hasTitle).toBe(true)
  expect(paintCupola(card).length).toBe(card.w * card.h)
})

// The Earth below shows the live weather under the station, wherever it is (#98).
test('the weather is fetched for the point under the station and drawn on the ground below', async () => {
  const at = Date.parse('2026-12-14T22:00:00Z')
  takeFix({ lat: 10, lon: -150, at })
  const here = station(at)
  const url = new URL(belowUrl(at))
  expect(Math.abs(Number(url.searchParams.get('latitude')) - here.lat) < 0.01).toBe(true)
  expect(Math.abs(Number(url.searchParams.get('longitude')) - here.lon) < 0.01).toBe(true)

  takeBelow(JSON.stringify({ current: { weather_code: 95, wind_speed_10m: 20, wind_gusts_10m: 50 } }))
  expect(weatherBelow()?.lightning).toBe('near')
  takeBelow('{"current":{}}')
  expect(weatherBelow()?.lightning).toBe('near')

  // With no location of your own, the weather under the station still changes the view.
  const earth = (sky: typeof CLEAR) => {
    setBelow(sky)
    const c = makeCupola(100, 10, { ...CLEAR, phase: 'day' }, undefined, { now: () => at })
    for (let i = 0; i < 12; i++) stepCupola(c, () => 0.5)
    return paintCupola(c).join(',')
  }
  const clear = earth({ ...CLEAR })
  expect(earth({ ...CLEAR, ...PRESETS['overcast'] })).not.toBe(clear)
  expect(earth({ ...CLEAR, ...PRESETS['snow'] })).not.toBe(clear)
  setBelow(undefined)

  // A weather picked to preview shows under the station at once, without a location.
  const preview = (name: string) => {
    const c = makeCupola(100, 10, { ...CLEAR, ...PRESETS[name], phase: 'day' }, undefined, { now: () => at, isPreview: true })
    for (let i = 0; i < 12; i++) stepCupola(c, () => 0.5)
    return paintCupola(c).join(',')
  }
  expect(preview('snow')).not.toBe(preview('clear'))
})
