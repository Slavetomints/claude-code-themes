import { expect, test } from 'claude-code/testing'

import { HALCYON } from '../hooks/cities/halcyon'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import { makeSkyline, paintSkyline, stepSkyline } from '../hooks/shared/skyline'
import { makePanorama, paintPanorama, stepPanorama } from '../hooks/panorama'

test('the skyline glows: trim, signs, screens, flying cars, searchlights', async () => {
  const s = makeSkyline(HALCYON, 100, 10, 'autumn', { ...CLEAR, phase: 'night' })
  expect(s.neon?.glow.length).toBeGreaterThan(50)
  expect(s.neon?.screens.length).toBeGreaterThan(1)
  expect(s.neon?.lanes.length).toBe(3)
  expect(s.neon?.lights.length).toBe(3)
})

// One test per time of day, so each stays well inside the test runner's time limit.
const WHEN = { dawn: 'at dawn', day: 'by day', dusk: 'at dusk', night: 'at night' } as const
for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
  test(`every weather paints ${WHEN[phase]}, on the skyline and the panorama`, { timeoutMs: 20000 }, async () => {
    for (const name of Object.keys(PRESETS)) {
      const cond = { ...CLEAR, ...PRESETS[name], phase }
      const s = makeSkyline(HALCYON, 80, 10, 'winter', cond)
      stepSkyline(s)
      expect(paintSkyline(s).length).toBe(s.w * s.h)
      const pano = makePanorama(HALCYON, 100, 16, 'HALCYON', 'winter', cond)
      stepPanorama(pano)
      expect(paintPanorama(pano).length).toBe(pano.w * pano.h)
    }
  })
}

test('the panorama carries the title, the hologram, the airship and the traffic', async () => {
  const p = makePanorama(HALCYON, 120, 17, 'HALCYON', 'summer', { ...CLEAR, phase: 'night' })
  expect(p.hasTitle).toBe(true)
  expect(p.lanes.length).toBe(5)
  expect(p.neon.length).toBeGreaterThan(200)
  expect(p.screens.length).toBeGreaterThan(0)
})
