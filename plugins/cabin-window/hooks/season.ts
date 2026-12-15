// The season the window looks out on, and what drifts past it in each one.
// The band and the card share this, so both always show the same season.

export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn']

/** Meteorological seasons, northern hemisphere: Dec to Feb is winter, and so on. */
export const seasonOf = (date: Date): Season => {
  const m = date.getMonth()
  return m === 11 || m < 2 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'
}

/**
 * The seasonal terminal themes: this plugin ships them as `custom:cabin-window:<season>`, and
 * a copy in ~/.claude/themes/<season>.json is `custom:<season>`. Either one counts.
 */
export const THEME_PREFIXES = ['custom:cabin-window:', 'custom:'] as const

/** The season a theme setting stands for, when it is one of the seasonal themes. */
export const seasonOfTheme = (theme: unknown): Season | undefined =>
  typeof theme === 'string' ? SEASONS.find(season => THEME_PREFIXES.some(prefix => theme === `${prefix}${season}`)) : undefined

/** The same kind of seasonal theme as `theme` (the plugin's or the copy), for `season`. */
export const themeFor = (theme: string, season: Season) =>
  `${THEME_PREFIXES.find(prefix => theme.startsWith(prefix) && seasonOfTheme(theme)) ?? 'custom:cabin-window:'}${season}`

/**
 * What the window shows: a season pinned in the options wins, then the seasonal theme
 * picked in /theme, then the calendar.
 */
export const resolveSeason = (option: unknown, theme: unknown, date: Date = new Date()): Season =>
  typeof option === 'string' && (SEASONS as readonly string[]).includes(option) ? (option as Season) : (seasonOfTheme(theme) ?? seasonOf(date))

/** How the specks in the air move: snow falls, rain streaks, petals and leaves tumble, fireflies wander. */
export type Drift = 'snow' | 'rain' | 'drizzle' | 'sleet' | 'hail' | 'mix' | 'dust' | 'drift' | 'ash' | 'petal' | 'leaf' | 'firefly' | 'butterfly' | 'none'

/** What `driftFor` reads: the weather and the hour. */
type Weather = { precip: string; phase: string; isBlowing: boolean; haze: string }

/**
 * What drifts past: whatever is falling, when something is reported falling; blowing snow
 * or dust when it's blowing; otherwise the season's own, petals, leaves, butterflies by day
 * and fireflies by night, and nothing in a clear winter.
 */
export const driftFor = (season: Season, c: Weather): Drift => {
  switch (c.precip) {
    case 'snow':
      return 'snow'
    case 'rain':
    case 'freezing':
      return 'rain'
    case 'drizzle':
      return 'drizzle'
    case 'sleet':
      return 'sleet'
    case 'hail':
      return 'hail'
    case 'mix':
      return 'mix'
  }
  // Blowing snow with nothing falling streams low along the ground; ash drifts down gray.
  if (c.isBlowing) return c.haze === 'dust' ? 'dust' : 'drift'
  if (c.haze === 'ash') return 'ash'
  if (season === 'winter') return 'none'
  if (season === 'spring') return 'petal'
  if (season === 'summer') return c.phase === 'night' ? 'firefly' : 'butterfly'
  return 'leaf'
}

/** Fireflies and butterflies wander instead of falling, and there are fewer of them. */
export const isWanderer = (drift: Drift) => drift === 'firefly' || drift === 'butterfly'

/** Specks that fall fast and straight, drawn as streaks or pellets. */
export const isFast = (drift: Drift) => drift === 'rain' || drift === 'drizzle' || drift === 'sleet' || drift === 'hail'

/** How many old pixels of air hold one speck, at an intensity. */
export const speckDensity = (drift: Drift, intensity: string) => {
  if (drift === 'none') return Infinity
  if (isWanderer(drift)) return 160
  const base = drift === 'petal' || drift === 'leaf' ? 90 : drift === 'drizzle' ? 12 : drift === 'hail' ? 22 : drift === 'sleet' ? 16 : drift === 'dust' || drift === 'drift' ? 16 : drift === 'ash' ? 30 : 40
  return intensity === 'heavy' ? base * 0.5 : intensity === 'light' ? base * 1.8 : base
}

