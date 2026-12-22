// Every city the theme knows, by the name the `city` option uses.

import type { City } from '../shared/city'
import { CHICAGO } from './chicago'
import { HONG_KONG } from './hongkong'
import { LONDON } from './london'
import { NEW_YORK } from './newyork'
import { PARIS } from './paris'
import { TOKYO } from './tokyo'
import { TORONTO } from './toronto'

export const CITIES: Record<string, City> = {
  chicago: CHICAGO,
  'new-york': NEW_YORK,
  london: LONDON,
  tokyo: TOKYO,
  paris: PARIS,
  toronto: TORONTO,
  'hong-kong': HONG_KONG,
}

export const DEFAULT_CITY = 'chicago'

export const cityNamed = (name: unknown): City => (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[DEFAULT_CITY]!
