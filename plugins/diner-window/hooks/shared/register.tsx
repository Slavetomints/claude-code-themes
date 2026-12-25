// The module every theme loads (its hooks/hooks.json names this file): the view above the
// prompt, the welcome card and its info box, /welcome, the season and its color theme, the
// weather and the sun. The theme itself (its drawings, colors and place) comes from the
// plugin's own hooks/spec.tsx, imported as `../spec`; at the repo root, spec.tsx stands in
// for it so this file type-checks there too.
// Every call on the engine is in this one file, written out where it's made, so the Claude
// directory's scan can read what the mod runs, fetches and writes; the parsing and drawing
// it calls are plain functions in the files beside it.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { EngineInterface, Register } from 'claude-code'

import { specFor } from '../spec'
import { CLEAR, conditionsKey, phaseAt, phaseByClock, PRESETS } from './conditions'
import type { Conditions, Phase, Sky } from './conditions'
import {
  clockText,
  coordsFrom,
  dateText,
  emptyInfo,
  gridFrom,
  limitsFrom,
  nwsFrom,
  nwsPoint,
  offsetFromDate,
  openMeteoFrom,
  placeFrom,
  placeParts,
  repoFromStatus,
  STATION_KEY,
  stationFrom,
  toF,
  WEATHER_KEY,
  WEATHER_TTL,
  zoneOffset,
} from './info'
import type { Info, Weather } from './info'
import { makePace } from './pace'
import { resolveSeason } from './season'
import type { Season } from './season'
import { dueToShow, isShowing, sharedOption } from './theme'
import type { Drawing, Home, Live, ThemeSpec, Where } from './theme'

const FRAME_MS = 120
const INFO_MS = 30_000
const WEATHER_MS = 15 * 60_000
const PHASES: readonly string[] = ['night', 'dawn', 'day', 'dusk']
// Tallest first; the band takes the first that fits and draws nothing below the last.
const HEIGHTS = [10, 7]
const CARD_ID = 'welcome'
const BAR_CELLS = 8
const LABEL_W = 7
// Nerd Font branch glyph, same one the status line uses.
const BRANCH = ''

const tempColor = (f: number) =>
  f <= 15 ? '#8fb3d9' : f <= 35 ? '#cfe3f5' : f <= 60 ? '#b5c99a' : f <= 80 ? '#e9c46a' : '#e57a6e'

const baseName = (path: string) => path.split('/').filter(Boolean).pop() ?? path

type View = { requestId: string; columns: number; rows: number; key: string; drawing: Drawing; cells: string }

type State = {
  view: View | undefined
  card: Drawing | undefined
  cardCells: string
  cardRequestId: string | undefined
  isCardOnScreen: boolean
  info: Info
  place: string
  isCelsius: boolean
  isAnimating: boolean
  isInfoTicking: boolean
  /** Whether the live feeds' timers are running; they start once per load, not per conversation. */
  isLive: boolean
  shownMinute: string
  isStill: boolean
  isBandHidden: boolean
  season: Season
  seasonOption: unknown
  /** What it's like outside, and its key, which redraws the art when it changes. */
  cond: Conditions
  /** The season and the conditions the card was last drawn for. */
  cardKey: string | undefined
  weatherOption: unknown
  timeOption: unknown
  /** `mine` shows a real place on your own clock; anything else, on its own. */
  clockOption: unknown
  title: string
  spec: ThemeSpec
  /** Whether this theme is the one showing: its color theme is picked in /theme. */
  isActive: boolean
}

/** Re-reads whether this theme is showing; redraws when that changed. */
async function checkShowing($: EngineInterface, st: State) {
  const showing = isShowing(await $.settings.read(), st.spec)
  if (showing === st.isActive) return
  st.isActive = showing
  $.ui.invalidate('ui.render')
}

