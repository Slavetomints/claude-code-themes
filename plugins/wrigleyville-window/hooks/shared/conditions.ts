// What it's like outside right now: where the sun is, and what the sky is doing.
// The window and the card both draw from one `Conditions`, built from the latest NWS
// observation (or Open-Meteo's, outside the US) and the sun's height at your coordinates.
// Nothing is guessed: a storm shows only when a storm is reported.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

import type { Season } from './season'

/** The time of day the sun sets: night, dawn, day or dusk. */
export type Phase = 'night' | 'dawn' | 'day' | 'dusk'
/** How much of the sky is cloud. */
export type Cloud = 'clear' | 'partly' | 'overcast'
/** What falls. `mix` is rain and snow together; `freezing` is rain that ices on contact. */
export type Precip = 'none' | 'drizzle' | 'rain' | 'freezing' | 'sleet' | 'hail' | 'snow' | 'mix'
/** What hangs in the air and dims the view. */
export type Haze = 'none' | 'mist' | 'fog' | 'haze' | 'smoke' | 'dust' | 'ash'
/** How hard the wind blows: calm, breezy (25 km/h or more) or windy (40 km/h or more). */
export type Wind = 'calm' | 'breezy' | 'windy'
/** How hard it rains or snows. */
export type Intensity = 'light' | 'moderate' | 'heavy'
/** A storm overhead (near), off in the distance, or none. */
export type Lightning = 'none' | 'near' | 'distant'

/** What the sky is doing, as a scene draws it: cloud, what falls and how hard, haze, wind, lightning, blowing specks and a funnel. */
export type Sky = {
  cloud: Cloud
  precip: Precip
  intensity: Intensity
  haze: Haze
  wind: Wind
  lightning: Lightning
  /** Blowing snow, dust or sand: specks racing sideways. */
  isBlowing: boolean
  /** A funnel cloud or tornado on the horizon. */
  isFunnel: boolean
}
/** What it's like outside: the sky, at a phase of the day. */
export type Conditions = Sky & { phase: Phase }

/** A clear, calm sky: the starting point a preset or a weather report changes. */
export const CLEAR: Sky = {
  cloud: 'clear',
  precip: 'none',
  intensity: 'moderate',
  haze: 'none',
  wind: 'calm',
  lightning: 'none',
  isBlowing: false,
  isFunnel: false,
}

/** A string that changes when the conditions do, so a scene redraws only when they change. */
export const conditionsKey = (c: Conditions) =>
  [c.phase, c.cloud, c.precip, c.intensity, c.haze, c.wind, c.lightning, c.isBlowing ? 'blowing' : '', c.isFunnel ? 'funnel' : ''].join('/')

const rad = Math.PI / 180

/**
 * The sun's height above the horizon in degrees at a place and moment, and whether it is
 * still climbing (morning). The usual low-precision almanac formulas: good to a fraction
 * of a degree, which is plenty for telling dusk from night.
 */
export const sunAt = (lat: number, lon: number, ms: number) => {
  const d = ms / 86_400_000 - 10_957.5 // days since J2000
  const g = (357.529 + 0.98560028 * d) * rad
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad
  const e = (23.439 - 0.00000036 * d) * rad
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24) * 15 * rad
  let ha = gmst + lon * rad - ra
  ha = Math.atan2(Math.sin(ha), Math.cos(ha))
  const elevation = Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad
  return { elevation, isMorning: ha < 0 }
}

/** Day while the sun is well up, night once it is 6 degrees down, dawn or dusk between. */
export const phaseAt = (lat: number, lon: number, ms: number): Phase => {
  const { elevation, isMorning } = sunAt(lat, lon, ms)
  if (elevation > 4) return 'day'
  if (elevation < -6) return 'night'
  return isMorning ? 'dawn' : 'dusk'
}

