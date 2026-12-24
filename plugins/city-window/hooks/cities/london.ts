// London along the Thames, looking east: Big Ben and St Paul's on the left, the Gherkin, the
// Cheesegrater and the Walkie-Talkie across the City, the Shard standing over it all, Canary
// Wharf beyond, and the river opening out to the right with the London Eye turning on the bank.

import type { City } from '../shared/city'

/** London's skyline along the Thames, with the Eye turning. */
export const LONDON: City = {
  name: 'London',
  title: 'LONDON',
  home: { lat: 51.5074, lon: -0.1278, timeZone: 'Europe/London', country: 'GB' },
  water: { from: 0.72, freezes: false },
  facades: [0x4a4038, 0x5a4e42, 0x6a5e50, 0x3e4650, 0x7a6e5c, 0x4a5460, 0x8a7e6c, 0x2e3238],
  landmarks: [
    {
      // Elizabeth Tower, Big Ben: a slim neo-gothic clock tower with a pinnacle.
      name: 'Big Ben',
      at: 0.09,
      color: 0x9a8a68,
      parts: [
        { kind: 'block', x: -1.5, w: 3, h: 0.46, windows: 'ribs' },
        { kind: 'pyramid', x: -1.5, w: 3, h: 0.56, steps: 2, color: 0x6a7a66 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.56, len: 0.06, color: 0xd8c86a },
      ],
    },
    {
      // St Paul's Cathedral: a broad nave and its great dome with a golden lantern.
      name: "St Paul's Cathedral",
      at: 0.19,
      color: 0xa8a090,
      parts: [
        { kind: 'block', x: -3.5, w: 7, h: 0.28, windows: 'ribs' },
        { kind: 'pyramid', x: -2, w: 4, h: 0.42, steps: 2, color: 0x8f988c },
        { kind: 'spire', x: -0.5, w: 1, from: 0.42, len: 0.06, color: 0xd8c86a },
      ],
    },
    {
      // 30 St Mary Axe, the Gherkin: a round glass bullet.
      name: 'The Gherkin',
      at: 0.3,
      color: 0x4e6a5a,
      parts: [{ kind: 'cylinder', x: -2.5, w: 5, h: 0.5 }],
    },
    {
      // The Leadenhall Building, the Cheesegrater: a leaning wedge of glass.
      name: 'The Cheesegrater',
      at: 0.38,
      color: 0x7a8a9a,
      parts: [{ kind: 'taper', x: -3, w: 6, wTop: 2.5, h: 0.6 }],
    },
    {
      // 20 Fenchurch Street, the Walkie-Talkie: top-heavy, flaring out as it rises.
      name: 'The Walkie-Talkie',
      at: 0.45,
      color: 0x8a9aa8,
      parts: [{ kind: 'taper', x: -2, w: 4, wTop: 6, h: 0.46 }],
    },
    {
      // The Shard: a tapering glass spire, the tallest of them all.
      name: 'The Shard',
      at: 0.56,
      color: 0xa8bcc8,
      parts: [
        { kind: 'taper', x: -3.5, w: 7, wTop: 1, h: 0.78 },
        { kind: 'spire', x: -0.5, w: 1, from: 0.78, len: 0.06 },
      ],
    },
    {
      // One Canada Square at Canary Wharf: a steel tower with a pyramid roof and a beacon.
      name: 'One Canada Square',
      at: 0.67,
      color: 0xb0b4bc,
      parts: [
        { kind: 'block', x: -2.5, w: 5, h: 0.58, windows: 'grid' },
        { kind: 'pyramid', x: -2, w: 4, h: 0.66, steps: 1, color: 0x9aa0a8 },
        { kind: 'antenna', x: 0, from: 0.66, len: 0.05 },
      ],
    },
  ],
  movers: [
    // The London Eye, turning on the South Bank.
    { kind: 'wheel', at: 0.82 },
    { kind: 'sailboats' },
    { kind: 'planes' },
  ],
}
