// The real sky over the camp: every star to magnitude 5 where it actually stands right now
// for your coordinates, the Milky Way, the Moon at its real place and phase, Venus, Mars,
// Jupiter and Saturn, the Sun by day, and shooting stars (many more on the nights of the
// big meteor showers). Low-precision almanac formulas: good to well under a pixel.

import { LINES, STARS } from './stars'

const rad = Math.PI / 180
const sin = (deg: number) => Math.sin(deg * rad)
const cos = (deg: number) => Math.cos(deg * rad)
const asin = (x: number) => Math.asin(Math.max(-1, Math.min(1, x))) / rad
const atan2 = (y: number, x: number) => Math.atan2(y, x) / rad
const wrap = (deg: number) => ((deg % 360) + 360) % 360
/** Days since noon UTC on 1 January 2000. */
const days = (ms: number) => ms / 86_400_000 - 10_957.5

/** A place on Earth whose sky to draw, in degrees. */
export type Place = { lat: number; lon: number }

/** With no location set: mid-northern latitudes, at the longitude the host's clock implies. */
export const guessPlace = (): Place => ({ lat: 40, lon: Math.max(-180, Math.min(180, -new Date().getTimezoneOffset() / 4)) })

/** Local sidereal time, in degrees. */
export const siderealAt = (ms: number, lon: number) => wrap(280.46061837 + 360.98564736629 * days(ms) + lon)

/** Right ascension and declination to altitude and azimuth (from north, through east). */
export const toHorizon = (ra: number, dec: number, lat: number, lst: number) => {
  const H = lst - ra
  return {
    alt: asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H)),
    az: wrap(atan2(-sin(H) * cos(dec), cos(lat) * sin(dec) - sin(lat) * cos(dec) * cos(H))),
  }
}

/** Altitude and azimuth back to right ascension and declination. */
export const toEquator = (alt: number, az: number, lat: number, lst: number) => {
  const H = atan2(-sin(az) * cos(alt), cos(lat) * sin(alt) - sin(lat) * cos(alt) * cos(az))
  return { ra: wrap(lst - H), dec: asin(sin(lat) * sin(alt) + cos(lat) * cos(alt) * cos(az)) }
}

const OBLIQUITY = 23.439
const fromEcliptic = (lon: number, lat: number) => ({
  ra: wrap(atan2(sin(lon) * cos(OBLIQUITY) - Math.tan(lat * rad) * sin(OBLIQUITY), cos(lon))),
  dec: asin(sin(lat) * cos(OBLIQUITY) + cos(lat) * sin(OBLIQUITY) * sin(lon)),
})

const sunLongitude = (d: number) => {
  const g = 357.529 + 0.98560028 * d
  return wrap(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.02 * sin(2 * g))
}

/** Where the sun is in the sky at a moment, as right ascension and declination. */
export const sunAt = (ms: number) => fromEcliptic(sunLongitude(days(ms)), 0)

/** The Moon: where it is, how much of it is lit, and whether it's waxing. */
export const moonAt = (ms: number) => {
  const d = days(ms)
  const L = 218.316 + 13.176396 * d
  const M = 134.963 + 13.064993 * d
  const F = 93.272 + 13.22935 * d
  const D = 297.85 + 12.190749 * d
  const Ms = 357.529 + 0.98560028 * d
  const lon = L + 6.289 * sin(M) + 1.274 * sin(2 * D - M) + 0.658 * sin(2 * D) + 0.214 * sin(2 * M) - 0.186 * sin(Ms) - 0.114 * sin(2 * F)
  const lat = 5.128 * sin(F)
  const sun = sunLongitude(d)
  const elongation = Math.acos(Math.max(-1, Math.min(1, cos(lat) * cos(lon - sun)))) / rad
  return { ...fromEcliptic(lon, lat), lit: (1 - cos(elongation)) / 2, isWaxing: wrap(lon - sun) < 180 }
}

