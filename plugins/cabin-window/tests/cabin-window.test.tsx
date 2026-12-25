import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'

const band = (bodyColumns: number, maxRows = 20, isCollapsed = false) =>
  ({
    component: 'AbovePrompt',
    props: {
      hasSurvey: false,
      isCollapsed,
      isWorking: false,
      maxRows,
      bodyColumns,
      scroll: { offset: 0, bodyRows: maxRows },
      view: {},
    },
  }) as const

// Stands in for the engine beneath the mod: settings, another mod's row, and blits.
const engine = (on: On, settings: Record<string, unknown> = { theme: 'dark' }) => {
  const blits: string[] = []
  on('settings.read', () => ({ value: settings }))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>row from below</Text>
  })
  on('ui.blit', ($, e) => {
    if ('cells' in e && typeof e.cells === 'string') blits.push(e.cells)
    return { value: {} }
  })
  return blits
}

test('draws the window above whatever sits below it', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...band(100) })
  const win = await ui.find({ type: 'Raster' })
  expect(win?.props).toMatchObject({ key: 'view', columns: 100, rows: 10 })
  expect(atob(String(win?.props.cells)).length).toBe(100 * 10 * 12)
  expect(await ui.find({ type: 'Text', text: 'row from below' })).toBeDefined()
})

test('shrinks on a short terminal and steps aside on a tiny one', async ($, on) => {
  engine(on)
  const short = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...band(80, 8) })
  expect((await short.find({ type: 'Raster' }))?.props).toMatchObject({ rows: 7 })
  await short.unmount()

  const tiny = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...band(80, 5) })
  expect(await tiny.find({ type: 'Raster' })).toBeUndefined()
  expect(await tiny.find({ type: 'Text', text: 'row from below' })).toBeDefined()
})

test('snow falls on a timer', { options: { weather: 'snow', timeOfDay: 'night' } }, async ($, on) => {
  const clock = mock.clock(on)
  const blits = engine(on)
  await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...band(60) })
  await clock.advance(120 * 3)
  expect(blits.length).toBe(3)
  expect(new Set(blits).size).toBeGreaterThan(1)
})

test('holds still for reduced motion', async ($, on) => {
  const clock = mock.clock(on)
  const blits = engine(on, { theme: 'dark', prefersReducedMotion: true })
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...band(60) })
  await clock.advance(120 * 3)
  expect(blits.length).toBe(0)
  expect(await ui.find({ type: 'Raster' })).toBeDefined()
})

test('leaves the desktop app alone', async ($, on) => {
  engine(on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'desktop', ...band(100) })
  expect(await ui.find({ type: 'Raster' })).toBeUndefined()
})

const placed = (columns: number, onScreen: { first: number; last: number; of: number } | null = { first: 0, last: 15, of: 16 }) =>
  ({
    component: 'Placed',
    viewport: { columns, rows: 40 },
    props: { id: 'welcome', plugin: 'cabin-window', onScreen },
  }) as const

const fetched: string[] = []

/** What `git status` exits with: 0, or 128 once the test breaks it. */
const git = { exitCode: 0 }

/** startSession's geocoder: it finds Bozeman, finds nothing, or is down. */
type Geocoder = 'found' | 'none' | 'down'

