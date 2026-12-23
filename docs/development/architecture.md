# How it fits together

The shape of the project, so you know where each piece lives before you change one.

- **The marketplace** (`.claude-plugin/marketplace.json`) lists one plugin per theme.
- **Each theme is a plugin** in `plugins/<theme>/`. Its only code module is `hooks/register.tsx`, which calls `registerTheme`. The drawing lives in a scene file next to it (for example `hooks/garden.ts`).
- **The shared engine** (seasons, the sun, weather, the welcome card, the skyline engine, the pixel font) lives in `shared/` at the repo root. A plugin can't load code from outside its own folder, so each plugin carries a **copy** in `plugins/<theme>/hooks/shared/`. You edit `shared/` at the root and run `tools/sync-shared.sh` to push the copies out (see [changing the shared engine](shared-engine.md)).
- **The renderers** in `tools/` redraw each theme's preview images from its own drawing code. `tools/preview.sh` runs them all; `tools/site-heroes.sh` redraws the site's rotating heroes, the README showcase and the plugin icons.
- **The promo site** in `site/` (Jekyll) has a page per theme, built from `site/_data/themes.yml` and a short write-up in `site/_themes/`. These docs are rendered into the site too, from `docs/`, by `tools/build-site-docs.ts`.

From here:

- Add a city: [Add a city](add-a-city.md).
- Add a whole theme: [Add a whole theme](add-a-theme.md).
- Change something every theme shares: [Changing the shared engine](shared-engine.md).
