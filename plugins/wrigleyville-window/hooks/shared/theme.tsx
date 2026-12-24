// The wiring every theme shares: the view above the prompt, the welcome card and its info
// box, /welcome, the season (the calendar or the season option) and its color theme, the
// weather and the sun.
// A theme supplies its two drawings and its colors through `ThemeSpec`.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { EngineInterface, On, PluginOptions } from 'claude-code'

import { CLEAR, conditionsKey, phaseAt, phaseByClock, PRESETS } from './conditions'
import type { Conditions, Phase } from './conditions'
import { clockText, dateText, emptyInfo, readClock, readRepo, readUsage, readWeather, zoneOffset } from './info'
import type { Info } from './info'
import { resolveSeason } from './season'
import type { Season } from './season'

/** A drawing that animates: a theme's view or its welcome card. */
export type Drawing = {
  columns: number
  rows: number
  /** One frame on. */
  step: () => void
  /** The current frame as a Raster's `cells`. */
  cells: () => string
  /** Whether the title is drawn in the art (the card); when not, the info box shows it. */
  hasTitle?: boolean
}

/** Coordinates in degrees. */
export type Where = { lat: number; lon: number }
export type Home = Where & { name: string; timeZone: string; country: string }

/**
 * A source of live data: fetched now and then, its reply handed to the theme. `url` may be a
 * function, for a source whose address changes, like the weather under a moving station.
 */
export type Live = { url: string | (() => string); everyMs: number; take: (text: string) => void }

/** The info box's colors. */
export type Ink = { frame: string; label: string; gold: string; accent: string; text: string; path: string; branch: string; dim: string }

export type ThemeSpec = {
  /** The plugin's name, for its log lines. */
  plugin: string
  /**
   * The terminal color theme that goes with the view, one per place: written to
   * ~/.claude/themes/<slug>.json from the plugin's palettes/<season>.json, so picking it once
   * in /theme keeps up with the seasons.
   */
  colorTheme: { name: string; slug: string }
  /** The welcome card's title when the `title` option is empty. */
  defaultTitle: string
  /**
   * A holiday theme keeps its own greeting as its title, instead of a title set on another
   * theme; a title set on this theme itself still applies.
   */
  keepsOwnTitle?: boolean
  /**
   * A real place the theme shows, like a city: its own weather, sun and local time come from
   * there instead of from `weatherLocation`. The `clock` option's `mine` puts it on your clock.
   */
  home?: Home
  ink: Ink
  /**
   * The view above the prompt. `where` is the weather location's coordinates, when set;
   * `isPreview` is true when the `weather` option picks a weather to preview instead of `auto`.
   */
  view: (columns: number, rows: number, season: Season, cond: Conditions, where?: Where, isPreview?: boolean) => Drawing
  /**
   * Data the theme follows live, fetched at the start of a session and every `everyMs`
   * after: each reply's text goes to `take`. Nothing about the person is sent.
   */
  live?: readonly Live[]
  card: {
    /** Terminal rows the card's art takes at a width. */
    rows: (columns: number) => number
    /** Narrowest terminal the art draws in. */
    minColumns: number
    /** `where` is the weather location's coordinates, when set. */
    make: (columns: number, rows: number, title: string, season: Season, cond: Conditions, where?: Where) => Drawing
  }
}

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

/**
 * Every theme in this collection, by plugin, with the color themes it writes. /theme picks
 * which one shows: each theme draws only while one of its own color themes is picked.
 */
const COLOR_THEMES: Record<string, readonly string[]> = {
  'cabin-window': ['cabin'],
  'city-window': ['chicago', 'new-york', 'los-angeles', 'seattle', 'san-francisco', 'london', 'paris', 'tokyo', 'hong-kong', 'toronto', 'sydney'],
  'space-window': ['space-station'],
  'neon-window': ['halcyon'],
  'train-window': ['train'],
  'lighthouse-window': ['lighthouse'],
  'campfire-window': ['campfire'],
  'christmas-window': ['christmas'],
  'newyear-window': ['newyear'],
  'garden-window': ['garden'],
  'wrigleyville-window': ['wrigleyville'],
}
const MARKETPLACE = '@slavetomints-themes'

/** Options a theme takes from its siblings when its own isn't set, so they're set once. */
const SHARED_OPTIONS = ['weatherLocation', 'title', 'temperatureUnit'] as const
type SharedOption = (typeof SHARED_OPTIONS)[number]

/**
 * An option as the user set it: this theme's own stored value if there is one, otherwise the
 * first value set on another theme of this collection (in plugin order). Undefined when no
 * theme has it set. Reads the stored settings, since the options a theme is handed have
 * their defaults filled in and can't tell a choice from a default.
 */
