# Glossary

The project's own words, in the order you're likely to meet them. Each links to where it lives.

**View** (also **the band**): the strip a theme draws above the prompt, a few rows tall and as wide as the terminal. Drawn by a spec's `view`, rendered for the `AbovePrompt` component in [`shared/register.tsx`](../../shared/register.tsx); it steps aside when the terminal is short or the prompt area is collapsed.

**Card** (the **welcome card**): the bigger picture placed at the top of each conversation, and again by `/welcome`, with the info box beside or under it. Drawn by a spec's `card.make`; it needs at least 60 columns for its art.

**Spec**: one theme's description, its `ThemeSpec` (in [`shared/theme.tsx`](../../shared/theme.tsx)): its name, color theme, ink colors, how to draw its view and card, its home (for a real place) and any live feeds. Each theme's `hooks/spec.tsx` exports `specFor`, which the engine calls with the user's options.

**Cell**: one character position in the terminal. The themes draw with block characters (`▀`, `▌`, quadrants), so a cell shows two or more pixels in two colors, a foreground and a background. A drawing hands the engine its cells as a `Raster`'s base64 `cells` string.

**Fine pixel**: the themes draw at twice the cell resolution in each direction (`SCALE = 2` in [`shared/pixels.ts`](../../shared/pixels.ts)), so a cell holds 2 by 4 fine pixels, and `toCellsFine` picks the block character and two colors that come closest to them. Detail finer than half a cell blurs.

**Conditions** (`Conditions`, in [`shared/conditions.ts`](../../shared/conditions.ts)): what it's like outside, as a scene draws it: the sky (cloud, precipitation and its intensity, haze, wind, lightning, a funnel) plus the phase. Read from the real weather, or from the `weather` option's preset.

**Phase**: the time of day as the sun sets it: `dawn`, `day`, `dusk` or `night`, from the sun's position at the weather location (or the clock, with no location), or the `timeOfDay` option.

**Preset**: a named set of conditions (`snow`, `thunderstorm`, `tornado` ...) in `PRESETS`, which the `weather` option and the site's playgrounds pick from to show a weather on demand.

**Drift**: what floats or falls through a scene, from the weather and then the season: snow, rain, sleet, petals in spring, leaves in autumn, fireflies on a summer night (`driftFor` in [`shared/season.ts`](../../shared/season.ts)).

**Speck**: one particle of a drift: a snowflake, a raindrop, a leaf.

**Fall**: a region of a scene with its own drift and specks (`makeFall`), for a scene that has no weather engine of its own, such as the view through a window.

**Funnel**: the tornado: a twisting column drawn each frame from the cloud deck to the ground (`Funnel` in [`shared/weather-fx.ts`](../../shared/weather-fx.ts)).

**Glaze**: the shine freezing rain leaves on surfaces, painted over a scene's solid parts (`paintGlaze`).

**Live feed**: data a theme follows on its own clock, fetched from a fixed address and handed to the theme (the spec's `live`). Only the Space Station has them: the ISS's position, the weather under it and the Kp index.

**Takeover**: a holiday theme showing on its days whatever is picked in `/theme`: Christmas on December 24 and 25, New Year on December 31 and January 1, unless its `takeOver` option is `off` (`takingOver` in [`shared/theme.tsx`](../../shared/theme.tsx)).

**Slug**: a color theme's file name, `~/.claude/themes/<slug>.json`, which `/theme` lists. A theme writes its palette for the season there, and is "showing" when `/theme` has `custom:<slug>` picked.

**Sync**: copying `shared/` into every plugin's `hooks/shared/` with `tools/sync-shared.sh`, because a plugin can't import from outside its folder. `--check` fails if a copy has drifted. Edit `shared/` at the root, then sync.