// Orbital elements at J2000 (JPL's approximate Keplerian elements): semi-major axis (AU),
// eccentricity, inclination, mean longitude and its rate a century, longitude of perihelion,
// longitude of the ascending node. Good to a fraction of a degree for centuries around now.
type Elements = readonly [number, number, number, number, number, number, number]
const EARTH: Elements = [1.00000261, 0.01671123, -0.00001531, 100.46457166, 35999.37244981, 102.93768193, 0]
/** The bright planets, with their orbital elements, brightness and color. */
export const PLANETS = [
  { name: 'Venus', el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 58517.81538729, 131.60246718, 76.67984255] as Elements, H: -4.4, color: 0xfffbea },
  { name: 'Mars', el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, 19140.30268499, -23.94362959, 49.55953891] as Elements, H: -1.52, color: 0xffa070 },
  { name: 'Jupiter', el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 3034.74612775, 14.72847983, 100.47390909] as Elements, H: -9.4, color: 0xfff0d6 },
  { name: 'Saturn', el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 1222.49362201, 92.59887831, 113.66242448] as Elements, H: -8.88, color: 0xf4e0a8 },
] as const

const heliocentric = (el: Elements, T: number) => {
  const [a, e, I, L0, rate, varpi, node] = el
  const M = wrap(L0 + rate * T - varpi) * rad
  let E = M + e * Math.sin(M)
  for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E))
  const xp = a * (Math.cos(E) - e)
  const yp = a * Math.sqrt(1 - e * e) * Math.sin(E)
  const w = varpi - node
  return {
    x: (cos(w) * cos(node) - sin(w) * sin(node) * cos(I)) * xp + (-sin(w) * cos(node) - cos(w) * sin(node) * cos(I)) * yp,
    y: (cos(w) * sin(node) + sin(w) * cos(node) * cos(I)) * xp + (-sin(w) * sin(node) + cos(w) * cos(node) * cos(I)) * yp,
    z: sin(w) * sin(I) * xp + cos(w) * sin(I) * yp,
  }
}

/** Each bright planet's place in the sky and its magnitude. */
export const planetsAt = (ms: number) => {
  const T = days(ms) / 36525
  const earth = heliocentric(EARTH, T)
  return PLANETS.map(p => {
    const h = heliocentric(p.el, T)
    const g = { x: h.x - earth.x, y: h.y - earth.y, z: h.z - earth.z }
    const r = Math.hypot(h.x, h.y, h.z)
    const delta = Math.hypot(g.x, g.y, g.z)
    const eq = fromEcliptic(atan2(g.y, g.x), asin(g.z / delta))
    // Phase is left out, so cap Venus near its real best.
    return { name: p.name, ...eq, mag: Math.max(-4.8, p.H + 5 * Math.log10(r * delta)), color: p.color }
  })
}

/** Equatorial to galactic coordinates: `b` is degrees off the Milky Way's plane. */
export const toGalaxy = (ra: number, dec: number) => {
  const da = ra - 192.85948
  const pole = 27.12825
  return {
    l: wrap(122.93192 - atan2(cos(dec) * sin(da), sin(dec) * cos(pole) - cos(dec) * sin(pole) * cos(da))),
    b: asin(sin(dec) * sin(pole) + cos(dec) * cos(pole) * cos(da)),
  }
}

const hash = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const smooth = (t: number) => t * t * (3 - 2 * t)
/** Value noise, wrapping every `period` cells across. */
const noise = (x: number, y: number, period: number) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = smooth(x - xi)
  const fy = smooth(y - yi)
  const at = (i: number, j: number) => hash(((i % period) + period) % period, j)
  return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy
}

/**
 * How bright the Milky Way is at a point in galactic coordinates, 0 to about 1: a band
 * along the plane, thick and bright toward the center in Sagittarius, split down the middle
 * by the Great Rift from Cygnus to Scorpius, mottled with star clouds.
 */
