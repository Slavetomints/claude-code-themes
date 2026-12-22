// Every city the theme knows, by the name the `city` option uses.

import type { City } from '../shared/city'
import { CHICAGO } from './chicago'
import { HONG_KONG } from './hongkong'
import { LONDON } from './london'
import { LOS_ANGELES } from './losangeles'
import { NEW_YORK } from './newyork'
import { PARIS } from './paris'
import { SAN_FRANCISCO } from './sanfrancisco'
import { SEATTLE } from './seattle'
import { SYDNEY } from './sydney'
import { TOKYO } from './tokyo'
import { TORONTO } from './toronto'

export const CITIES: Record<string, City> = {
  chicago: CHICAGO,
  'new-york': NEW_YORK,
  'los-angeles': LOS_ANGELES,
  seattle: SEATTLE,
  'san-francisco': SAN_FRANCISCO,
  london: LONDON,
  paris: PARIS,
  tokyo: TOKYO,
  'hong-kong': HONG_KONG,
  toronto: TORONTO,
  sydney: SYDNEY,
}

export const DEFAULT_CITY = 'chicago'

export const cityNamed = (name: unknown): City => (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[DEFAULT_CITY]!