export const sharedOption = (settings: Record<string, unknown>, plugin: string, key: SharedOption, isOwnOnly = false): string | undefined => {
  const configs = (settings.pluginConfigs ?? {}) as Record<string, { options?: Record<string, unknown> } | undefined>
  const valueOf = (id: string) => {
    const v = configs[id]?.options?.[key]
    return typeof v === 'string' && v.trim() ? v.trim() : undefined
  }
  const own = valueOf(`${plugin}${MARKETPLACE}`)
  if (own !== undefined || isOwnOnly) return own
  const siblings = Object.keys(configs)
    .filter(id => id.endsWith(MARKETPLACE) && id !== `${plugin}${MARKETPLACE}`)
    .sort()
  for (const id of siblings) {
    const v = valueOf(id)
    if (v !== undefined) return v
  }
  return undefined
}

/**
 * Holiday themes and their days, by the host's own calendar. On its days an enabled holiday
 * theme shows whatever is picked in /theme, unless its `takeOver` option is `off`.
 */
const TAKEOVERS: Record<string, (d: Date) => boolean> = {
  'christmas-window': d => d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25),
  'newyear-window': d => (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() === 1),
}

/** The holiday theme taking over right now, if any. */
export const takingOver = (settings: Record<string, unknown>, enabled: readonly string[], now: Date): string | undefined => {
  const configs = (settings.pluginConfigs ?? {}) as Record<string, { options?: Record<string, unknown> } | undefined>
  return Object.entries(TAKEOVERS).find(([plugin, isDay]) => enabled.includes(plugin) && isDay(now) && configs[`${plugin}${MARKETPLACE}`]?.options?.takeOver !== 'off')?.[0]
}

/**
 * Whether `spec`'s theme should show. Its own color theme picked: yes. Another enabled
 * theme's: no. A color theme from anywhere else (or from a theme that isn't enabled): the
 * first of this collection's enabled themes shows, so there's always exactly one view.
 */
export const isShowing = (settings: Record<string, unknown>, spec: ThemeSpec, now: Date = new Date()) => {
  const theme = settings.theme
  const enabled = Object.entries((settings.enabledPlugins ?? {}) as Record<string, unknown>)
    .filter(([id, on]) => on === true && id.endsWith(MARKETPLACE))
    .map(([id]) => id.slice(0, -MARKETPLACE.length))
    .sort()
  // A holiday on its days shows instead of whatever is picked.
  const holiday = takingOver(settings, enabled, now)
  if (holiday) return holiday === spec.plugin
  if (theme === `custom:${spec.colorTheme.slug}`) return true
  // Another theme's color theme, and that theme is enabled: it shows, this one doesn't.
  const owner = Object.entries(COLOR_THEMES).find(([, slugs]) => slugs.some(slug => theme === `custom:${slug}`))?.[0]
  if (owner && owner !== spec.plugin && enabled.includes(owner)) return false
  return enabled.length === 0 || !enabled.includes(spec.plugin) || enabled[0] === spec.plugin
}

/** Re-reads whether this theme is showing; redraws when that changed. */
async function checkShowing($: EngineInterface, st: State) {
  const showing = isShowing(await $.settings.read(), st.spec)
  if (showing === st.isActive) return
  st.isActive = showing
  $.ui.invalidate('ui.render')
}

// One timer drives both the window band and the welcome card.
function startClock($: EngineInterface, st: State) {
  if (st.isAnimating) return
  st.isAnimating = true
  let frames = 0
  $.clock.every(FRAME_MS, () => {
    // Every couple of seconds: has /theme picked another theme, or this one?
    if (++frames % 16 === 0) void checkShowing($, st)
    if (st.isStill || !st.isActive) return
    const view = st.view
    if (view && !st.isBandHidden) {
      view.drawing.step()
      view.cells = view.drawing.cells()
      void $.ui.blit({ requestId: view.requestId, key: 'view', cells: view.cells })
    }
    if (st.card && st.cardRequestId && st.isCardOnScreen) {
      st.card.step()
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
 * Writes the place's color theme for the season to ~/.claude/themes/<slug>.json, from the
 * plugin's palettes/<season>.json, when what's there differs. One theme per place, so
 * /theme lists "Chicago" or "Cabin" once and its colors follow the season.
 */
async function wearSeason($: EngineInterface, home: string | undefined, spec: ThemeSpec, season: Season) {
  if (!home) return
  try {
    const palette = JSON.parse(await $.fs.read(`${$.plugin.root}/palettes/${season}.json`)) as Record<string, unknown>
    const text = `${JSON.stringify({ ...palette, name: spec.colorTheme.name }, null, 2)}\n`
    const path = `${home}/.claude/themes/${spec.colorTheme.slug}.json`
    if ((await $.fs.exists(path)) && (await $.fs.read(path)) === text) return
    await $.fs.write(path, text)
  } catch (error) {
    $.ui.log(`${spec.plugin}: could not write the ${spec.colorTheme.name} color theme: ${String(error)}`)
  }
}

// Fetches each live source now, then on its own clock.
async function startLive($: EngineInterface, st: State) {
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

/** Hooks up a theme: call it from the plugin's `register` with that theme's spec. */
export function registerTheme(on: On, options: PluginOptions, spec: ThemeSpec) {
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
    if (!st.isActive) return next(e)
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