// One timer drives both the window band and the welcome card. The next tick is only counted from
// the end of this one, so a slow frame comes late; the pace makes up its steps.
function startClock($: EngineInterface, st: State) {
  if (st.isAnimating) return
  st.isAnimating = true
  let frames = 0
  const pace = makePace(FRAME_MS)
  $.clock.every(FRAME_MS, () => {
    const steps = pace(Date.now())
    // Every couple of seconds: has /theme picked another theme, or this one?
    if (++frames % 16 === 0) void checkShowing($, st)
    if (st.isStill || !st.isActive) return
    const view = st.view
    if (view && !st.isBandHidden) {
      for (let i = 0; i < steps; i++) view.drawing.step()
      view.cells = view.drawing.cells()
      void $.ui.blit({ requestId: view.requestId, key: 'view', cells: view.cells })
    }
    if (st.card && st.cardRequestId && st.isCardOnScreen) {
      for (let i = 0; i < steps; i++) st.card.step()
      st.cardCells = st.card.cells()
      void $.ui.blit({ requestId: st.cardRequestId, key: 'card', cells: st.cardCells })
    }
  })
}

/** A real place's offset from UTC in minutes, daylight saving included. */
const placeOffset = (home: Home, ms: number) => zoneOffset(home.timeZone, ms) ?? Math.round(home.lon / 15) * 60

/** Whether the card's clock shows a real place's own time (and says so). */
const isPlaceClock = (st: State) => st.spec.home !== undefined && st.clockOption !== 'mine'

/** Minutes east of UTC on the clock the card shows. */
const shownOffset = (st: State, ms: number) => (isPlaceClock(st) ? placeOffset(st.spec.home!, ms) : st.info.utcOffset)

/** Where the theme's sky is: its own place, or the weather location. */
const whereOf = (st: State): Where | undefined => {
  if (st.spec.home) return { lat: st.spec.home.lat, lon: st.spec.home.lon }
  const w = st.info.weather
  return w ? { lat: w.lat, lon: w.lon } : undefined
}

/**
 * What it's like outside: the weather NWS last reported (or the `weather` option's preset),
 * at the hour the sun says for your coordinates (or the clock, with no location set, or the
 * `timeOfDay` option).
 */
function readConditions(st: State): Conditions {
  const now = Date.now()
  const w = st.info.weather
  const where = whereOf(st)
  // On your clock, a real place keeps your hours: its sun as it stands when its own wall
  // clock reads what yours does.
  const home = st.spec.home
  const at = home && st.clockOption === 'mine' ? now + (st.info.utcOffset - placeOffset(home, now)) * 60_000 : now
  const phase: Phase =
    typeof st.timeOption === 'string' && PHASES.includes(st.timeOption)
      ? (st.timeOption as Phase)
      : where
        ? phaseAt(where.lat, where.lon, at)
        : phaseByClock(now, st.info.utcOffset)
  const preset = typeof st.weatherOption === 'string' ? PRESETS[st.weatherOption] : undefined
  const sky = preset ? { ...CLEAR, ...preset } : (w?.sky ?? CLEAR)
  return { ...sky, phase }
}

/** Re-reads the conditions; true when they changed, so the art should redraw. */
function updateConditions(st: State) {
  const next = readConditions(st)
  if (conditionsKey(next) === conditionsKey(st.cond)) return false
  st.cond = next
  return true
}

// A slower timer for the words: the clock each minute, the weather every quarter hour.
function startInfoClock($: EngineInterface, st: State) {
  if (st.isInfoTicking) return
  st.isInfoTicking = true
  let sinceWeather = 0
  $.clock.every(INFO_MS, async () => {
    sinceWeather += INFO_MS
    let isChanged = false
    if (sinceWeather >= WEATHER_MS) {
      sinceWeather = 0
      await readWeather($, st.info, st.place, true, st.spec.home?.name)
      isChanged = true
    }
    // Dusk comes on its own time, between weather reports.
    if (updateConditions(st)) isChanged = true
    const minute = clockText(Date.now(), shownOffset(st, Date.now()))
    if (minute !== st.shownMinute) isChanged = true
    if (isChanged) $.ui.invalidate('ui.render')
  })
}

const tildePath = (path: string, home: string | undefined) =>
  home && (path === home || path.startsWith(`${home}/`)) ? `~${path.slice(home.length)}` : path

