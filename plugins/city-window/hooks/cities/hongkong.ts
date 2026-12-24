// Hong Kong across Victoria Harbour: the ICC tall across the water in Kowloon, Two IFC on the
// island, the X-braced Bank of China and Central Plaza's pyramid crown, the harbour busy with
// ferries and junks, and fireworks over the water on weekend nights.

import type { City } from '../shared/city'

/** Hong Kong: ICC, Two IFC and the Bank of China Tower across the harbour. */
export const HONG_KONG: City = {
  name: 'Hong Kong',
  title: 'HONG KONG',
  home: { lat: 22.3193, lon: 114.1694, timeZone: 'Asia/Hong_Kong', country: 'HK' },
  water: { from: 0.7, freezes: false },
  facades: [0x3a4450, 0x45505c, 0x55606c, 0x60564c, 0x3e4a58, 0x6a6052, 0x4a5868, 0x2c3440],
  landmarks: [
    {
      // The International Commerce Centre: the tallest, a tapering glass shaft.
      name: 'ICC',
      at: 0.12,
      color: 0x8fb0c0,
      parts: [{ kind: 'taper', x: -3, w: 6, wTop: 3.5, h: 0.82 }],
    },
    {
      // Two IFC: a tapering tower with a notched, buttressed crown.
      name: 'Two IFC',
      at: 0.24,
      color: 0x9aa8b4,
      parts: [
        { kind: 'taper', x: -3, w: 6, wTop: 3, h: 0.7 },
        { kind: 'spire', x: -1.5, w: 1, from: 0.7, len: 0.05 },
        { kind: 'spire', x: 0.5, w: 1, from: 0.7, len: 0.05 },
      ],
    },
    {
      // The Bank of China Tower: an angular prism braced with great X's.
      name: 'Bank of China Tower',
      at: 0.37,
      color: 0x8aa0b0,
      parts: [
        { kind: 'taper', x: -2.5, w: 5, wTop: 2, h: 0.76, xbrace: true },
        { kind: 'antenna', x: -0.8, from: 0.76, len: 0.12 },
        { kind: 'antenna', x: 0.8, from: 0.76, len: 0.12 },
      ],
    },
    {
      // Central Plaza: a tower to a pyramid crown lit with a neon clock.
      name: 'Central Plaza',
      at: 0.48,
      color: 0xc0a86a,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.62, windows: 'grid' },
        { kind: 'pyramid', x: -1.5, w: 3, h: 0.72, steps: 2, color: 0xd8b86a },
        { kind: 'spire', x: -0.5, w: 1, from: 0.72, len: 0.06 },
      ],
    },
    {
      // The Center: a slim tower that glows through the colour spectrum at night.
      name: 'The Center',
      at: 0.58,
      color: 0x5f7a88,
      parts: [{ kind: 'block', x: -2, w: 4, h: 0.58, windows: 'grid' }],
    },
    {
      // Exchange Square and the harbourfront towers.
      name: 'Exchange Square',
      at: 0.65,
      color: 0x6a6a5e,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.46, windows: 'grid' }],
    },
  ],
  movers: [
    { kind: 'sailboats' },
    { kind: 'planes' },
    // Harbour fireworks on weekend nights.
    { kind: 'fireworks', at: 0.85, days: [5, 6] },
  ],
}
