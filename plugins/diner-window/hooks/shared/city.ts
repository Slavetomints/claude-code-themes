// What a city is, as the skyline engine draws it: its landmark towers, built from a few
// simple parts, the look of its ordinary buildings, its water and what moves through it.
// A new city is a new file in cities/ and an entry in CITIES; the engine does the rest.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

/**
 * One piece of a landmark. `x` is the piece's left edge and `w` its width, in old pixels
 * from the landmark's middle; `h` is how tall it stands, as a share of the view's height,
 * measured up from the bottom of the window.
 */
export type Part =
  /** A straight block: most of a skyscraper. `windows` says how its windows run. */
  | { kind: 'block'; x: number; w: number; h: number; color?: number; windows?: Windows }
  /** A block narrowing as it rises, like the Hancock. `xbrace` draws its X-bracing. */
  | { kind: 'taper'; x: number; w: number; wTop: number; h: number; color?: number; xbrace?: boolean }
  /** A round tower seen from the side, with rings of balconies, like Marina City. */
  | { kind: 'cylinder'; x: number; w: number; h: number; color?: number }
  /** A thin mast from height `from` up `len`, with a blinking beacon on top. */
  | { kind: 'antenna'; x: number; from: number; len: number }
  /** A spire tapering to a point. */
  | { kind: 'spire'; x: number; w: number; from: number; len: number; color?: number }
  /** A stepped pyramid, like an arcology: `steps` tiers, each narrower than the one below. */
  | { kind: 'pyramid'; x: number; w: number; h: number; steps: number; color?: number }
  /** A ring of light around a tower at height `at`, `w` old pixels wide. */
  | { kind: 'ring'; x: number; w: number; at: number }
  /** A sky-bridge between towers at height `at`, from `x` across `w` old pixels. */
  | { kind: 'bridge'; x: number; w: number; at: number }
  /** A holographic screen on a facade: `w` wide, from height `from` up `h`. */
  | { kind: 'screen'; x: number; w: number; from: number; h: number }
  /**
   * The Eiffel Tower: a curved iron lattice on four arched legs, two platforms and a mast to a
   * point. `w` is the splay of its feet and `h` the tip's height. Draws its own spire; a city
   * using it needs no separate spire part.
   */
  | { kind: 'eiffel'; x: number; w: number; h: number; color?: number }

/** How a facade's windows are laid out: a grid, long horizontal bands, or vertical ribs. */
export type Windows = 'grid' | 'bands' | 'ribs' | 'none'

/** One landmark of a city's skyline: its name, where it stands across the view, its color and the parts it's drawn from. */
export type Landmark = {
  name: string
  /** Where its middle stands, as a share of the view's width. */
  at: number
  /** The landmark's main color; parts can override it. */
  color: number
  parts: Part[]
}

/** Something that moves through the city. */
export type Mover =
  /** An elevated train, like Chicago's L. */
  | { kind: 'train'; colors: { body: number; stripe: number } }
  /** A Ferris wheel on a pier out into the water, lit at night. */
  | { kind: 'wheel'; at: number }
  /** Sailboats on the water in summer. */
  | { kind: 'sailboats' }
  /** Planes crossing the sky, blinking at night. */
  | { kind: 'planes' }
  /**
   * A bridge across the water, its middle at `at` (a share of the width). `suspension` draws
   * towers and swooping cables, like the Golden Gate; `arch` a single steel arch with hangers,
   * like Sydney's Harbour Bridge. `color` is its ironwork.
   */
  | { kind: 'bridge'; style: 'suspension' | 'arch'; at: number; color: number }
  /** Sydney's Opera House: white sail-shells on a point at the water's edge, its middle at `at`. */
  | { kind: 'opera'; at: number }
  /** Fireworks over the water on summer nights, on the weekdays given (0 is Sunday). */
  | { kind: 'fireworks'; at: number; days: readonly number[] }

/** What makes a city neon: glowing trim, signs, screens, flying cars, searchlights, smog. */
export type Neon = {
  /** The colors of its signs and trim. */
  colors: readonly number[]
  /** Holographic billboards among the ordinary towers, per 100 columns. */
  billboards: number
  /** Lanes of flying cars. */
  lanes: number
  /** Searchlights sweeping the clouds at night. */
  searchlights: number
  /** How thick the smog lies low in the sky, 0 to 1. */
  smog: number
}

/** A city the skyline engine can draw: its name and title, its real place (if it has one), its landmarks, its water and its palette. */
export type City = {
  name: string
  /**
   * Where a real city is: its own weather and local time come from there (the welcome card
   * says so). Invented cities leave it out and show the weather where you are.
   */
  home?: { lat: number; lon: number; timeZone: string; country: string }
  /** Big pixel letters on the welcome card when no title is set. */
  title: string
  /** Water filling the view from `from` (a share of the width) to the right edge. */
  water?: { from: number; freezes: boolean }
  /** Colors for the ordinary buildings between the landmarks. */
  facades: readonly number[]
  landmarks: readonly Landmark[]
  movers: readonly Mover[]
  /** For a neon city: its glow. */
  neon?: Neon
  /** Its own sky, when it isn't the usual blue: by day, and low on the horizon at night. */
  sky?: { dayTop: number; dayLow: number; nightTop: number; nightLow: number }
}
