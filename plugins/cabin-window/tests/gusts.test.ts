import { expect, test } from 'claude-code/testing'

import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { rng } from '../hooks/shared/pixels'
import { makeGusts, makeSkyWeather, moveGusts, stepSkyWeather } from '../hooks/shared/weather-fx'

// Wind lines restart off the edge at an offset that must not come from Math.random, or the
// same scene draws differently on every run and the previews never settle (#285).
test('the wind lines move the same way every time the same scene runs', async () => {
  const run = () => {
    const w = 200
    const base = new Uint32Array(w * 40)
    const sky = new Uint8Array(w * 40).fill(1)
    const s = makeSkyWeather({ ...CLEAR, ...PRESETS.windy, phase: 'day' }, base, sky, w, 0, w, 0, 30, 2, false, rng(3))
    const loose = makeGusts(6, rng(4), w, 0, 30, 2)
    for (let i = 0; i < 400; i++) {
      stepSkyWeather(s)
      moveGusts(loose, w)
    }
    return JSON.stringify([s.gusts.map(g => g.x), loose.map(g => g.x)])
  }
  expect(run()).toBe(run())
})