/** With no location: a plain clock, at the host's offset in minutes east of UTC. */
export const phaseByClock = (ms: number, utcOffset: number): Phase => {
  const h = (((ms / 3_600_000 + utcOffset / 60) % 24) + 24) % 24
  return h < 6 ? 'night' : h < 7 ? 'dawn' : h < 17.5 ? 'day' : h < 18.5 ? 'dusk' : 'night'
}

/** The wind from its speed and gusts in km/h; a gust counts at 70% of its speed. Calm with no reading. */
export const windOf = (kmh: number | null | undefined, gustKmh?: number | null): Wind => {
  const v = Math.max(kmh ?? 0, (gustKmh ?? 0) * 0.7)
  return v >= 40 ? 'windy' : v >= 25 ? 'breezy' : 'calm'
}

/** One NWS `presentWeather` entry. */
export type NwsWeather = { intensity?: string | null; modifier?: string | null; weather?: string | null }

/**
 * Reads an NWS observation: its `textDescription` ("Light Freezing Rain", "Thunderstorms and
 * Rain in Vicinity", "Blowing Snow", "Haze"), its structured `presentWeather`, its cloud
 * layers and its wind. Everything NWS can report maps to something the window shows.
 */
export const skyFromNws = (
  text: string,
  present: readonly NwsWeather[] = [],
  cloudLayers: readonly { amount?: string | null }[] = [],
  windKmh?: number | null,
  gustKmh?: number | null,
): Sky => {
  const words = [text, ...present.map(p => [p.intensity, p.modifier, p.weather].filter(Boolean).join(' '))].join(' ; ').toLowerCase().replace(/_/g, ' ')
  return skyFromWords(words, cloudLayers, windOf(windKmh, gustKmh))
}

/** The plain-words reading behind skyFromNws, for any text that names the weather. */
export const skyFromWords = (t: string, cloudLayers: readonly { amount?: string | null }[] = [], wind: Wind = 'calm'): Sky => {
  const has = (re: RegExp) => re.test(t)
  const isThunder = has(/thunder|t-?storm|tstm/)
  const isVicinity = has(/vicinity|distant|\bvc\b/)

  let precip: Precip = 'none'
  if (has(/hail|snow pellets|graupel/)) precip = 'hail'
  else if (has(/wintry mix|rain (and|\/) snow|snow (and|\/) rain|rain snow|snow rain|mixed precip/)) precip = 'mix'
  else if (has(/freezing (rain|drizzle)|freezing\s*$|glaze/)) precip = 'freezing'
  else if (has(/sleet|ice pellets|ice crystals/)) precip = 'sleet'
  // Blowing or drifting snow is snow already on the ground; only falling snow counts here.
  else if (/snow|flurr|blizzard/.test(t.replace(/(low )?(blowing|drifting) snow/g, ''))) precip = 'snow'
  else if (has(/\brain\b|showers|spray/)) precip = 'rain'
  else if (has(/drizzle/)) precip = 'drizzle'
  // A thunderstorm overhead rains even when the report only says "thunderstorm".
  if (isThunder && !isVicinity && precip === 'none') precip = 'rain'
  // "Thunderstorm in Vicinity": lightning off in the distance, and only what falls here falls.
  const lightning: Lightning = isThunder ? (isVicinity ? 'distant' : 'near') : 'none'

  // `-` and `+` are METAR's light and heavy markers (`-RA`); "lightning" and "T-storm" aren't light.
  const intensity: Intensity = has(/heavy|\+|blizzard|squall|torrential/) ? 'heavy' : has(/\blight\b|\bpatch|(^|\s)-\w|flurr|sprinkle/) ? 'light' : 'moderate'

  let haze: Haze = 'none'
  if (has(/volcanic|ash/)) haze = 'ash'
  else if (has(/smoke|wildfire/)) haze = 'smoke'
  else if (has(/dust|sand/)) haze = 'dust'
  else if (has(/\bfog\b|freezing fog|ice fog|fog\/mist/)) haze = has(/patch|shallow|partial/) ? 'mist' : 'fog'
  else if (has(/mist/)) haze = 'mist'
  else if (has(/haze/)) haze = 'haze'

  const isBlowing = has(/blowing|drifting|sandstorm|duststorm|dust whirl|sand whirl|blizzard/)
  const isFunnel = has(/funnel|tornado|waterspout/)

  let cloud: Cloud
  if (precip !== 'none' || isThunder || isFunnel || has(/overcast|mostly cloudy/) || /(^|[^y] )cloudy/.test(t)) cloud = 'overcast'
  else if (has(/partly|mostly clear|mostly sunny|few clouds|scattered|a few/)) cloud = 'partly'
  else if (has(/clear|sunny|fair/)) cloud = 'clear'
  else {
    const amounts = cloudLayers.map(l => l.amount ?? '')
    cloud = amounts.some(a => a === 'OVC' || a === 'BKN' || a === 'VV') ? 'overcast' : amounts.some(a => a === 'SCT' || a === 'FEW') ? 'partly' : 'clear'
  }

  let w: Wind = wind
  if (has(/windy|squall|blizzard|gale|blowing|sandstorm|duststorm/)) w = 'windy'
  else if (has(/breezy|gust/) && w === 'calm') w = 'breezy'

  return { cloud, precip, intensity, haze, wind: w, lightning, isBlowing, isFunnel }
}