/** One thing in the air. In a `mix`, `isSnow` says which kind this one is. */
export type Speck = { x: number; y: number; vy: number; phase: number; isNear: boolean; color: number; isSnow?: boolean }

/** A new speck. `isAnywhere` scatters it through the air; otherwise it starts just above `top`. */
export const newSpeck = (
  drift: Drift,
  colors: readonly number[],
  rand: () => number,
  w: number,
  top: number,
  bottom: number,
  isAnywhere: boolean,
): Speck => {
  const isNear = rand() < 0.4
  const color = colors[Math.floor(rand() * colors.length)]!
  // Fireflies live low, among the trees; butterflies fly a little higher. Neither falls.
  if (isWanderer(drift)) {
    const lowTop = top + (bottom - top) * (drift === 'firefly' ? 0.35 : 0.15)
    return { x: rand() * w, y: lowTop + rand() * (bottom - lowTop), vy: 0, phase: rand() * Math.PI * 2, isNear, color }
  }
  const startY = isAnywhere ? top + rand() * (bottom - top) : top - rand() * 3
  if (drift === 'mix') {
    const isSnow = rand() < 0.5
    return { x: rand() * w, y: startY, vy: isSnow ? 0.15 + rand() * 0.2 : 0.7 + rand() * 0.4, phase: rand() * Math.PI * 2, isNear, color: isSnow ? 0xffffff : colors[colors.length - 1]!, isSnow }
  }
  if (isFast(drift)) {
    const speed = drift === 'drizzle' ? 0.6 : drift === 'hail' ? 1.3 : drift === 'sleet' ? 1.1 : 1
    return { x: rand() * w, y: startY, vy: (isNear ? 0.9 + rand() * 0.4 : 0.55 + rand() * 0.2) * speed, phase: rand() * Math.PI * 2, isNear, color }
  }
  if (drift === 'dust' || drift === 'drift') {
    // Ground drift stays in the lower part of the view.
    const low = drift === 'drift' ? top + (bottom - top) * 0.55 : top
    return { x: rand() * w, y: low + rand() * (bottom - low), vy: 0.02 + rand() * 0.05, phase: rand() * Math.PI * 2, isNear, color }
  }
  const speed = drift === 'snow' ? 1 : drift === 'petal' ? 0.7 : 0.85
  return {
    x: rand() * w,
    y: isAnywhere ? top + rand() * (bottom - top) : top - rand() * 3,
    vy: (isNear ? 0.22 + rand() * 0.16 : 0.08 + rand() * 0.09) * speed,
    phase: rand() * Math.PI * 2,
    isNear,
    color,
  }
}

/** Moves one speck a step. Returns false once it has fallen out past `bottom`. */
export const moveSpeck = (drift: Drift, f: Speck, tick: number, w: number, top: number, bottom: number, push = 0): boolean => {
  if (isWanderer(drift)) {
    const pace = drift === 'butterfly' ? 2 : 1
    f.x += (Math.sin(tick * 0.031 * pace + f.phase) * 0.12 + Math.sin(tick * 0.007 + f.phase * 3) * 0.05) * pace
    f.y += Math.cos(tick * 0.027 * pace + f.phase * 2) * 0.06 * pace
    const lowTop = top + (bottom - top) * (drift === 'firefly' ? 0.3 : 0.1)
    if (f.y < lowTop) f.y = lowTop
    if (f.y > bottom) f.y = bottom
  } else if (isFast(drift) || (drift === 'mix' && !f.isSnow)) {
    f.y += f.vy
    f.x += -f.vy * 0.18 + push * 1.2
  } else if (drift === 'dust' || drift === 'drift') {
    // Blowing dust and drifting snow race sideways, rising and dipping a little.
    f.x += (f.isNear ? 1.1 : 0.6) * Math.max(push, 0.4) * 1.5
    f.y += Math.sin(tick * 0.1 + f.phase) * 0.08 + f.vy - 0.035
    const low = drift === 'drift' ? top + (bottom - top) * 0.5 : top
    if (f.y < low) f.y = low
  } else {
    const sway = drift === 'snow' || drift === 'mix' || drift === 'ash' ? 1 : drift === 'petal' ? 2.2 : 3
    f.y += f.vy
    f.x += Math.sin(tick * 0.06 + f.phase) * (f.isNear ? 0.18 : 0.1) * sway + (drift === 'snow' || drift === 'mix' ? 0.03 : 0.08) + push * (f.isNear ? 1.4 : 0.9)
  }
  if (f.x >= w) f.x -= w
  if (f.x < 0) f.x += w
  return drift === 'dust' || drift === 'drift' ? f.y <= bottom : f.y <= bottom + 1
}

