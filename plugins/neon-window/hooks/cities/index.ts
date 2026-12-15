// Every neon city the theme knows, by the name the `city` option uses.

import type { City } from '../shared/city'
import { HALCYON } from './halcyon'

export const CITIES: Record<string, City> = {
  halcyon: HALCYON,
}

export const DEFAULT_CITY = 'halcyon'

export const cityNamed = (name: unknown): City => (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[DEFAULT_CITY]!