/** Open-Meteo's WMO weather code and wind, for places NWS doesn't cover. */
export const skyFromWmo = (code: number, windKmh?: number | null, gustKmh?: number | null): Sky => {
  const sky = (precip: Precip, intensity: Intensity, extra: Partial<Sky> = {}): Sky => ({
    ...CLEAR,
    cloud: 'overcast',
    precip,
    intensity,
    wind: windOf(windKmh, gustKmh),
    ...extra,
  })
  switch (code) {
    case 0:
    case 1:
      return { ...CLEAR, wind: windOf(windKmh, gustKmh) }
    case 2:
      return { ...CLEAR, cloud: 'partly', wind: windOf(windKmh, gustKmh) }
    case 3:
      return { ...CLEAR, cloud: 'overcast', wind: windOf(windKmh, gustKmh) }
    case 45:
    case 48:
      return sky('none', 'moderate', { haze: 'fog' })
    case 51:
      return sky('drizzle', 'light')
    case 53:
      return sky('drizzle', 'moderate')
    case 55:
      return sky('drizzle', 'heavy')
    case 56:
    case 66:
      return sky('freezing', 'light')
    case 57:
    case 67:
      return sky('freezing', 'heavy')
    case 61:
    case 80:
      return sky('rain', 'light')
    case 63:
    case 81:
      return sky('rain', 'moderate')
    case 65:
    case 82:
      return sky('rain', 'heavy')
    case 71:
    case 85:
      return sky('snow', 'light')
    case 73:
      return sky('snow', 'moderate')
    case 75:
    case 86:
      return sky('snow', 'heavy')
    case 77:
      return sky('snow', 'light')
    case 95:
      return sky('rain', 'moderate', { lightning: 'near' })
    case 96:
      return sky('hail', 'moderate', { lightning: 'near' })
    case 99:
      return sky('hail', 'heavy', { lightning: 'near' })
    default:
      return { ...CLEAR, wind: windOf(windKmh, gustKmh) }
  }
}

