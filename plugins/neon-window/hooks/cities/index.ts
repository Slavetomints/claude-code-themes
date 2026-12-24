// Every neon city the theme knows, by the name the `city` option uses.

import type { City } from '../shared/city'
import { HALCYON } from './halcyon'

/** The neon cities, by key. */
export const CITIES: Record<string, City> = {
  halcyon: HALCYON,
}

/** The neon city drawn when none is named. */
export const DEFAULT_CITY = 'halcyon'

/** The neon city with that key, or the default one. */
export const cityNamed = (name: unknown): City => (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[DEFAULT_CITY]!
