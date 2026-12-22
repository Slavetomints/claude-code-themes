// Every city the theme knows, by the name the `city` option uses.

import type { City } from '../shared/city'
import { CHICAGO } from './chicago'
import { LONDON } from './london'
import { NEW_YORK } from './newyork'

export const CITIES: Record<string, City> = {
  chicago: CHICAGO,
  'new-york': NEW_YORK,
  london: LONDON,
}

export const DEFAULT_CITY = 'chicago'

export const cityNamed = (name: unknown): City => (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[DEFAULT_CITY]!