const startSession = async ($: Engine, on: On, geocoder: Geocoder = 'found') => {
  const places: string[] = []
  fetched.length = 0
  git.exitCode = 0
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('session.version', () => ({ value: { version: '2.1.329', base: '2.1.329' } }))
  on('session.model', () => ({ value: 'Opus 5.5' }))
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('env.get', () => ({ value: '/home/mints' }))
  on('process.run', (_, e) =>
    e.argv[0] === 'date'
      ? { value: { exitCode: 0, stdout: '-0600\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
      : git.exitCode === 0
        ? { value: { exitCode: 0, stdout: '## main...origin/main [ahead 2]\n M hooks/x.ts\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
        : {
            value: {
              exitCode: git.exitCode,
              stdout: '',
              stderr: "fatal: Unable to create '/home/mints/code/yarlint/.git/index.lock': File exists.\n",
              isStdoutTruncated: false,
              isStderrTruncated: false,
            },
          },
  )
  on('session.repo', () => ({ value: { root: '/home/mints/code/yarlint', remote: null, internal: false, name: 'yarlint' } }))
  on('session.usage', () => ({
    value: {
      startedAt: 0,
      context: { window: 200000 },
      rateLimits: [
        { kind: 'five_hour', percentUsed: 38, resetsAt: new Date(Date.now() + 3600_000).toISOString() },
        { kind: 'seven_day', percentUsed: 85 },
      ],
      cost: { usd: 0.42 },
    },
  }))
  on('http.fetch', (_, e) => {
    fetched.push(e.url)
    if (e.url.includes('geocoding') && geocoder === 'down') {
      return { value: { status: 503, ok: false, headers: {}, text: '<html><body>503 Service Unavailable</body></html>' } }
    }
    if (e.url.includes('geocoding') && geocoder === 'none') {
      return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ generationtime_ms: 0.4 }) } }
    }
    return {
    value: {
      status: 200,
      ok: true,
      headers: {},
      text: e.url.includes('geocoding')
        ? JSON.stringify({ results: [{ name: 'Bozeman', latitude: 45.68, longitude: -111.04, admin1: 'Montana', country_code: 'US' }] })
        : e.url.includes('api.weather.gov/points')
          ? JSON.stringify({
              properties: {
                gridId: 'TFX',
                gridX: 100,
                gridY: 50,
                observationStations: 'https://api.weather.gov/gridpoints/TFX/100,50/stations',
              },
            })
          : e.url.endsWith('/stations')
            ? JSON.stringify({ features: [{ properties: { stationIdentifier: 'KBZN' } }] })
            : e.url.includes('/observations/latest')
              ? JSON.stringify({
                  properties: {
                    textDescription: 'Light Snow',
                    temperature: { value: -11.1 },
                    windSpeed: { value: 9 },
                    presentWeather: [{ intensity: 'light', modifier: null, weather: 'snow' }],
                    cloudLayers: [{ amount: 'OVC' }],
                  },
                })
              : // Open-Meteo, if NWS fell through: other numbers, so the card shows which answered.
                JSON.stringify({ current: { temperature_2m: 40.2, weather_code: 3 } }),
    },
  }
  })
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('ui.place', (_, e) => {
    places.push(e.id)
    return { value: { isPlaced: true, requestId: 'card-1' } }
  })
  await $.session.start({ cwd: '/home/mints/code/yarlint', surface: 'terminal', isInteractive: true })
  return places
}

test('places a welcome card with the art, title and session info', async ($, on) => {
  mock.clock(on)
  engine(on)
  const places = await startSession($, on)
  expect(places).toEqual(['welcome'])

  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(120) })
  // Full width, less one column; 15 rows at that width, the name drawn in the art.
  expect((await ui.find({ type: 'Raster' }))?.props).toMatchObject({ key: 'card', columns: 119, rows: 17 })
  expect(await ui.find({ type: 'Text', text: /CABIN/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'Claude Code' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' v2.1.329' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'Opus 5.5' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '~/code/yarlint' })).toBeDefined()
})

/** /welcome, typed at the prompt. */
const typedWelcome = { command: 'welcome', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 120 } } as const

test('/welcome says what to do when the theme that should show is on but not loaded', async ($, on) => {
  mock.clock(on)
  // Switched on and picked after this session started, so the cabin steps back for a theme that isn't here.
  engine(on, { theme: 'custom:lighthouse', enabledPlugins: { 'cabin-window@slavetomints-themes': true, 'lighthouse-window@slavetomints-themes': true } })
  const places = await startSession($, on)
  expect(places).toEqual([])
  const answer = await $.command.run(typedWelcome)
  expect(answer).toMatchObject({ text: "lighthouse-window should be showing, but it isn't loaded in this session. Run /reload-plugins to load it." })
  expect(places).toEqual([])
})

test('/welcome places another card when this theme is showing', async ($, on) => {
  mock.clock(on)
  engine(on, { theme: 'custom:cabin', enabledPlugins: { 'cabin-window@slavetomints-themes': true } })
  const places = await startSession($, on)
  expect(await $.command.run(typedWelcome)).toMatchObject({ text: 'Welcome card below.' })
  expect(places).toEqual(['welcome', 'welcome-1'])
})