/** For the `weather` option: a named preset, to preview any weather on demand. */
export const PRESETS: Record<string, Partial<Sky>> = {
  clear: {},
  partly: { cloud: 'partly' },
  overcast: { cloud: 'overcast' },
  drizzle: { cloud: 'overcast', precip: 'drizzle', intensity: 'light' },
  rain: { cloud: 'overcast', precip: 'rain' },
  'heavy-rain': { cloud: 'overcast', precip: 'rain', intensity: 'heavy', wind: 'breezy' },
  'freezing-rain': { cloud: 'overcast', precip: 'freezing' },
  sleet: { cloud: 'overcast', precip: 'sleet' },
  hail: { cloud: 'overcast', precip: 'hail', intensity: 'heavy' },
  snow: { cloud: 'overcast', precip: 'snow' },
  'heavy-snow': { cloud: 'overcast', precip: 'snow', intensity: 'heavy' },
  blizzard: { cloud: 'overcast', precip: 'snow', intensity: 'heavy', wind: 'windy', isBlowing: true },
  'blowing-snow': { cloud: 'partly', wind: 'windy', isBlowing: true, precip: 'none' },
  mix: { cloud: 'overcast', precip: 'mix' },
  thunderstorm: { cloud: 'overcast', precip: 'rain', intensity: 'heavy', lightning: 'near', wind: 'breezy' },
  'distant-storm': { cloud: 'partly', lightning: 'distant' },
  fog: { cloud: 'overcast', haze: 'fog' },
  mist: { haze: 'mist' },
  haze: { haze: 'haze' },
  smoke: { haze: 'smoke' },
  dust: { haze: 'dust', wind: 'windy', isBlowing: true },
  ash: { cloud: 'overcast', haze: 'ash' },
  windy: { cloud: 'partly', wind: 'windy' },
  tornado: { cloud: 'overcast', precip: 'rain', intensity: 'light', lightning: 'distant', wind: 'windy', isFunnel: true },
}

/** The fields every scene palette shares, the ones the sky and weather change. */
export type SkyPalette = {
  skyTop: number
  skyLow: number
  moon: number
  moonShade: number
  moonHalo: number
  cloud: number
  cloudShade: number
  speck: readonly number[]
  speckFar: number
  isDay: boolean
  /** Whether the sun or moon shows (overcast and thick haze hide it). */
  showOrb: boolean
  /** 0 to 1: how many stars show. */
  starAmt: number
  /** 0 to 1: how cloudy. */
  cloudAmt: number
  rain: number
  fog: number
  fogAmt: number
}

const NIGHT_SKY: Record<Season, readonly [number, number]> = {
  winter: [0x0a0f24, 0x1f2d50],
  spring: [0x0c1230, 0x2a2f5e],
  summer: [0x0b1028, 0x24406a],
  autumn: [0x0d0e22, 0x3a2a48],
}

/** Each haze's color by day, and how thick it hangs. */
const HAZE: Record<Exclude<Haze, 'none'>, readonly [number, number]> = {
  mist: [0xd8dce4, 0.18],
  fog: [0xc8ccd4, 0.45],
  haze: [0xd0c4a8, 0.22],
  smoke: [0xb88a68, 0.32],
  dust: [0xc8a878, 0.34],
  ash: [0x6a6668, 0.3],
}

/** Two 0xRRGGBB colors mixed: t = 0 gives a, 1 gives b, clamped between. */
export const mixColor = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, t))
  // Per channel, with no closure, as `mix` in pixels.ts (it's on every frame's hot path).
  const ar = (a >> 16) & 0xff, ag = (a >> 8) & 0xff, ab = a & 0xff
  const br = (b >> 16) & 0xff, bg = (b >> 8) & 0xff, bb = b & 0xff
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k)
}

/** Darkening to lay over everything outdoors once the scene is drawn: [toward, amount] pairs. */
export type Lighting = readonly (readonly [number, number])[]

/**
 * Turns a season's palette to the hour and the weather. `day` is the season by daylight;
 * `night` is a hand-made night where the season has one (winter), else night is the day
 * palette with a night sky, `nightExtras` (lamps lit, moonlight) and its land darkened by
 * the returned `lighting`, which the scene lays over everything outdoors after drawing.
 */
