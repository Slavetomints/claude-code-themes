// What a city is, as the skyline engine draws it: its landmark towers, built from a few
// simple parts, the look of its ordinary buildings, its water and what moves through it.
// A new city is a new file in cities/ and an entry in CITIES; the engine does the rest.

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

/** How a facade's windows are laid out: a grid, long horizontal bands, or vertical ribs. */
export type Windows = 'grid' | 'bands' | 'ribs' | 'none'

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
  /** Fireworks over the water on summer nights, on the weekdays given (0 is Sunday). */
  | { kind: 'fireworks'; at: number; days: readonly number[] }

export type City = {
  name: string
  /** Big pixel letters on the welcome card when no title is set. */
  title: string
  /** Water filling the view from `from` (a share of the width) to the right edge. */
  water?: { from: number; freezes: boolean }
  /** Colors for the ordinary buildings between the landmarks. */
  facades: readonly number[]
  landmarks: readonly Landmark[]
  movers: readonly Mover[]
}