/** How much of a speck shows this tick, 0 to 1. Fireflies blink; the rest are steady. */
export const speckGlow = (drift: Drift, f: Speck, tick: number) => {
  if (drift !== 'firefly') return 1
  const t = Math.sin(tick * 0.09 + f.phase * 7)
  return t < 0.2 ? 0 : (t - 0.2) / 0.8
}

/**
 * A cloud: `y` is its flat base, `len` its width, `tall` how high it billows (in pixels),
 * and `seed` shapes its bumps. Windy clouds are long and low; fair-weather cumulus tall.
 */
export type Cloud = { x: number; y: number; len: number; tall: number; seed: number; speed: number }

export const makeClouds = (
  rand: () => number,
  count: number,
  w: number,
  yMin: number,
  yMax: number,
  lenMin: number,
  lenMax: number,
  scale = 1,
  tallness = 1,
  speedUp = 1,
): Cloud[] =>
  Array.from({ length: count }, () => {
    const len = Math.round(lenMin + rand() * (lenMax - lenMin))
    return {
      x: rand() * w,
      y: Math.round(yMin + rand() * Math.max(0, yMax - yMin)),
      len,
      tall: Math.max(2 * scale, Math.round(len * 0.32 * tallness)),
      seed: rand() * 100,
      speed: (0.012 + rand() * 0.02) * scale * speedUp,
    }
  })

export const moveClouds = (clouds: Cloud[], w: number) => {
  for (const c of clouds) {
    c.x += c.speed
    if (c.x > w) c.x = -c.len
  }
}

/**
 * Draws puffy cumulus onto `px`, only where `sky` marks open sky, so they pass behind
 * everything: a flat base, a bumpy top made of a few round billows, lit on top and shaded
 * along the base.
 */
export const paintClouds = (
  px: Uint32Array,
  sky: Uint8Array,
  w: number,
  clouds: Cloud[],
  color: number,
  shade: number,
  mix: (a: number, b: number, t: number) => number,
  scale = 1,
) => {
  const h = px.length / w
  const lit = mix(color, 0xffffff, 0.35)
  for (const c of clouds) {
    const x0 = Math.round(c.x)
    for (let dx = 0; dx <= c.len; dx++) {
      const t = dx / c.len
      // The outline: a dome over the whole cloud with two or three billows on it.
      const dome = Math.sqrt(Math.max(0, Math.sin(Math.PI * t)))
      const bumps = 0.72 + 0.28 * Math.abs(Math.sin(t * Math.PI * (2 + (c.seed % 2)) + c.seed))
      const top = Math.round(c.tall * dome * bumps)
      const x = x0 + dx
      if (x < 0 || x >= w) continue
      for (let k = 0; k <= top; k++) {
        const y = c.y - k
        if (y < 0 || y >= h || !sky[y * w + x]) continue
        const tone = k < scale ? shade : k >= top - scale + 1 && top > 2 * scale ? lit : color
        px[y * w + x] = mix(px[y * w + x]!, tone, 0.92)
      }
    }
  }
}

/** A butterfly: one pixel with its wings shut, three with them open. */
export const paintButterfly = (put: (x: number, y: number, t: number) => void, f: Speck, tick: number) => {
  const x = Math.floor(f.x)
  const y = Math.round(f.y)
  put(x, y, 1)
  if (Math.floor(tick / 2 + f.phase * 10) % 2 === 0) {
    put(x - 1, y, 0.85)
    put(x + 1, y, 0.85)
  }
}