export const atmosphere = <P extends SkyPalette>(
  day: P,
  night: P | undefined,
  season: Season,
  c: Conditions,
  nightExtras: Partial<P> = {},
): { pal: P; lighting: Lighting } => {
  const lighting: (readonly [number, number])[] = []
  let p: P
  if (c.phase === 'night') {
    if (night) p = { ...night, cloud: 0x3a4258, cloudShade: 0x2a3044 }
    else {
      p = {
        ...day,
        skyTop: NIGHT_SKY[season][0],
        skyLow: NIGHT_SKY[season][1],
        moon: 0xf4ecd0,
        moonShade: 0xd9cfb0,
        moonHalo: 0x2c3a62,
        cloud: 0x3a4258,
        cloudShade: 0x2a3044,
        isDay: false,
        ...nightExtras,
      }
      lighting.push([0x0a1028, 0.55])
    }
    p = { ...p, starAmt: 1, cloudAmt: 0 }
  } else if (c.phase === 'dawn' || c.phase === 'dusk') {
    const isDawn = c.phase === 'dawn'
    p = {
      ...day,
      skyTop: isDawn ? 0x5a6aa8 : 0x3a3a7a,
      skyLow: isDawn ? 0xffb89a : 0xff9a6a,
      moon: 0xffe0b0,
      moonShade: 0xffc080,
      moonHalo: isDawn ? 0xffd2b8 : 0xffb890,
      cloud: isDawn ? 0xffd8c8 : 0xffb8a0,
      cloudShade: isDawn ? 0xc8a0b0 : 0xa87890,
      isDay: true,
      starAmt: 0,
      cloudAmt: 0,
    }
    lighting.push([0x2a1a38, 0.3])
  } else {
    p = { ...day, starAmt: 0, cloudAmt: 0 }
  }
  p = { ...p, showOrb: true, fogAmt: 0, rain: p.isDay ? 0xb8c8d8 : 0x5a6a80, fog: p.isDay ? 0xc8ccd4 : 0x30343e }

  // The weather, on top.
  const isStorm = c.lightning === 'near'
  if (c.cloud === 'partly') p = { ...p, cloudAmt: 0.6, starAmt: p.starAmt * 0.5 }
  if (c.cloud === 'overcast') {
    const gray = p.isDay ? 0x9aa2ae : 0x1a1e2a
    const heavy = c.intensity === 'heavy' ? 0.1 : 0
    const t = (isStorm ? 0.8 : c.precip !== 'none' ? 0.65 : 0.55) + heavy
    p = {
      ...p,
      skyTop: mixColor(p.skyTop, isStorm && p.isDay ? 0x5a6270 : gray, t),
      skyLow: mixColor(p.skyLow, gray, t),
      cloud: mixColor(p.cloud, isStorm ? 0x4a505c : gray, 0.45),
      cloudShade: mixColor(p.cloudShade, isStorm ? 0x343a44 : gray, 0.45),
      showOrb: false,
      starAmt: 0,
      cloudAmt: 1,
    }
    lighting.push([p.isDay ? 0x3a4250 : 0x05070c, isStorm ? 0.25 : 0.12 + heavy])
  }

  // What falls takes its color from the sky it falls through. Rain is darker than a bright
  // sky and lighter than a dark one, so it always shows; freezing rain the same, but icy.
  const snowFar = p.isDay ? 0xdfe6ee : 0x9fb0c8
  p = { ...p, rain: mixColor(p.skyLow, p.isDay ? 0x34405a : 0xd0dcf0, 0.5) }
  switch (c.precip) {
    case 'snow':
    case 'hail':
    case 'sleet':
      p = { ...p, speck: [0xffffff, 0xf4f8ff], speckFar: snowFar }
      break
    case 'mix':
      p = { ...p, speck: [0xffffff, p.rain], speckFar: snowFar }
      break
    case 'freezing': {
      const ice = mixColor(p.skyLow, p.isDay ? 0x1a6a8a : 0xc8f4ff, 0.55)
      p = { ...p, rain: ice, speck: [ice], speckFar: mixColor(ice, p.skyLow, 0.5) }
      break
    }
    case 'rain':
    case 'drizzle':
      p = { ...p, speck: [p.rain], speckFar: mixColor(p.rain, p.skyLow, 0.5) }
      break
  }
  if (c.precip === 'none' && c.isBlowing) {
    p = c.haze === 'dust' ? { ...p, speck: [0xd8b888, 0xc8a070], speckFar: 0xb89868 } : { ...p, speck: [0xffffff, 0xeef4fc], speckFar: snowFar }
  }

  // Hail and tornadoes come out of a sky with a sickly green cast.
  if (c.precip === 'hail' || c.isFunnel) {
    const green = p.isDay ? 0x5a7a62 : 0x1a2a22
    p = { ...p, skyTop: mixColor(p.skyTop, green, 0.45), skyLow: mixColor(p.skyLow, green, 0.5), cloud: mixColor(p.cloud, green, 0.3), cloudShade: mixColor(p.cloudShade, green, 0.35) }
  }
  // Drizzle hangs a damp gray veil.
  if (c.precip === 'drizzle' && c.haze === 'none') p = { ...p, fog: p.isDay ? 0xb8c0ca : 0x2a2e38, fogAmt: 0.16 }

  // Haze: fog, mist, smoke and the rest veil everything. Smoke, dust, haze and ash also
  // grade the whole view and the sky toward their own color; smoke and dust redden the sun.
  if (c.haze !== 'none') {
    const [color, amt] = HAZE[c.haze]
    const fog = p.isDay ? color : mixColor(color, 0x0c1018, 0.75)
    p = { ...p, fog, fogAmt: amt, starAmt: amt > 0.3 ? 0 : p.starAmt * 0.4, showOrb: p.showOrb && amt < 0.4 }
    const grade: Partial<Record<Haze, readonly [number, number]>> = {
      smoke: [0xa8602e, 0.55],
      dust: [0xc89a60, 0.55],
      haze: [0xe4dcb4, 0.4],
      ash: [0x4a4648, 0.72],
    }
    const g = grade[c.haze]
    if (g) {
      const tint = p.isDay ? g[0] : mixColor(g[0], 0x0c1018, 0.7)
      p = { ...p, skyTop: mixColor(p.skyTop, tint, g[1]), skyLow: mixColor(p.skyLow, tint, g[1] * 0.85), cloud: mixColor(p.cloud, tint, 0.4), cloudShade: mixColor(p.cloudShade, tint, 0.45) }
      lighting.push([tint, g[1] * 0.4])
    }
    if (c.haze === 'smoke' || c.haze === 'dust') p = { ...p, moon: p.isDay ? 0xff7a48 : 0xffa070, moonShade: p.isDay ? 0xe05a30 : 0xe08050, moonHalo: mixColor(p.moonHalo, color, 0.6), showOrb: true }
    // Ash falls like gray snow.
    if (c.haze === 'ash' && c.precip === 'none') p = { ...p, speck: [0xd0ccc8, 0xb8b4b0], speckFar: mixColor(0xa8a4a0, p.skyLow, 0.4) }
  }
  return { pal: p, lighting }
}

/** Lays `lighting` over every pixel of `px` that `keep` doesn't claim (sky, lights, the title). */
export const applyLighting = (px: Uint32Array, lighting: Lighting, keep: (i: number) => boolean) => {
  if (lighting.length === 0) return
  for (let i = 0; i < px.length; i++) {
    if (keep(i)) continue
    let c = px[i]!
    for (const [toward, t] of lighting) c = mixColor(c, toward, t)
    px[i] = c
  }
}

/** Sideways drift for what falls, in old pixels a tick. */
export const windPush = (wind: Wind) => (wind === 'windy' ? 0.7 : wind === 'breezy' ? 0.25 : 0)
