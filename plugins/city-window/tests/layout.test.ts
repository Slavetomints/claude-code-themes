import { expect, test } from 'claude-code/testing'

import { CHICAGO } from '../hooks/cities/chicago'
import { CLEAR, PRESETS } from '../hooks/shared/conditions'
import type { Conditions } from '../hooks/shared/conditions'
import { makeSkyline } from '../hooks/shared/skyline'
import type { Season } from '../hooks/shared/season'

// The city stays the same city whatever the weather, season or hour (#99), Chicago as much as Halcyon: only the sky,
// the light and what falls change, never where the towers and their signs stand.
const layout = (season: Season, cond: Conditions) => {
  const s = makeSkyline(CHICAGO, 100, 10, season, cond)
  return JSON.stringify({ windows: s.windows, screens: s.neon?.screens.map(k => [k.x0, k.y0, k.x1, k.y1]) })
}

test('the skyline keeps its layout through any weather, season or hour', async () => {
  const clear = layout('summer', { ...CLEAR, phase: 'day' })
  for (const name of Object.keys(PRESETS)) expect(layout('summer', { ...CLEAR, ...PRESETS[name], phase: 'day' })).toBe(clear)
  for (const phase of ['dawn', 'dusk', 'night'] as const) expect(layout('summer', { ...CLEAR, phase })).toBe(clear)
  for (const season of ['winter', 'spring', 'autumn'] as const) expect(layout(season, { ...CLEAR, wind: 'windy', phase: 'night' })).toBe(clear)
})