/**
 * The one file a theme writes. Writes the place's color theme for the season to ~/.claude/themes/<slug>.json, from the
 * plugin's palettes/<season>.json, when what's there differs. One theme per place, so
 * /theme lists "Chicago" or "Cabin" once and its colors follow the season.
 */
async function wearSeason($: EngineInterface, home: string | undefined, spec: ThemeSpec, season: Season) {
  if (!home) return
  try {
    const palette = JSON.parse(await $.fs.read(`${$.plugin.root}/palettes/${season}.json`)) as Record<string, unknown>
    const text = `${JSON.stringify({ ...palette, name: spec.colorTheme.name }, null, 2)}\n`
    const slug = spec.colorTheme.slug
    if ((await $.fs.exists(`${home}/.claude/themes/${slug}.json`)) && (await $.fs.read(`${home}/.claude/themes/${slug}.json`)) === text) return
    await $.fs.write(`${home}/.claude/themes/${slug}.json`, text)
  } catch (error) {
    $.ui.log(`${spec.plugin}: could not write the ${spec.colorTheme.name} color theme: ${String(error)}`)
  }
}

// Fetches each live source now, then on its own clock.
async function startLive($: EngineInterface, st: State) {
  if (st.isLive) return
  st.isLive = true
  for (const source of st.spec.live ?? []) {
    await pull($, source)
    $.clock.every(source.everyMs, () => pull($, source))
  }
}

async function pull($: EngineInterface, source: Live) {
  try {
    const url = typeof source.url === 'function' ? source.url() : source.url
    const res = await $.http.fetch(url, { headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)' } })
    if (res.ok) source.take(res.text)
  } catch {
    // Offline or the service is down: the theme keeps what it had, or its own fallback.
  }
}

const barColor = (percent: number) => (percent >= 80 ? 'error' : percent >= 50 ? 'warning' : 'success')


// What the info box shows, read through the engine. The parsing is in info.ts.

async function readClock($: EngineInterface, info: Info) {
  try {
    const { exitCode, stdout } = await $.process.run(['date', '+%z'], { timeoutMs: 5000 })
    const offset = exitCode === 0 ? offsetFromDate(stdout) : undefined
    if (offset !== undefined) info.utcOffset = offset
  } catch {
    // No `date` on the host: the clock reads UTC.
  }
}

async function readRepo($: EngineInterface, info: Info) {
  try {
    const repo = await $.session.repo()
    if (!repo) {
      info.repo = undefined
      return
    }
    const { exitCode, stdout } = await $.process.run(['git', 'status', '--porcelain=v1', '--branch'], { cwd: repo.root, timeoutMs: 5000 })
    // A failed status (a held index.lock, a broken repo) shows no branch rather than an old one.
    if (exitCode !== 0) {
      info.repo = undefined
      return
    }
    info.repo = repoFromStatus(stdout, repo.name ?? repo.root.split('/').pop() ?? '')
  } catch {
    info.repo = undefined
  }
}

async function readUsage($: EngineInterface, info: Info) {
  try {
    const usage = await $.session.usage()
    info.costUsd = usage.cost?.usd
    info.isCostApprox = usage.cost?.hasUnknownPrice === true
    info.limits = limitsFrom(usage.rateLimits, Date.now(), info.utcOffset)
  } catch {
    // Keep what was there.
  }
}

/**
 * The latest observation from the National Weather Service station nearest to (lat, lon):
 * /points names the forecast office and grid square, its station list's first is the
 * closest, and that station's latest observation says what the sky is doing. The station is
 * kept across sessions. Undefined outside the US. NWS asks every client to name itself; the
 * User-Agent names the mod and nothing about whoever runs it.
 */
async function readNws($: EngineInterface, lat: number, lon: number) {
  const at = nwsPoint(lat, lon)
  let station = (await $.store.get(STATION_KEY)) as { at: string; id: string } | undefined
  if (station?.at !== at) {
    const point = await $.http.fetch(`https://api.weather.gov/points/${at}`, {
      headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)', Accept: 'application/geo+json' },
    })
    if (!point.ok) return undefined
    const grid = gridFrom(point.text)
    if (!grid) return undefined
    const list = await $.http.fetch(`https://api.weather.gov/gridpoints/${encodeURIComponent(grid.id)}/${grid.x},${grid.y}/stations`, {
      headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)', Accept: 'application/geo+json' },
    })
    if (!list.ok) return undefined
    const id = stationFrom(list.text)
    if (!id) return undefined
    station = { at, id }
    await $.store.set(STATION_KEY, station)
  }
  const obs = await $.http.fetch(`https://api.weather.gov/stations/${station.id}/observations/latest`, {
    headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)', Accept: 'application/geo+json' },
  })
  if (!obs.ok) return undefined
  return nwsFrom(obs.text)
}

