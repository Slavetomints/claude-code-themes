// Chicago from a high-rise west of the Loop, looking east: Willis Tower close on the left,
// the Loop and River North across the middle, the Hancock up by the lake, and Lake
// Michigan out to the horizon with Navy Pier's wheel turning on it.

import type { City } from '../shared/city'

/** Chicago: Willis Tower, the Hancock, Trump Tower, Marina City, the L, Lake Michigan and Navy Pier. */
export const CHICAGO: City = {
  name: 'Chicago',
  title: 'CHICAGO',
  home: { lat: 41.8781, lon: -87.6298, timeZone: 'America/Chicago', country: 'US' },
  water: { from: 0.68, freezes: true },
  facades: [0x3a3e46, 0x4a4f58, 0x5a5048, 0x6a6258, 0x2e323a, 0x8a8478, 0x4a5a6a, 0x7a6a5a],
  landmarks: [
    {
      // Marina City: two corncob towers by the river.
      name: 'Marina City',
      at: 0.17,
      color: 0xd8d0c0,
      parts: [
        { kind: 'cylinder', x: -3.5, w: 3, h: 0.3 },
        { kind: 'cylinder', x: 0.5, w: 3, h: 0.3 },
      ],
    },
    {
      // Willis Tower: nine bundled black tubes stepping down, two white masts on top.
      name: 'Willis Tower',
      at: 0.28,
      color: 0x1c1e22,
      parts: [
        { kind: 'block', x: -4.5, w: 9, h: 0.5, windows: 'bands' },
        { kind: 'block', x: -4.5, w: 3, h: 0.6, windows: 'bands' },
        { kind: 'block', x: 1.5, w: 3, h: 0.7, windows: 'bands' },
        { kind: 'block', x: -1.5, w: 3, h: 0.82, windows: 'bands' },
        { kind: 'antenna', x: -1, from: 0.82, len: 0.13 },
        { kind: 'antenna', x: 0.5, from: 0.82, len: 0.11 },
      ],
    },
    {
      // St. Regis: three blue-glass stacks, each set a little off the one below.
      name: 'St. Regis',
      at: 0.37,
      color: 0x4f7ea8,
      parts: [
        { kind: 'block', x: -3, w: 5, h: 0.36, windows: 'bands' },
        { kind: 'block', x: -2, w: 5, h: 0.48, windows: 'bands' },
        { kind: 'block', x: -2.5, w: 4, h: 0.58, windows: 'bands' },
      ],
    },
    {
      // Trump Tower: silver setbacks and a spire.
      name: 'Trump Tower',
      at: 0.45,
      color: 0x9ab0c2,
      parts: [
        { kind: 'block', x: -3.5, w: 7, h: 0.42, windows: 'ribs' },
        { kind: 'block', x: -2.5, w: 5, h: 0.56, windows: 'ribs' },
        { kind: 'block', x: -1.5, w: 3, h: 0.66, windows: 'ribs' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.66, len: 0.1 },
      ],
    },
    {
      // Aon Center: a plain white slab, ribbed top to bottom.
      name: 'Aon Center',
      at: 0.53,
      color: 0xdcdad2,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.64, windows: 'ribs' }],
    },
    {
      // The Hancock: a dark tapering tower braced with X's, two masts on top.
      name: '875 North Michigan',
      at: 0.62,
      color: 0x24262a,
      parts: [
        { kind: 'taper', x: -3.5, w: 7, wTop: 4.5, h: 0.64, xbrace: true },
        { kind: 'antenna', x: -1.5, from: 0.64, len: 0.14 },
        { kind: 'antenna', x: 1, from: 0.64, len: 0.14 },
      ],
    },
  ],
  movers: [
    { kind: 'train', colors: { body: 0xa8acb4, stripe: 0x5a5e66 } },
    { kind: 'wheel', at: 0.9 },
    { kind: 'sailboats' },
    { kind: 'planes' },
    // Navy Pier's summer fireworks, Wednesday and Saturday nights.
    { kind: 'fireworks', at: 0.9, days: [3, 6] },
  ],
}