export const milkyWayAt = (l: number, b: number) => {
  const lw = l > 180 ? l - 360 : l
  const width = 6 + 7 * Math.exp(-((lw / 35) ** 2))
  const band = Math.exp(-((b / width) ** 2))
  if (band < 0.02) return 0
  const strength = 0.35 + 0.65 * Math.exp(-((lw / 70) ** 2))
  const rift = 1 - 0.7 * Math.exp(-(((b - 1) / 2.4) ** 2)) * Math.exp(-(((lw - 25) / 50) ** 2))
  const clouds = 0.45 + 0.9 * (0.65 * noise(l / 5, b / 5 + 40, 72) + 0.35 * noise(l / 1.8, b / 1.8 + 80, 200))
  return band * strength * rift * clouds
}

// The big annual meteor showers: month, day of peak, roughly how many an hour at best, and the
// radiant they stream from (right ascension and declination, degrees, J2000): Boötes for the
// Quadrantids, Perseus for the Perseids, Gemini for the Geminids, and so on.
const SHOWERS = [
  ['Quadrantids', 1, 3, 80, 230, 49],
  ['Lyrids', 4, 22, 18, 271, 34],
  ['Eta Aquariids', 5, 6, 50, 338, -1],
  ['Delta Aquariids', 7, 30, 25, 340, -16],
  ['Perseids', 8, 12, 100, 48, 58],
  ['Orionids', 10, 21, 20, 95, 16],
  ['Leonids', 11, 17, 15, 152, 22],
  ['Geminids', 12, 14, 150, 112, 33],
  ['Ursids', 12, 22, 10, 217, 76],
] as const

/** The meteor shower going on at a moment, if any, how strong it is now (per hour), and its radiant. */
export const showerAt = (ms: number): { name: string; rate: number; ra: number; dec: number } | undefined => {
  const year = new Date(ms).getUTCFullYear()
  let best: { name: string; rate: number; ra: number; dec: number } | undefined
  for (const [name, month, day, peak, ra, dec] of SHOWERS) {
    for (const y of [year - 1, year, year + 1]) {
      const off = (ms - Date.UTC(y, month - 1, day)) / 86_400_000
      const rate = peak * Math.exp(-((off / 1.6) ** 2))
      if (rate > 2 && (!best || rate > best.rate)) best = { name, rate, ra, dec }
    }
  }
  return best
}

/** A star's color from its B-V index (in tenths): blue-white through white to orange. */
const starColor = (bv: number) =>
  bv < 0 ? 0xb4c8ff : bv < 3 ? 0xd4e0ff : bv < 6 ? 0xfaf6ff : bv < 10 ? 0xfff0cc : bv < 14 ? 0xffd6a0 : 0xffb880

/**
 * How the sky maps onto the picture: azimuth runs across (centered on `centerAz`, `degX`
 * degrees a pixel) and altitude up from the horizon line (`degY` a pixel; a little coarser
 * than across, so a thin strip still shows a good height of sky).
 */
export type Dome = { w: number; horizon: number; centerAz: number; degX: number; degY: number }

/** How the sky maps onto a picture w pixels wide with the horizon at a row, looking toward an azimuth. */
export const makeDome = (w: number, horizon: number, fov: number, centerAz: number, maxAlt = 80): Dome => {
  const degX = fov / w
  return { w, horizon, centerAz, degX, degY: Math.min(degX * 1.6, maxAlt / Math.max(1, horizon)) }
}

/** Where a point of sky, by altitude and azimuth, lands in the picture. */
export const project = (d: Dome, alt: number, az: number) => {
  const off = wrap(az - d.centerAz + 180) - 180
  return { x: d.w / 2 + off / d.degX, y: d.horizon - alt / d.degY }
}

/** Where a pixel of sky looks: its altitude and azimuth. */
const unproject = (d: Dome, x: number, y: number) => ({ alt: (d.horizon - y) / d.degY, az: wrap(d.centerAz + (x - d.w / 2) * d.degX) })