/**
 * Reads the weather at `place` (a town, or "lat,lon"), from NWS first and Open-Meteo (no
 * account, no key) where NWS has no station or no temperature. Only the place you name leaves
 * the machine; nothing guesses where you are. Cached across sessions. `label` names it on the
 * card when `place` is coordinates, like a city theme's own city.
 */
async function readWeather($: EngineInterface, info: Info, place: string, isForced = false, label?: string) {
  const wanted = place.trim()
  if (!wanted) {
    info.weather = undefined
    info.weatherNote = 'set a weather location in /config'
    return
  }
  const cached = (await $.store.get(WEATHER_KEY)) as (Weather & { query: string }) | undefined
  if (!isForced && cached?.query === wanted && cached.sky !== undefined && Date.now() - cached.at < WEATHER_TTL) {
    info.weather = cached
    info.weatherNote = ''
    return
  }
  try {
    let found = coordsFrom(wanted) ? { ...coordsFrom(wanted)!, name: label ?? wanted } : undefined
    if (!found) {
      const { city, qualifier } = placeParts(wanted)
      const geo = await $.http.fetch(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name=${encodeURIComponent(city)}`, {
        headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)' },
      })
      // The geocoder being down isn't the place being wrong: that's the catch below.
      if (!geo.ok) throw new Error(`geocoder HTTP ${geo.status}`)
      found = placeFrom(geo.text, qualifier)
      if (!found) {
        info.weather = undefined
        info.weatherNote = `no place called "${wanted}"`
        return
      }
    }
    const { lat, lon, name } = found
    const nws = await readNws($, lat, lon).catch(() => undefined)
    let tempF: number
    let text: string
    let sky: Sky
    let source: Weather['source'] = 'nws'
    if (nws && nws.tempC !== null) {
      tempF = toF(nws.tempC)
      text = nws.text || 'weather'
      sky = nws.sky
    } else {
      const res = await $.http.fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m&temperature_unit=fahrenheit`,
        { headers: { 'User-Agent': 'claude-code-themes (a Claude Code plugin)' } },
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const om = openMeteoFrom(res.text)
      tempF = om.tempF
      if (nws) {
        text = nws.text || 'weather'
        sky = nws.sky
      } else {
        text = om.text
        sky = om.sky
        source = 'open-meteo'
      }
    }
    const weather: Weather = { tempF, tempC: Math.round(((tempF - 32) * 5) / 9), text, place: name, at: Date.now(), sky, lat, lon, source }
    info.weather = weather
    info.weatherNote = ''
    await $.store.set(WEATHER_KEY, { ...weather, query: wanted })
  } catch {
    // Offline or the service is down: keep the last reading of this place, if any, and
    // never another place's.
    if (cached?.query === wanted && cached.sky !== undefined) {
      info.weather = cached
      info.weatherNote = ''
    } else {
      info.weather = undefined
      info.weatherNote = 'weather unavailable'
    }
  }
}

/** The module every theme loads: registers the view, the welcome card, /welcome and the rest for the theme its options pick. */
export const register: Register = (on, options) => {
  const spec = specFor(options)
  // Per load: a reload starts the animation over, which nobody will notice.
  const INK = spec.ink
  const st: State = {
    view: undefined,
    card: undefined,
    cardCells: '',
    cardRequestId: undefined,
    isCardOnScreen: false,
    info: emptyInfo(),
    place: spec.home ? `${spec.home.lat},${spec.home.lon}` : typeof options.weatherLocation === 'string' ? options.weatherLocation : '',
    isCelsius: options.temperatureUnit === 'C',
    isAnimating: false,
    isInfoTicking: false,
    isLive: false,
    shownMinute: '',
    isStill: false,
    isBandHidden: false,
    season: resolveSeason(options.season, spec.home?.lat),
    seasonOption: options.season,
    cond: { ...CLEAR, phase: 'day' },
    cardKey: undefined,
    weatherOption: options.weather,
    timeOption: options.timeOfDay,
    clockOption: options.clock,
    title: typeof options.title === 'string' && options.title.trim() ? options.title.trim() : spec.defaultTitle,
    spec,
    isActive: true,
  }
  st.cond = readConditions(st)

  // The welcome card goes in at the top of each new conversation.
  on('session.start', async ($, e, next) => {
    const result = await next(e)
    if (e.surface !== 'terminal' || !e.isInteractive) return result
    // Every theme in the collection offers /welcome; whichever is showing answers it.
    try {
      await $.command.register({ name: 'welcome', description: 'Show the welcome card again' })
    } catch {
      // Another theme of the collection registered it first.
    }

    const [version, model, home, settings] = await Promise.all([
      $.session.version(),
      $.session.model(),
      $.env.get('HOME'),
      $.settings.read(),
    ])
    st.info.version = version.version
    st.info.model = model
    st.info.cwd = tildePath(e.cwd, home)
    st.info.effort = typeof settings.effortLevel === 'string' ? settings.effortLevel : ''
    // Set once, in any theme: a location, title or unit set on another theme of this
    // collection applies here too, unless this theme sets its own.
    // A real place (a city) keeps its own location whatever the others set.
    if (!spec.home) st.place = sharedOption(settings, spec.plugin, 'weatherLocation') ?? st.place
    st.title = sharedOption(settings, spec.plugin, 'title', spec.keepsOwnTitle) ?? st.title
    st.isCelsius = (sharedOption(settings, spec.plugin, 'temperatureUnit') ?? options.temperatureUnit) === 'C'
    await readClock($, st.info)
    // The clock alone fixes day from night; redraw now, then again once the weather is in.
    if (updateConditions(st)) $.ui.invalidate('ui.render')
    await Promise.all([readRepo($, st.info), readUsage($, st.info), readWeather($, st.info, st.place, false, st.spec.home?.name)])
    if (updateConditions(st)) $.ui.invalidate('ui.render')
    // The season needs the weather location's hemisphere; the color theme follows it.
    st.season = resolveSeason(options.season, whereOf(st)?.lat)
    await wearSeason($, home, spec, st.season)
    st.isActive = isShowing(settings, spec)
    if (st.isActive) await $.ui.place({ id: CARD_ID })
    startInfoClock($, st)
    startClock($, st)
    void startLive($, st)
    if (updateConditions(st)) $.ui.invalidate('ui.render')

    return result
  })

  // /welcome puts a fresh card at the end of the conversation, for after a /clear or a long scroll.
  let shown = 0
  on('command.run', { command: 'welcome' }, async ($, e, next) => {
    if (!st.isActive) {
      const answer = await next(e).catch(() => undefined)
      if (answer) return answer
      // Nobody did: the theme that should be showing isn't loaded in this session.
      const due = dueToShow(await $.settings.read())
      return { text: `${due ?? 'Another theme'} should be showing, but it isn't loaded in this session. Run /reload-plugins to load it.` }
    }
    shown++
    await $.ui.place({ id: `${CARD_ID}-${shown}` })
    return { text: 'Welcome card below.' }
  })

  // The effort a main-loop request actually goes out with.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && typeof e.effort === 'string' && e.effort !== st.info.effort) {
      st.info.effort = e.effort
      $.ui.invalidate('ui.render')
    }
    return yield* next(e)
  })

  // After each answer: what it cost, the limits, and whether the tree changed.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if ((e as { agentId?: string }).agentId === undefined) {
      await Promise.all([readUsage($, st.info), readRepo($, st.info)])
      $.ui.invalidate('ui.render')
    }
    return result
  })

  // The welcome card: the one placed at the start, and any /welcome placed since.
  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    const id = e.props.id
    if (id !== CARD_ID && !(typeof id === 'string' && id.startsWith(`${CARD_ID}-`))) return next(e)
    // Only this plugin's own cards, and only while its theme is showing.
    if (e.surface !== 'terminal' || (e.props.plugin !== undefined && e.props.plugin !== spec.plugin)) return next(e)

    const settings = await $.settings.read()
    st.isActive = isShowing(settings, spec)
    if (!st.isActive) return next(e)
    st.isStill = settings.prefersReducedMotion === true
    st.season = resolveSeason(st.seasonOption, whereOf(st)?.lat)
    // Null while scrolled out of view: the art stops animating there.
    st.isCardOnScreen = e.props.onScreen !== null
    st.cardRequestId = e.requestId

    const columns = Math.min(512, (e.viewport?.columns ?? 120) - 1)
    const hasArt = columns >= spec.card.minColumns
    const where = whereOf(st)
    const cardKey = `${st.season}/${conditionsKey(st.cond)}/${where ? `${where.lat},${where.lon}` : ''}`
    if (hasArt && (st.card?.columns !== columns || st.cardKey !== cardKey)) {
      st.cardKey = cardKey
      st.card = spec.card.make(columns, spec.card.rows(columns), st.title, st.season, st.cond, where)
      st.cardCells = st.card.cells()
    }
    if (!hasArt) st.card = undefined
    startClock($, st)

    const { Box, Raster, Text } = $.ui.resolve(e)
    const card = st.card
    const info = st.info
    const now = Date.now()
    st.shownMinute = clockText(now, shownOffset(st, now))
    const dot = <Text color={INK.frame}> · </Text>
    const label = (children: string) => (
      <Box width={LABEL_W}>
        <Text color={INK.label}>{children}</Text>
      </Box>
    )
    // Border and padding take four columns off the card's width.
    const divider = card ? Math.max(0, card.columns - 4) : 0
    // The pixel title needs room; without it the name leads the first line.
    const hasPixelTitle = card?.hasTitle === true

    const repo = info.repo
    const weather = info.weather
    const temp = weather ? (st.isCelsius ? `${weather.tempC}°C` : `${weather.tempF}°F`) : ''

    return (
      <Box flexDirection="column" marginTop={1} marginBottom={1} paddingLeft={1}>
        {card ? <Raster key="card" columns={card.columns} rows={card.rows} cells={st.cardCells} /> : null}

        <Box
          flexDirection="column"
          marginTop={card ? 1 : 0}
          borderStyle="round"
          borderColor={INK.frame}
          paddingLeft={1}
          paddingRight={1}
          width={card ? card.columns : undefined}
          alignSelf={card ? 'auto' : 'flex-start'}
        >
          {/* Header: name and version on the left, the caption tucked right. */}
          <Box flexDirection="row" justifyContent="space-between" gap={3}>
            <Box flexDirection="row">
              <Text color={INK.label}>✦ </Text>
              {hasPixelTitle ? null : (
                <Text color={INK.accent} bold>
                  {st.title}
                  {'  '}
                </Text>
              )}
              <Text color="claude" bold>
                Claude Code
              </Text>
              <Text color={INK.dim}> v{info.version}</Text>
            </Box>
          </Box>
          {divider > 0 ? <Text color={INK.frame}>{'─'.repeat(divider)}</Text> : null}

          <Box flexDirection="row">
            {label('model')}
            <Text color={INK.text}>{info.model}</Text>
            {info.effort ? (
              <Box flexDirection="row">
                {dot}
                <Text color="claude" bold>
                  {info.effort}
                </Text>
                <Text color={INK.dim}> effort</Text>
              </Box>
            ) : null}
          </Box>

          <Box flexDirection="row">
            {label('dir')}
            <Text color={INK.path}>{info.cwd}</Text>
            {repo ? (
              <Box flexDirection="row">
                <Text>{'  '}</Text>
                <Text color={INK.branch}>{BRANCH} </Text>
                <Text color={INK.branch} bold>
                  {repo.branch}
                </Text>
                {repo.isDirty ? <Text color="warning"> *</Text> : null}
                {repo.ahead ? <Text color={INK.dim}> ↑{repo.ahead}</Text> : null}
                {repo.behind ? <Text color={INK.dim}> ↓{repo.behind}</Text> : null}
                {repo.name !== baseName(info.cwd) ? <Text color={INK.dim}> ({repo.name})</Text> : null}
              </Box>
            ) : null}
          </Box>

          <Box flexDirection="row">
            {label('now')}
            <Text color={INK.text}>{dateText(now, shownOffset(st, now))}</Text>
            {dot}
            <Text color="claude" bold>
              {st.shownMinute}
            </Text>
            {isPlaceClock(st) ? <Text color={INK.dim}> local time</Text> : null}
          </Box>

          {weather || info.weatherNote ? (
            <Box flexDirection="row">
              {label('out')}
              {weather ? (
                <Box flexDirection="row">
                  <Text color={tempColor(weather.tempF)} bold>
                    {temp}
                  </Text>
                  <Text color={INK.text}> {weather.text}</Text>
                  <Text color={INK.dim}> in {weather.place}</Text>
                </Box>
              ) : (
                <Text color={INK.dim}>{info.weatherNote}</Text>
              )}
            </Box>
          ) : null}

          {info.costUsd !== undefined || info.limits.length > 0 ? (
            <Box flexDirection="row">
              {label('spend')}
              {info.costUsd !== undefined ? (
                <Box flexDirection="row">
                  <Text color={INK.gold} bold>
                    {info.isCostApprox ? '~' : ''}${info.costUsd.toFixed(2)}
                  </Text>
                  <Text color={INK.dim}> this session</Text>
                </Box>
              ) : null}
              {info.limits.map(limit => {
                const filled = Math.max(0, Math.min(BAR_CELLS, Math.round((limit.percent / 100) * BAR_CELLS)))
                return (
                  <Box flexDirection="row">
                    {info.costUsd !== undefined || limit !== info.limits[0] ? dot : null}
                    <Text color={INK.dim}>{limit.label} </Text>
                    <Text color={barColor(limit.percent)}>{'█'.repeat(filled)}</Text>
                    <Text color="subtle">{'░'.repeat(BAR_CELLS - filled)}</Text>
                    <Text color={INK.text}> {limit.percent}%</Text>
                    {limit.resets ? <Text color={INK.dim}> resets {limit.resets}</Text> : null}
                  </Box>
                )
              })}
            </Box>
          ) : null}
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const below = await next(e)
    if (e.surface !== 'terminal' || e.props.hasSurvey) {
      st.view = undefined
      return below
    }

    // Read every draw, so turning reduced motion on mid-session takes effect.
    const settings = await $.settings.read()
    st.isActive = isShowing(settings, spec)
    if (!st.isActive) {
      st.view = undefined
      return below
    }
    st.isStill = settings.prefersReducedMotion === true
    st.season = resolveSeason(st.seasonOption, whereOf(st)?.lat)
    st.isBandHidden = e.props.isCollapsed

    // Leave a row for whatever other mods draw beneath.
    const room = e.props.maxRows - 1
    const rows = HEIGHTS.find(r => r <= room)
    const columns = Math.min(512, Math.max(1, e.props.bodyColumns))
    if (rows === undefined || columns < 24) {
      st.view = undefined
      return below
    }

    const w = whereOf(st)
    const key = `${st.season}/${conditionsKey(st.cond)}/${w ? `${w.lat},${w.lon}` : ''}`
    if (st.view?.requestId !== e.requestId || st.view.columns !== columns || st.view.rows !== rows || st.view.key !== key) {
      const isPreview = typeof st.weatherOption === 'string' && PRESETS[st.weatherOption] !== undefined
      const drawing = spec.view(columns, rows, st.season, st.cond, w, isPreview)
      st.view = { requestId: e.requestId, columns, rows, key, drawing, cells: drawing.cells() }
    }
    startClock($, st)

    const { Box, Raster } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Raster key="view" columns={columns} rows={rows} cells={st.view.cells} />
        {below}
      </Box>
    )
  })
}
