// San Francisco toward the Golden Gate: the Transamerica Pyramid's white needle, the tapering
// Salesforce Tower over the skyline, the bank towers of the Financial District, Coit Tower
// on its hill, and the Golden Gate Bridge standing in international orange across the strait.

import type { City } from '../shared/city'

/** San Francisco: the Transamerica Pyramid, Salesforce Tower and Coit Tower. */
export const SAN_FRANCISCO: City = {
  name: 'San Francisco',
  title: 'SAN FRANCISCO',
  home: { lat: 37.7749, lon: -122.4194, timeZone: 'America/Los_Angeles', country: 'US' },
  water: { from: 0.72, freezes: false },
  facades: [0x6a6258, 0x7a7060, 0x8a7e6a, 0x5a564c, 0x9a8c74, 0x4a545e, 0x6e6a60, 0x3a4048],
  landmarks: [
    {
      // The Transamerica Pyramid: a slender white needle narrowing to a point.
      name: 'Transamerica Pyramid',
      at: 0.14,
      color: 0xdcd8cc,
      parts: [
        { kind: 'taper', x: -2.5, w: 5, wTop: 0.5, h: 0.72 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.72, len: 0.06 },
      ],
    },
    {
      // Salesforce Tower: a tapering glass tower, the tallest, crowned with a light sculpture.
      name: 'Salesforce Tower',
      at: 0.28,
      color: 0x8fa8b8,
      parts: [{ kind: 'taper', x: -3, w: 6, wTop: 3.5, h: 0.8 }],
    },
    {
      // 555 California Street: a dark bay-windowed monolith.
      name: '555 California',
      at: 0.4,
      color: 0x3a3832,
      parts: [{ kind: 'block', x: -2.5, w: 5, h: 0.56, windows: 'grid' }],
    },
    {
      // 181 Fremont: a braced residential spire.
      name: '181 Fremont',
      at: 0.5,
      color: 0x6a7a86,
      parts: [
        { kind: 'taper', x: -2, w: 4, wTop: 2, h: 0.6, xbrace: true },
        { kind: 'spire', x: -0.5, w: 1, from: 0.6, len: 0.08 },
      ],
    },
    {
      // Coit Tower on Telegraph Hill: a short round column.
      name: 'Coit Tower',
      at: 0.6,
      color: 0xc8c0ac,
      parts: [{ kind: 'cylinder', x: -1.5, w: 3, h: 0.34 }],
    },
    {
      // The Embarcadero towers down by the water.
      name: 'Embarcadero Center',
      at: 0.67,
      color: 0x5a6068,
      parts: [{ kind: 'block', x: -2, w: 4, h: 0.44, windows: 'grid' }],
    },
  ],
  movers: [
    // The Golden Gate Bridge across the strait, in international orange.
    { kind: 'bridge', style: 'suspension', at: 0.85, color: 0xc24a2c },
    { kind: 'sailboats' },
    { kind: 'planes' },
  ],
}
