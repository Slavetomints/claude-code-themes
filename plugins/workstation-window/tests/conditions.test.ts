import { expect, test } from 'claude-code/testing'

import { phaseAt, PRESETS, skyFromNws, skyFromWmo, skyFromWords } from '../hooks/shared/conditions'
import { driftFor, seasonOf } from '../hooks/shared/season'

// Real NWS textDescription values, and what the window should make of each.
const NWS: [string, Partial<ReturnType<typeof skyFromWords>>][] = [
  ['Clear', { cloud: 'clear', precip: 'none', lightning: 'none' }],
  ['Sunny', { cloud: 'clear' }],
  ['Fair', { cloud: 'clear' }],
  ['Mostly Clear', { cloud: 'partly' }],
  ['Partly Cloudy', { cloud: 'partly' }],
  ['A Few Clouds', { cloud: 'partly' }],
  ['Mostly Cloudy', { cloud: 'overcast' }],
  ['Cloudy', { cloud: 'overcast' }],
  ['Overcast', { cloud: 'overcast' }],
  ['Light Drizzle', { precip: 'drizzle', intensity: 'light' }],
  ['Drizzle', { precip: 'drizzle' }],
  ['Light Rain', { precip: 'rain', intensity: 'light' }],
  ['Rain', { precip: 'rain', intensity: 'moderate' }],
  ['Heavy Rain', { precip: 'rain', intensity: 'heavy' }],
  ['Rain Showers', { precip: 'rain' }],
  ['Light Freezing Rain', { precip: 'freezing', intensity: 'light' }],
  ['Freezing Drizzle', { precip: 'freezing' }],
  ['Ice Pellets', { precip: 'sleet' }],
  ['Sleet', { precip: 'sleet' }],
  ['Hail', { precip: 'hail' }],
  ['Snow Pellets', { precip: 'hail' }],
  ['Light Snow', { precip: 'snow', intensity: 'light' }],
  ['Snow', { precip: 'snow' }],
  ['Heavy Snow', { precip: 'snow', intensity: 'heavy' }],
  ['Snow Showers', { precip: 'snow' }],
  ['Snow Grains', { precip: 'snow' }],
  ['Flurries', { precip: 'snow', intensity: 'light' }],
  ['Blizzard', { precip: 'snow', intensity: 'heavy', wind: 'windy', isBlowing: true }],
  ['Blowing Snow', { precip: 'none', isBlowing: true, wind: 'windy' }],
  ['Light Snow and Blowing Snow', { precip: 'snow', isBlowing: true }],
  ['Rain and Snow', { precip: 'mix' }],
  ['Wintry Mix', { precip: 'mix' }],
  ['Thunderstorm', { precip: 'rain', lightning: 'near', cloud: 'overcast' }],
  ['Thunderstorms and Rain', { precip: 'rain', lightning: 'near' }],
  ['Thunderstorm and Heavy Rain', { precip: 'rain', intensity: 'heavy', lightning: 'near' }],
  ['Thunderstorms and Hail', { precip: 'hail', lightning: 'near' }],
  ['Thunderstorm in Vicinity', { precip: 'none', lightning: 'distant' }],
  ['Thunderstorm Rain Lightning', { precip: 'rain', intensity: 'moderate', lightning: 'near' }],
  ['T-storm Rain', { precip: 'rain', intensity: 'moderate', lightning: 'near' }],
  ['Light Rain and Fog/Mist', { precip: 'rain', intensity: 'light', haze: 'fog' }],
  ['Fog', { haze: 'fog' }],
  ['Freezing Fog', { haze: 'fog' }],
  ['Patches of Fog', { haze: 'mist' }],
  ['Fog/Mist', { haze: 'fog' }],
  ['Mist', { haze: 'mist' }],
  ['Haze', { haze: 'haze' }],
  ['Smoke', { haze: 'smoke' }],
  ['Dust', { haze: 'dust' }],
  ['Blowing Dust', { haze: 'dust', isBlowing: true }],
  ['Sand', { haze: 'dust' }],
  ['Duststorm', { haze: 'dust', isBlowing: true, wind: 'windy' }],
  ['Volcanic Ash', { haze: 'ash' }],
  ['Breezy', { wind: 'breezy' }],
  ['Windy', { wind: 'windy' }],
  ['Squalls', { wind: 'windy', intensity: 'heavy' }],
  ['Funnel Cloud', { isFunnel: true, cloud: 'overcast' }],
  ['Tornado', { isFunnel: true }],
]

test('every NWS weather description maps to what the window shows', async () => {
  for (const [text, want] of NWS) expect({ text, ...skyFromWords(text.toLowerCase()) }).toMatchObject({ text, ...want })
})

test('presentWeather fills in what the text leaves out', async () => {
  const sky = skyFromNws('', [{ intensity: 'heavy', modifier: null, weather: 'rain' }, { intensity: null, modifier: null, weather: 'thunderstorms' }], [], 50)
  expect(sky).toMatchObject({ precip: 'rain', intensity: 'heavy', lightning: 'near', wind: 'windy' })
  expect(skyFromNws('', [], [{ amount: 'BKN' }])).toMatchObject({ cloud: 'overcast', precip: 'none' })
})

test('storms show only when a storm is reported', async () => {
  for (const text of ['Clear', 'Rain', 'Heavy Snow', 'Fog', 'Windy']) expect(skyFromWords(text.toLowerCase()).lightning).toBe('none')
})

test('every WMO code outside the US maps too', async () => {
  for (const code of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]) {
    expect(skyFromWmo(code)).toBeDefined()
  }
  expect(skyFromWmo(95).lightning).toBe('near')
  expect(skyFromWmo(66).precip).toBe('freezing')
})

test('what drifts past follows what falls, then the season', async () => {
  const at = (precip: string, phase = 'day', isBlowing = false, haze = 'none') => ({ precip, phase, isBlowing, haze })
  expect(driftFor('summer', at('snow'))).toBe('snow')
  expect(driftFor('winter', at('none'))).toBe('none')
  expect(driftFor('winter', at('rain'))).toBe('rain')
  expect(driftFor('summer', at('none', 'night'))).toBe('firefly')
  expect(driftFor('summer', at('none', 'day'))).toBe('butterfly')
  expect(driftFor('autumn', at('none', 'day', true, 'dust'))).toBe('dust')
  for (const name of Object.keys(PRESETS)) expect(PRESETS[name]).toBeDefined()
})

test('the sun: noon is day, midnight is night', async () => {
  // Bozeman, Montana, 2026-06-21: about 19:00 UTC is local noon, 07:00 UTC is local midnight.
  expect(phaseAt(45.68, -111.04, Date.UTC(2026, 5, 21, 19))).toBe('day')
  expect(phaseAt(45.68, -111.04, Date.UTC(2026, 5, 21, 7))).toBe('night')
})

test('the season follows your hemisphere', async () => {
  const january = new Date(2026, 0, 15)
  expect(seasonOf(january, 45)).toBe('winter')
  expect(seasonOf(january, -33.9)).toBe('summer')
  expect(seasonOf(new Date(2026, 3, 15), -33.9)).toBe('autumn')
  expect(seasonOf(january)).toBe('winter')
})
