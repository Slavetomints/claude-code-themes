import { expect, test } from 'claude-code/testing'

import { sharedOption } from '../hooks/shared/theme'

const settings = (configs: Record<string, Record<string, unknown>>) => ({
  pluginConfigs: Object.fromEntries(Object.entries(configs).map(([id, options]) => [id, { options }])),
})

test('a location set on one theme applies to the others', async () => {
  const s = settings({ 'campfire-window@slavetomints-themes': { weatherLocation: 'Bozeman, Montana', title: 'MINTS' } })
  expect(sharedOption(s, 'cabin-window', 'weatherLocation')).toBe('Bozeman, Montana')
  expect(sharedOption(s, 'cabin-window', 'title')).toBe('MINTS')
})

test("a theme's own value wins over its siblings'", async () => {
  const s = settings({
    'campfire-window@slavetomints-themes': { title: 'MINTS' },
    'cabin-window@slavetomints-themes': { title: 'CABIN' },
  })
  expect(sharedOption(s, 'cabin-window', 'title')).toBe('CABIN')
  expect(sharedOption(s, 'train-window', 'title')).toBe('CABIN')
})

test('nothing set anywhere, or only outside the collection, means no value', async () => {
  expect(sharedOption({}, 'cabin-window', 'weatherLocation')).toBe(undefined)
  const s = settings({
    'some-other@elsewhere': { weatherLocation: 'Paris' },
    'neon-window@slavetomints-themes': { weatherLocation: '   ' },
  })
  expect(sharedOption(s, 'cabin-window', 'weatherLocation')).toBe(undefined)
})
