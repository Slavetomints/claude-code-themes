# The claude-code-themes site

A one-page Jekyll site that shows off every theme, with copy-to-clipboard install commands.

## Run it locally

```sh
cd site
bundle install
bundle exec jekyll serve --port 4000 --livereload
```

Then open <http://localhost:4000>.

## Add a theme to it

Add an entry to `_data/themes.yml` (name, plugin, color theme, accent color, tagline, a few
points, and two images) and copy its preview images into `assets/img/`. The page builds
itself from that list. Upcoming themes are in `_data/coming.yml`.

## Publish it

It is live at <https://claude-themes.slavetomints.com>. `.github/workflows/site.yml` builds
this folder and publishes it with GitHub Pages on every push to `main` that touches it; the
repository's Pages source is set to GitHub Actions. The domain is in `CNAME` here, with a
`CNAME` DNS record for `claude-themes` pointing at `slavetomints.github.io`.
