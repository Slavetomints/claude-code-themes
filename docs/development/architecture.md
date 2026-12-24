# How it fits together

The shape of the project, so you know where each piece lives before you change one. The [glossary](glossary.md) defines its words (view, card, spec, cell, conditions and the rest).

- **The marketplace** (`.claude-plugin/marketplace.json`) lists one plugin per theme.
- **Each theme is a plugin** in `plugins/<theme>/`. Its own code is `hooks/spec.tsx`, which exports `specFor`: the theme's drawings, colors and place, and no calls on the engine. The drawing lives in a scene file next to it (for example `hooks/garden.ts`). The module Claude Code loads is the shared one, `hooks/shared/register.tsx` (its `hooks/hooks.json` names it), which imports the spec.
- **The shared engine** (seasons, the sun, weather, the welcome card, the skyline engine, the pixel font) lives in `shared/` at the repo root. A plugin can't load code from outside its own folder, so each plugin carries a **copy** in `plugins/<theme>/hooks/shared/`. You edit `shared/` at the root and run `tools/sync-shared.sh` to push the copies out (see [changing the shared engine](shared-engine.md)). Every call on the engine (`$`, `on`) is in `shared/register.tsx`, written out where it's made, so the Claude directory's scan can read what a theme runs, fetches and writes; keep new ones there, with `$` passed only to functions declared in that file.
- **The renderers** in `tools/` redraw each theme's preview images from its own drawing code. `tools/preview.sh` runs them all; `tools/site-heroes.sh` redraws the site's rotating heroes, the README showcase and the plugin icons.
- **The promo site** in `site/` (Jekyll) has a page per theme, built from `site/_data/themes.yml` and a short write-up in `site/_themes/`. These docs are rendered into the site too, from `docs/`, by `tools/build-site-docs.ts`.

From here:

- Add a city: [Add a city](add-a-city.md).
- Add a whole theme: [Add a whole theme](add-a-theme.md).
- Change something every theme shares: [Changing the shared engine](shared-engine.md).