test('a big terminal gets a taller card', async ($, on) => {
  mock.clock(on)
  engine(on)
  await startSession($, on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(240) })
  expect((await ui.find({ type: 'Raster' }))?.props).toMatchObject({ columns: 239, rows: 26 })
})

test('the name moves to the info line, then the art goes, as the terminal narrows', async ($, on) => {
  mock.clock(on)
  engine(on)
  await startSession($, on)
  const mid = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(70) })
  expect(await mid.find({ type: 'Raster' })).toBeDefined()
  expect(await mid.find({ type: 'Text', text: /CABIN/ })).toBeDefined()
  await mid.unmount()

  const narrow = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(50) })
  expect(await narrow.find({ type: 'Raster' })).toBeUndefined()
  expect(await narrow.find({ type: 'Text', text: /CABIN/ })).toBeDefined()
})

test('the card stops animating once scrolled away', async ($, on) => {
  const clock = mock.clock(on)
  const blits = engine(on)
  await startSession($, on)
  await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(120, null) })
  await clock.advance(120 * 3)
  expect(blits.length).toBe(0)
})

test('no card for a headless run', async ($, on) => {
  engine(on)
  const places: string[] = []
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.place', (_, e) => {
    places.push(e.id)
    return { value: { isPlaced: true, requestId: 'x' } }
  })
  await $.session.start({ cwd: '/', surface: null, isInteractive: false })
  expect(places).toEqual([])
})

test('the info lines: effort, repo, time, weather, cost and limits', { options: { weatherLocation: 'Bozeman, Montana' } }, async ($, on) => {
  mock.clock(on)
  engine(on, { theme: 'dark', effortLevel: 'high' })
  await startSession($, on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await ui.find({ type: 'Text', text: 'high' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'main' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' ↑2' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /^(1[0-2]|[1-9]):\d\d(am|pm)$/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '12°F' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' light snow' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' in Bozeman' })).toBeDefined()
  // The weather came from the NWS station nearest Bozeman, by its grid, not from Open-Meteo.
  expect(fetched).toContain('https://api.weather.gov/gridpoints/TFX/100,50/stations')
  expect(fetched).toContain('https://api.weather.gov/stations/KBZN/observations/latest')
  expect(fetched.some(url => url.includes('api.open-meteo.com/v1/forecast'))).toBe(false)
  expect(await ui.find({ type: 'Text', text: '$0.42' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: ' 38%' })).toBeDefined()
  expect((await ui.find({ type: 'Text', text: '███████' }))?.props).toMatchObject({ color: 'error' })
})

test('a git status that fails after a turn drops the branch from the card', async ($, on) => {
  mock.clock(on)
  engine(on)
  on('turn.complete', (_, e) => ({ text: e.answer }))
  await startSession($, on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await ui.find({ type: 'Text', text: 'main' })).toBeDefined()
  await ui.unmount()

  git.exitCode = 128
  await $.turn.complete({ answer: 'Done.', durationMs: 1200, isAborted: false, turnId: 'turn-2', reason: 'answer' })
  const after = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await after.find({ type: 'Text', text: 'main' })).toBeUndefined()
  expect(await after.find({ type: 'Text', text: ' ↑2' })).toBeUndefined()
})

test('a geocoder outage says the weather is unavailable, not that the place is wrong', { options: { weatherLocation: 'Bozeman, Montana' } }, async ($, on) => {
  mock.clock(on)
  engine(on)
  await startSession($, on, 'down')
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await ui.find({ type: 'Text', text: /weather unavailable/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /no place called/ })).toBeUndefined()
})

test("a place the geocoder doesn't know says so", { options: { weatherLocation: 'Nowhere, Narnia' } }, async ($, on) => {
  mock.clock(on)
  engine(on)
  await startSession($, on, 'none')
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await ui.find({ type: 'Text', text: /no place called "Nowhere, Narnia"/ })).toBeDefined()
})

test('no weather location: a hint, and nothing sent anywhere', async ($, on) => {
  mock.clock(on)
  engine(on)
  await startSession($, on)
  const ui = await $.ui.mount({ plugin: 'cabin-window', surface: 'terminal', ...placed(160) })
  expect(await ui.find({ type: 'Text', text: /weather location/ })).toBeDefined()
  expect(fetched).toEqual([])
})
