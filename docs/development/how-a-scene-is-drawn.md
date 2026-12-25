# How a scene is drawn

What happens between a theme's spec and the picture in your terminal, with one real piece of a real scene, the garden's stone lantern, followed from start to finish. Read this before [adding a theme](add-a-theme.md); the [glossary](glossary.md) has the words.

## The pipeline

```text
 spec.view(columns, rows, season, conditions)          once, and again when the size,
        │                                              season or weather changes
        ▼
 make   draws everything that doesn't move into a base layer of fine pixels,
        and records the state that does (fish, specks, a tick)
        │
        ▼  every 120 ms, on the engine's frame clock
 step   moves what moves by one frame, from a random source it's given
        │
        ▼
 paint  copies the base layer and draws the moving parts and the light over it
        │
        ▼
 cells  packs the pixels into the terminal's cells: a block character and two colors each
        │
        ▼
 the engine blits the cells to the view above the prompt (and the card, if it's on screen)
```

A drawing is the four verbs and nothing else: `make<Thing>`, `step<Thing>`, `paint<Thing>`, `<thing>Cells` (the [code standards](code-standards.md#naming)). The spec wraps them into the `Drawing` the engine expects, `{ columns, rows, step, cells }`. None of them call the engine; `shared/register.tsx` does that.

## Pixels and cells

A terminal cell is one character, 8 by 16 screen pixels, in two colors. The scenes draw at **fine pixels**, 2 across and 4 down per cell, so a scene of `columns` by `rows` cells is a `Uint32Array` of `columns * 2` by `rows * 4` colors (`SCALE = 2`).

```text
 one cell, 2 by 4 fine pixels          what toCellsFine sends

  ┌───┬───┐                            ▀  upper half: top 4 pixels in the foreground
  │ a │ a │                               color, bottom 4 in the background color
  ├───┼───┤
  │ a │ a │                            or ▂ ▆ ▌ ▘ ▝ ▖ ▗ ▚ ▞ when one of those splits
  ├───┼───┤                            fits the 8 pixels better
  │ b │ b │
  ├───┼───┤
  │ b │ b │
  └───┴───┘
```

`toCellsFine` (in `shared/pixels.ts`) tries the block characters and picks the one, and the two colors, that come closest to each cell's eight pixels. So a straight edge on a cell boundary is crisp, an edge inside a cell becomes a half or quarter block, and anything finer than that blurs into an average. Put the edges that should read sharp, a roofline, a wall top, on whole cells. It remembers the last frame at each size and only fits the cells whose pixels changed, so a scene that mostly holds still costs little to draw: leave a pixel exactly as it was when nothing happened to it.

## A worked example: the stone lantern

The garden draws a stone lantern on the far bank, lit at night and glowing into the pond below. Every line quoted is from `plugins/garden-window/hooks/garden.ts`.

### make: the stone, once

`makeScene` sets up the scene's state, including the lantern's, before anything is drawn. How lit it is comes straight from the phase:

```ts
lantern: { x: 0, y: 0, lit: cond.phase === 'night' ? 1 : cond.phase === 'dusk' || cond.phase === 'dawn' ? 0.5 : 0 },
```

Further down, it draws the stone itself into `base`, the layer of everything that never moves. Sizes are in units of the scene's height (`U(n)`, a fortieth of it), so the lantern is the same shape on a short view and a tall card. Its colors follow the light, and its position goes into the state for later:

```ts
const lx = Math.round(w * (isCard ? 0.7 : 0.74))
const stone = night ? 0x6e6c64 : 0xaaa296
const stoneHi = mix(stone, 0xffffff, 0.24)
const stoneLo = mix(stone, 0x000000, 0.32)
const boxY = ground2 - legH - boxH
r.lantern = { x: lx, y: boxY + U(2), lit: r.lantern.lit }
// a base platform and three legs
for (let dx = -U(3); dx <= U(3); dx++) put(lx + dx, ground2, stoneLo)
```

Each leg is three columns, the stone color with a lighter one to its left and a darker one to its right: that's what makes a two-color cell read as a rounded pillar. Drawing it once in `make`, rather than every frame, is most of what keeps a scene inside the [frame budget](code-standards.md#drawing).

### step: nothing moves, but time passes

The lantern doesn't move, so `stepScene` has nothing to do for it except what it does for the whole scene, every frame:

```ts
r.tick++
```

The tick is the scene's clock. The fish swim by it, and the lantern's reflection will waver by it. When a frame comes late, the engine takes more than one step before painting (`shared/pace.ts`), so things move at the same speed on a slow machine. Keep `step` cheap and leave the drawing to `paint`.

### paint: the glow, every frame

`paintScene` starts from a copy of the base layer, `const px = r.base.slice()`, and draws over it. When the lantern is lit, it mixes a warm color into a disc around it, strongest at the center and fading to nothing at the edge, scaled by how lit it is:

```ts
if (r.lantern.lit > 0) {
  const gx = r.lantern.x, gy = r.lantern.y, R = 5
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy)
    if (d <= R && isIn(gx + dx, gy + dy)) px[(gy + dy) * w + gx + dx] = mix(px[(gy + dy) * w + gx + dx]!, 0xffcf7a, Math.max(0, 1 - d / R) * 0.4 * r.lantern.lit)
  }
```

Then a reflection in the pond straight below, only on water pixels, broken up by a hash of the position and the tick, so it shimmers a little every few frames:

```ts
  for (let yy = r.waterline; yy < r.waterline + 10; yy++) if (isIn(gx, yy) && r.pond[yy * w + gx] && hash(gx + (r.tick >> 2), yy) < 0.6) px[yy * w + gx] = mix(px[yy * w + gx]!, 0xffcf7a, 0.32 * r.lantern.lit * (1 - (yy - r.waterline) / 10))
}
```

That's the pattern for light in every theme: the base is drawn in the scene's dark colors, and paint adds the light on top, so it can change every frame without redrawing the stone.

### cells: into the terminal

```ts
export const sceneCells = (r: Scene, px: Uint32Array) => toCellsFine(r.columns, r.rows, px)
```

The glow's soft disc lands in a few cells, each picking two colors that average its pixels: warm at the center, fading into the night around it. The lantern's legs, three fine pixels wide, come out as a half block and a cell of stone.

## Where to go from here

- To see a scene in one state without waiting for it, pin its weather, season or time ([debugging](debugging.md)).
- To test a feature like this one, make the scene at night and by day and check `lantern.lit` ([testing](testing.md)): the garden's tests do.
- To build your own, [add a theme](add-a-theme.md) walks through the files.
