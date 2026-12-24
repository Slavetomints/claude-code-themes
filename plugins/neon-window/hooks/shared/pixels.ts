// Pixels to terminal cells, and the small helpers every scene uses.
// Shared by every theme: edit shared/ at the repo root, then run tools/sync-shared.sh.

/** Small seeded PRNG, so the same width always grows the same forest. */
export const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Two 0xRRGGBB colors mixed: t = 0 gives a, 1 gives b. */
export const mix = (a: number, b: number, t: number) => {
  const k = Math.max(0, Math.min(1, t))
  // Written out per channel, with no closure: scenes call this hundreds of thousands of times
  // a frame, and a function made on every call is slow in the runtime plugins run in.
  const ar = (a >> 16) & 0xff, ag = (a >> 8) & 0xff, ab = a & 0xff
  const br = (b >> 16) & 0xff, bg = (b >> 8) & 0xff, bb = b & 0xff
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k)
}

/** How much finer than one half block per pixel the band draws. See toCellsFine. */
export const SCALE = 2

// The block characters a cell can draw at 2 by 4 detail, each with the sub-pixels its
// foreground covers (bit r * 2 + c). A shape and its inverse draw the same with the colors
// swapped, so each pair appears once. All are Block Elements, which terminals draw
// themselves rather than from the font, so they tile without seams.
const FINE_GLYPHS: readonly (readonly [number, number])[] = [
  [0x2580, 0x0f], // upper half
  [0x2582, 0xc0], // lower quarter
  [0x2586, 0xfc], // lower three quarters
  [0x258c, 0x55], // left half
  [0x2598, 0x05], // quadrant upper left
  [0x259d, 0x0a], // quadrant upper right
  [0x2596, 0x50], // quadrant lower left
  [0x2597, 0xa0], // quadrant lower right
  [0x259a, 0xa5], // upper left and lower right
  [0x259e, 0x5a], // upper right and lower left
]

/**
 * Packs `(columns * 2) * (rows * 4)` pixels into a Raster's `cells`. Each cell takes the
 * block character and two colors that come closest to its eight pixels: a quarter, half or
 * three-quarter split for horizons and shorelines, quadrants for edges that run up and down.
 */
export const toCellsFine = (columns: number, rows: number, px: Uint32Array): string => {
  const w = columns * 2
  const words = new Uint32Array(columns * rows * 3)
  const r = new Float64Array(8)
  const g = new Float64Array(8)
  const b = new Float64Array(8)
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      for (let k = 0; k < 8; k++) {
        const p = px[(row * 4 + (k >> 1)) * w + col * 2 + (k & 1)]!
        r[k] = (p >> 16) & 0xff
        g[k] = (p >> 8) & 0xff
        b[k] = p & 0xff
      }
      let best = 0
      let bestErr = Infinity
      let bestFg = 0
      let bestBg = 0
      for (let gi = 0; gi < FINE_GLYPHS.length; gi++) {
        const mask = FINE_GLYPHS[gi]![1]
        let fr = 0
        let fg = 0
        let fb = 0
        let fn = 0
        let br = 0
        let bg = 0
        let bb = 0
        let bn = 0
        for (let k = 0; k < 8; k++) {
          if ((mask >> k) & 1) {
            fr += r[k]!
            fg += g[k]!
            fb += b[k]!
            fn++
          } else {
            br += r[k]!
            bg += g[k]!
            bb += b[k]!
            bn++
          }
        }
        fr /= fn
        fg /= fn
        fb /= fn
        br /= bn
        bg /= bn
        bb /= bn
        let err = 0
        for (let k = 0; k < 8; k++) {
          const isFg = (mask >> k) & 1
          const dr = r[k]! - (isFg ? fr : br)
          const dg = g[k]! - (isFg ? fg : bg)
          const db = b[k]! - (isFg ? fb : bb)
          err += dr * dr + dg * dg + db * db
        }
        if (err < bestErr - 1e-6) {
          bestErr = err
          best = gi
          bestFg = (Math.round(fr) << 16) | (Math.round(fg) << 8) | Math.round(fb)
          bestBg = (Math.round(br) << 16) | (Math.round(bg) << 8) | Math.round(bb)
        }
        if (err === 0) break
      }
      const i = (row * columns + col) * 3
      words[i] = FINE_GLYPHS[best]![0]
      words[i + 1] = bestFg & 0xf8f8f8
      words[i + 2] = bestBg & 0xf8f8f8
    }
  }
  return toBase64(words)
}

/** Packs `w * (rows * 2)` pixels into a Raster's `cells`: one upper half block per cell, top pixel as foreground. */
export const toCells = (w: number, rows: number, px: Uint32Array): string => {
  const words = new Uint32Array(w * rows * 3)
  for (let row = 0; row < rows; row++) {
    for (let x = 0; x < w; x++) {
      const i = (row * w + x) * 3
      words[i] = 0x2580
      words[i + 1] = px[2 * row * w + x]! & 0xf8f8f8
      words[i + 2] = px[(2 * row + 1) * w + x]! & 0xf8f8f8
    }
  }
  return toBase64(words)
}

/** A cells array as the base64 string a Raster takes. */
export const toBase64 = (words: Uint32Array) => {
  const bytes = new Uint8Array(words.buffer)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}
