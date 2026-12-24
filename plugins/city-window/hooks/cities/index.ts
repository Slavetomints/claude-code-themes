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

/** Every city the city theme draws, by the key the `city` option takes. */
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

const CITY_KEYS = Object.keys(CITIES)

/**
 * Resolve the `city` option to a city. The option is required, so there is no default city;
 * if the name is somehow missing or unknown, fall back to a random one rather than a fixed
 * favourite, so no single city is privileged.
 */
export const cityNamed = (name: unknown): City =>
  (typeof name === 'string' && CITIES[name.toLowerCase()]) || CITIES[CITY_KEYS[Math.floor(Math.random() * CITY_KEYS.length)]!]!
