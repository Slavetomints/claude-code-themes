// What a theme is: its spec (two drawings, its colors, its place), and which of the
// collection's themes is the one showing. No engine calls here: the module that wires a
// theme into Claude Code is register.tsx, beside this file.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { PluginOptions } from 'claude-code'

import type { Conditions } from './conditions'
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
/** A real place a theme stands in: its coordinates, name, time zone and country. */
export type Home = Where & { name: string; timeZone: string; country: string }

/**
 * A source of live data: fetched now and then, its reply handed to the theme. `url` may be a
 * function, for a source whose address changes, like the weather under a moving station.
 */
export type Live = { url: string | (() => string); everyMs: number; take: (text: string) => void }

/** The info box's colors. */
export type Ink = { frame: string; label: string; gold: string; accent: string; text: string; path: string; branch: string; dim: string }

/** One theme's description: everything the engine needs to draw it and show its card. */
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

/** A theme's spec for its options: each plugin's hooks/spec.tsx exports one as `specFor`. */
export type SpecFor = (options: PluginOptions) => ThemeSpec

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
  'workstation-window': ['workstation'],
  'diner-window': ['diner'],
}
const MARKETPLACE = '@slavetomints-themes'

/** Options a theme takes from its siblings when its own isn't set, so they're set once. */
type SharedOption = 'weatherLocation' | 'title' | 'temperatureUnit'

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

/** This collection's themes that are switched on in the settings, in order. */
const enabledThemes = (settings: Record<string, unknown>) =>
  Object.entries((settings.enabledPlugins ?? {}) as Record<string, unknown>)
    .filter(([id, on]) => on === true && id.endsWith(MARKETPLACE))
    .map(([id]) => id.slice(0, -MARKETPLACE.length))
    .sort()

/**
 * The plugin the settings say should be showing. A session only has the plugins that were on
 * when it started, so one switched on since may be due here and not loaded.
 */
export const dueToShow = (settings: Record<string, unknown>, now: Date = new Date()): string | undefined => {
  const enabled = enabledThemes(settings)
  const picked = Object.entries(COLOR_THEMES).find(([, slugs]) => slugs.some(slug => settings.theme === `custom:${slug}`))?.[0]
  return takingOver(settings, enabled, now) ?? (picked && enabled.includes(picked) ? picked : enabled[0])
}

/**
 * Whether `spec`'s theme should show. Its own color theme picked: yes. Another enabled
 * theme's: no. A color theme from anywhere else (or from a theme that isn't enabled): the
 * first of this collection's enabled themes shows, so there's always exactly one view.
 */
export const isShowing = (settings: Record<string, unknown>, spec: ThemeSpec, now: Date = new Date()) => {
  const theme = settings.theme
  const enabled = enabledThemes(settings)
  // A holiday on its days shows instead of whatever is picked.
  const holiday = takingOver(settings, enabled, now)
  if (holiday) return holiday === spec.plugin
  if (theme === `custom:${spec.colorTheme.slug}`) return true
  // Another theme's color theme, and that theme is enabled: it shows, this one doesn't.
  const owner = Object.entries(COLOR_THEMES).find(([, slugs]) => slugs.some(slug => theme === `custom:${slug}`))?.[0]
  if (owner && owner !== spec.plugin && enabled.includes(owner)) return false
  return enabled.length === 0 || !enabled.includes(spec.plugin) || enabled[0] === spec.plugin
}