/** A star or planet in the picture: its pixel, its brightness, its color and its twinkle. */
export type Light = { i: number; mag: number; color: number; seed: number }
/** Where the sun or moon lands in the picture, and how high it stands. */
export type Body = { x: number; y: number; alt: number }

/** Everything in the sky at one moment, already placed on the picture. */
export type Chart = {
  at: number
  /** The Milky Way's brightness at each pixel above the horizon. */
  galaxy: Float32Array
  stars: Light[]
  planets: (Light & Body)[]
  /** Pixels on the constellations' stick figures. */
  figures: Int32Array
  moon: Body & { lit: number; isWaxing: boolean }
  sun: Body & { az: number }
}

/** Charts the sky at `ms` from `place` onto a dome `h` pixels tall. */
export const chartSky = (d: Dome, h: number, place: Place, ms: number, withFigures: boolean): Chart => {
  const lst = siderealAt(ms, place.lon)
  const { w, horizon } = d
  const galaxy = new Float32Array(w * h)
  for (let y = 0; y < Math.min(h, horizon + 2); y++) {
    for (let x = 0; x < w; x++) {
      const { alt, az } = unproject(d, x + 0.5, y + 0.5)
      const eq = toEquator(alt, az, place.lat, lst)
      const g = toGalaxy(eq.ra, eq.dec)
      galaxy[y * w + x] = milkyWayAt(g.l, g.b)
    }
  }
  const place2 = (ra: number, dec: number) => {
    const hz = toHorizon(ra, dec, place.lat, lst)
    const p = project(d, hz.alt, hz.az)
    return { ...p, alt: hz.alt }
  }
  const stars: Light[] = []
  for (let k = 0; k < STARS.length; k += 4) {
    const p = place2(STARS[k]! / 100, STARS[k + 1]! / 100)
    const x = Math.floor(p.x)
    const y = Math.floor(p.y)
    if (p.alt < -1 || x < 0 || x >= w || y < 0 || y >= h) continue
    stars.push({ i: y * w + x, mag: STARS[k + 2]! / 10, color: starColor(STARS[k + 3]!), seed: k })
  }
  const figures: number[] = []
  if (withFigures) {
    for (const line of LINES) {
      for (let k = 0; k + 3 < line.length; k += 2) {
        const a = place2(line[k]! / 100, line[k + 1]! / 100)
        const b = place2(line[k + 2]! / 100, line[k + 3]! / 100)
        if (a.alt < 0 || b.alt < 0 || Math.abs(a.x - b.x) > w / 3) continue
        const n = Math.ceil(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)))
        // Leave a gap at each end so the stars stand clear of their lines.
        for (let s = 2; s <= n - 2; s++) {
          const x = Math.floor(a.x + ((b.x - a.x) * s) / n)
          const y = Math.floor(a.y + ((b.y - a.y) * s) / n)
          if (x >= 0 && x < w && y >= 0 && y < h) figures.push(y * w + x)
        }
      }
    }
  }
  const planets = planetsAt(ms).flatMap((p, n) => {
    const at = place2(p.ra, p.dec)
    const x = Math.floor(at.x)
    const y = Math.floor(at.y)
    if (at.alt < 0 || x < 0 || x >= w || y < 0 || y >= h) return []
    return [{ i: y * w + x, mag: Math.max(-4.8, p.mag), color: p.color, seed: 9000 + n, x: at.x, y: at.y, alt: at.alt }]
  })
  const m = moonAt(ms)
  const s = sunAt(ms)
  const sunHz = toHorizon(s.ra, s.dec, place.lat, lst)
  return {
    at: ms,
    galaxy,
    stars,
    planets,
    figures: Int32Array.from(figures),
    moon: { ...place2(m.ra, m.dec), lit: m.lit, isWaxing: m.isWaxing },
    sun: { ...project(d, sunHz.alt, sunHz.az), alt: sunHz.alt, az: sunHz.az },
  }
}
