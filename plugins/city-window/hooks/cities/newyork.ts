// Manhattan from the water, looking uptown: One World Trade close on the left, the Empire
// State and the Chrysler across the middle, One Vanderbilt and 432 Park beyond, and the
// harbor opening out to the right with the ferries and sailboats on it.

import type { City } from '../shared/city'

/** New York: One World Trade Center, the Empire State and Chrysler buildings and Midtown's towers. */
export const NEW_YORK: City = {
  name: 'New York',
  title: 'NEW YORK',
  home: { lat: 40.7128, lon: -74.006, timeZone: 'America/New_York', country: 'US' },
  water: { from: 0.72, freezes: false },
  facades: [0x3e424a, 0x4e4a44, 0x5a5650, 0x6a6460, 0x3a4450, 0x7a7268, 0x4a5460, 0x2e3240],
  landmarks: [
    {
      // One World Trade Center: a tapered glass obelisk with a tall spire.
      name: 'One World Trade Center',
      at: 0.09,
      color: 0x9ab8c8,
      parts: [
        { kind: 'taper', x: -3, w: 6, wTop: 3, h: 0.74 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.74, len: 0.16 },
      ],
    },
    {
      // The Woolworth Building: a slim neo-gothic tower with a green copper crown.
      name: 'Woolworth Building',
      at: 0.18,
      color: 0x8a7e6a,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.4, windows: 'ribs' },
        { kind: 'block', x: -1.5, w: 3, h: 0.52, windows: 'ribs' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.52, len: 0.08, color: 0x5a8a6a },
      ],
    },
    {
      // The Empire State Building: limestone setbacks to a mast, floodlit at the top.
      name: 'Empire State Building',
      at: 0.31,
      color: 0x8e8c84,
      parts: [
        { kind: 'block', x: -4, w: 8, h: 0.46, windows: 'ribs' },
        { kind: 'block', x: -2.5, w: 5, h: 0.64, windows: 'ribs' },
        { kind: 'block', x: -1.5, w: 3, h: 0.76, windows: 'ribs' },
        { kind: 'antenna', x: 0, from: 0.76, len: 0.16 },
      ],
    },
    {
      // The Chrysler Building: a stepped steel sunburst crown and a needle spire.
      name: 'Chrysler Building',
      at: 0.42,
      color: 0xaea890,
      parts: [
        { kind: 'block', x: -3, w: 6, h: 0.5, windows: 'bands' },
        { kind: 'block', x: -2, w: 4, h: 0.6, windows: 'bands' },
        { kind: 'pyramid', x: -1.5, w: 3, h: 0.72, steps: 4, color: 0xc8c4ac },
        { kind: 'spire', x: -0.5, w: 1, from: 0.72, len: 0.13 },
      ],
    },
    {
      // One Vanderbilt: a tapering glass tower by Grand Central.
      name: 'One Vanderbilt',
      at: 0.5,
      color: 0x9ab0c0,
      parts: [{ kind: 'taper', x: -3, w: 6, wTop: 3.5, h: 0.7 }],
    },
    {
      // The Bank of America Tower: a crystalline tower with a tall spire.
      name: 'Bank of America Tower',
      at: 0.57,
      color: 0x8fb0b8,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.58, windows: 'grid' },
        { kind: 'spire', x: -0.5, w: 1, from: 0.58, len: 0.16 },
      ],
    },
    {
      // 432 Park Avenue: a slender square column, a grid of square windows all the way up.
      name: '432 Park Avenue',
      at: 0.63,
      color: 0xcfc8ba,
      parts: [{ kind: 'block', x: -1.5, w: 3, h: 0.84, windows: 'grid' }],
    },
    {
      // 30 Hudson Yards: a glass tower with a jutting observation deck near the top.
      name: '30 Hudson Yards',
      at: 0.69,
      color: 0x6f8a9a,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.6, windows: 'grid' },
        { kind: 'block', x: -3.5, w: 3, h: 0.56, windows: 'none' },
      ],
    },
  ],
  movers: [
    { kind: 'sailboats' },
    { kind: 'planes' },
    // Harbor fireworks on summer weekend nights.
    { kind: 'fireworks', at: 0.86, days: [5, 6] },
  ],
}
