// Renders the repository's social preview (assets/social-preview.png, 1280x640) and the
// site's Open Graph image (site/assets/img/og.png, 1200x630): the project name in the
// welcome cards' own pixel font, four themes' welcome cards, and one line of tagline, on a
// dark background with everything inside the middle safe area. Scaling is pixel for pixel.
// Needs Node 22.18+ and ImageMagick 7; run after tools/site-heroes.sh.
//   node tools/social.ts

import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { glyph } from '../shared/font.ts'

const ROOT = join(import.meta.dirname, '..')
const TMP = join(import.meta.dirname, '.social')
const BG = '#0b0a12'
const TAGLINE = 'Pixel-art Claude Code themes that follow your real weather'
const CARDS = ['campfire-window', 'neon-window', 'space-window', 'cabin-window'].map(n => join(ROOT, 'assets', 'showcase', `${n}.png`))

/** The title in pixel letters, `scale` screen pixels a font pixel, pink fading to violet. */
const title = (text: string, scale: number, path: string) => {
  const chars = text.toUpperCase().split('')
  const w = chars.reduce((sum, ch) => sum + glyph(ch)[0]!.length + 1, -1)
  const h = 7
  const W = w * scale
  const H = (h + 1) * scale
  const body = Buffer.alloc(W * H * 4)
  let x0 = 0
  for (const ch of chars) {
    const g = glyph(ch)
    for (let gy = 0; gy < h; gy++)
      for (let gx = 0; gx < g[0]!.length; gx++) {
        if (g[gy]![gx] !== '#') continue
        // Each lit pixel, and its shadow one pixel down and right.
        for (const [dx, dy, shadow] of [[1, 1, true], [0, 0, false]] as const) {
          const t = (x0 + gx) / w
          const color = shadow ? [0x1a, 0x10, 0x24] : [Math.round(0xff + (0xbd - 0xff) * t), Math.round(0x79 + (0x93 - 0x79) * t), Math.round(0xc6 + (0xf9 - 0xc6) * t)]
          for (let yy = 0; yy < scale; yy++)
            for (let xx = 0; xx < scale; xx++) {
              const px = (x0 + gx + dx) * scale + xx
              const py = (gy + dy) * scale + yy
              if (px >= W || py >= H) continue
              const o = (py * W + px) * 4
              body[o] = color[0]!
              body[o + 1] = color[1]!
              body[o + 2] = color[2]!
              body[o + 3] = 255
            }
        }
      }
    x0 += g[0]!.length + 1
  }
  writeFileSync(path, Buffer.concat([Buffer.from(`P7\nWIDTH ${W}\nHEIGHT ${H}\nDEPTH 4\nMAXVAL 255\nTUPLTYPE RGB_ALPHA\nENDHDR\n`), body]))
}

/** One image: the title, a two-by-two grid of cards (cropped to `cardW` wide), the tagline. */
const compose = (out: string, W: number, H: number, scale: number, cardW: number, fontSize: number) => {
  const t = join(TMP, `title-${W}.pam`)
  title('claude-code-themes', scale, t)
  const crop = (560 - cardW) / 2
  const cards = CARDS.map((c, k) => {
    const p = join(TMP, `card-${W}-${k}.png`)
    execFileSync('magick', [c, '-crop', `${cardW}x160+${crop}+0`, '+repage', '-bordercolor', '#2c2840', '-border', '1', p])
    return p
  })
  const grid = join(TMP, `grid-${W}.png`)
  execFileSync('magick', ['-background', BG, '(', cards[0]!, cards[1]!, '-splice', '12x0', '+append', '-chop', '12x0', ')', '(', cards[2]!, cards[3]!, '-splice', '12x0', '+append', '-chop', '12x0', ')', '-splice', '0x12', '-append', '-chop', '0x12', grid])
  const tag = join(TMP, `tag-${W}.png`)
  execFileSync('magick', ['-background', BG, '-fill', '#ece8f4', '-font', 'DejaVu-Sans', '-pointsize', String(fontSize), `label:${TAGLINE}`, tag])
  const stack = join(TMP, `stack-${W}.png`)
  execFileSync('magick', ['-background', BG, t, '-gravity', 'center', '(', '-size', '1x26', `xc:${BG}`, ')', grid, '(', '-size', '1x24', `xc:${BG}`, ')', tag, '-append', stack])
  execFileSync('magick', ['-size', `${W}x${H}`, `xc:${BG}`, stack, '-gravity', 'center', '-composite', '-strip', '-depth', '8', '-colors', '256', `PNG8:${out}`])
}

rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
compose(join(ROOT, 'assets', 'social-preview.png'), 1280, 640, 9, 560, 30)
compose(join(ROOT, 'site', 'assets', 'img', 'og.png'), 1200, 630, 8, 538, 28)
rmSync(TMP, { recursive: true, force: true })
console.log('wrote assets/social-preview.png and site/assets/img/og.png')
