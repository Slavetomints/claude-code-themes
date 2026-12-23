# Changing the shared engine

Everything every theme shares lives in `shared/` at the repo root: the seasons, the sun, weather, the welcome card, the skyline engine and the pixel font. Each plugin carries a copy in `plugins/<theme>/hooks/shared/`, because a plugin can't load code from outside its own folder.

Edit `shared/` only, never a copy, then push the copies out:

```sh
tools/sync-shared.sh
tools/sync-shared.sh --check
```

The check must pass before you commit.

Never hand-edit a generated file; regenerate it with the tool that owns it:

- `plugins/campfire-window/hooks/stars.ts`: `python3 tools/build-sky.py`
- `plugins/space-window/hooks/land.ts`: `python3 tools/build-land-mask.py ne_110m_land.geojson`
- the preview images: `tools/preview.sh`
- the site's engine bundles: `tools/build-city-engine.sh` and `tools/build-theme-engine.sh`

A change to what a theme draws ships screenshots in its pull request; see [commits and pull requests](commits-and-prs.md).
