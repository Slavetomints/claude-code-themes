// The info box's parsing, in shared/info.ts: what the weather location finds, and the branch.
import { expect, test } from 'claude-code/testing'

import { gridFrom, placeFrom, repoFromStatus } from '../hooks/shared/info'

// Open-Meteo's geocoding reply, trimmed to the fields it sends for each place, in the order
// it ranks them (by population).
const place = (name: string, latitude: number, longitude: number, country_code: string, country: string, admin1: string) => ({
  id: Math.round(latitude * 1000),
  name,
  latitude,
  longitude,
  elevation: 10,
  feature_code: 'PPLA2',
  country_code,
  timezone: 'UTC',
  population: 1000,
  country,
  admin1,
})

const reply = (...results: ReturnType<typeof place>[]) => JSON.stringify({ results, generationtime_ms: 0.5 })

const PORTLANDS = reply(
  place('Portland', 45.52345, -122.67621, 'US', 'United States', 'Oregon'),
  place('Portland', 43.66147, -70.25533, 'US', 'United States', 'Maine'),
  place('Portland', -38.34174, 141.60421, 'AU', 'Australia', 'Victoria'),
)

const PARIS_TOWNS = reply(
  place('Paris', 48.85341, 2.3488, 'FR', 'France', 'Île-de-France'),
  place('Paris', 33.66094, -95.55551, 'US', 'United States', 'Texas'),
)

test('a US state code finds the town in that state', () => {
  expect(placeFrom(PORTLANDS, 'ME')).toEqual({ lat: 43.66147, lon: -70.25533, name: 'Portland' })
  expect(placeFrom(PORTLANDS, 'or')).toEqual({ lat: 45.52345, lon: -122.67621, name: 'Portland' })
  expect(placeFrom(PARIS_TOWNS, 'TX')).toEqual({ lat: 33.66094, lon: -95.55551, name: 'Paris' })
})

test('a country code matches exactly, and a name by its start', () => {
  expect(placeFrom(PORTLANDS, 'AU')?.lat).toBe(-38.34174)
  expect(placeFrom(PARIS_TOWNS, 'FR')?.lat).toBe(48.85341)
  expect(placeFrom(PARIS_TOWNS, 'Texas')?.lat).toBe(33.66094)
  expect(placeFrom(PORTLANDS, 'Austr')?.lat).toBe(-38.34174)
  expect(placeFrom(PORTLANDS, 'Maine')?.lat).toBe(43.66147)
})

test('no qualifier, or one that matches nothing, takes the first result', () => {
  expect(placeFrom(PORTLANDS, '')?.lat).toBe(45.52345)
  expect(placeFrom(PORTLANDS, 'Narnia')?.lat).toBe(45.52345)
  expect(placeFrom(JSON.stringify({ generationtime_ms: 0.3 }), 'ME')).toBeUndefined()
})

// `git status --porcelain=v1 --branch` output, as git prints it.
const branchOf = (stdout: string) => repoFromStatus(stdout, 'yarlint').branch

test('the branch name keeps its dots and slashes', () => {
  expect(branchOf('## main...origin/main [ahead 2]\n M hooks/x.ts\n')).toBe('main')
  expect(branchOf('## release/v1.2...origin/release/v1.2\n')).toBe('release/v1.2')
  expect(branchOf('## v2.0-hotfix...origin/v2.0-hotfix [behind 1]\n')).toBe('v2.0-hotfix')
  expect(branchOf('## feat/v1.4.0\n')).toBe('feat/v1.4.0')
  expect(branchOf('## No commits yet on fix.dots\n')).toBe('fix.dots')
})

test('a detached checkout says so', () => {
  expect(branchOf('## HEAD (no branch)\n M hooks/x.ts\n')).toBe('detached')
  expect(branchOf('')).toBe('detached')
})

test('ahead, behind and changes come through with the branch', () => {
  expect(repoFromStatus('## v1.2...origin/v1.2 [ahead 1, behind 2]\n?? new.ts\n', 'yarlint')).toEqual({
    name: 'yarlint',
    branch: 'v1.2',
    isDirty: true,
    ahead: 1,
    behind: 2,
  })
})

// NWS's /points reply, trimmed to the grid fields.
const points = (properties: Record<string, unknown> | null) => JSON.stringify({ '@context': [], type: 'Feature', properties })

test('the NWS grid comes from the /points reply, and only whole', () => {
  expect(gridFrom(points({ gridId: 'TFX', gridX: 100, gridY: 50 }))).toEqual({ id: 'TFX', x: 100, y: 50 })
  expect(gridFrom(points({ gridId: 'TFX', gridX: 0, gridY: 0 }))).toEqual({ id: 'TFX', x: 0, y: 0 })
  expect(gridFrom(points({ gridId: 'TFX', gridX: null, gridY: null }))).toBeUndefined()
  expect(gridFrom(points({ gridId: null, gridX: 100, gridY: 50 }))).toBeUndefined()
  expect(gridFrom(points({ gridId: 'TFX' }))).toBeUndefined()
  expect(gridFrom(points(null))).toBeUndefined()
})
